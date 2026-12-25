/*
 * The notification surfaces, on the template-first model (N-15, approved 2026-12-02).
 *
 * A **template** is the single authoring point: its revision carries the scope, the schedule and the
 * content as `kind -> content channel -> payload`, including the slot-less `change` kind (FR-95). A
 * plan **materialises** one frozen `(template_id, template_revision)`; the plan page is a **status
 * page** with two states - not revised (44, with its Revise confirmation) and in force (28, with a
 * right rail and a one-line history) - and it authors no slot, template, flier or audience (AC-92).
 * Activation publishes the event and opens the plan when a ready template matches it (FR-98): the
 * revision in force is what sends, and its announce fires at the instant it was made in force.
 *
 * The 2026-12-07 amendment to N-12: the six-item sub-nav - Templates · Deliveries · Plans ·
 * Mutes & blocks · Reasons · Defaults - lives in the **sidebar**, rendered by the app shell, so
 * every Notifications route carries it (AC-71). Plans is the landing over one row per active
 * event (61, FR-97).
 *
 * Grill 3 (owner, 2026-12-07) restructured two surfaces. **Q6/Q7a**: the editor's Schedule &
 * content panel carries a **Variables** tab beside the slot matrix (the tab strip 28 draws above
 * its tabs), the tab is a **reference list** - the atom, what it resolves to and where - and never a
 * control, so no Insert variable exists and the bodies keep the atoms typed into them; the rail
 * loses Variables and keeps Revisions and In force as **collapsed disclosures** whose headers carry
 * the counts, Matching events open. **Q8i**: the slot dialog is a **three-step wizard** on the
 * reason editor's rail - Message (inherit or own), Content (the four channel tabs, landing on the
 * clicked channel) and Preview (the slot's sample render on AC-105's labelled sample) - with
 * Previous and Next in the foot.
 *
 * The plan page is an **Events route, not a Notifications destination** (FR-49, AC-71, AC-92, owner
 * 2026-12-02): 28, 31 and 44 carry the **Events** top-nav item active, the event as their breadcrumb
 * and the Events sidebar, with no Notifications sub-nav, and their head links the frozen template and
 * says the event owns the plan while the template owns the words. 49 still draws the superseded
 * Notifications-section backdrop and is re-cut separately.
 *
 * The one world these images share - Sunday Service, weekly on Sunday 09:00-11:00, and the
 * **Sunday announcement** template, revision 7 ready with r8 as a draft:
 *   slots       announce at revise · reminder 1 day before each occurrence · starts 30 minutes
 *               before each occurrence  (3 slots at r7; the plan keeps 3 of 20, and r8's draft
 *               shows 4 slots because it adds a second reminder)
 *   instances   9 over four occurrences (announce 1, reminder 4, starts 4), 366 per plan allowed
 *   recipients  the event's own audience: 128 of 150; email 97, WhatsApp 54, SMS 128 = 279
 *               deliveries per instance - a template carries no member audience (N-4, FR-86)
 *   content    email, WhatsApp and SMS for the three kinds, and every slot carries SMS, so each
 *              instance writes 128 inbox messages inheriting the slot's SMS body (FR-70, FR-84)
 *   fired       announce 24 Nov 14:00, reminder 28 Nov 09:00, starts 29 Nov 08:30 = 3 instances,
 *              837 delivery rows = sent 806 + skipped 19 + failed 6 + queued 6
 *   failures    6 = 5 transport_unavailable (retryable) + 1 provider_rejected (terminal)
 *   next send   5 Dec 2026 09:00, the reminder for the 6 Dec occurrence
 *
 * The preview (29) is the template's, not the plan's, and it is a **dialog over the template
 * editor**: three slots x four content channels = twelve labelled blocks for `sampleEventId`
 * (FR-16, FR-78, AC-85), each slot's inbox block being its SMS body read as a USSD screen - present
 * wherever the slot carries SMS.
 *
 * The chronology is one: Carols announcement is an r4 draft and an r2/r5 pair of ready matches in 44,
 * and 38 lists it at r5 ready; Sunday announcement is an r8 draft in 39, published and adopted at 28's Revise.
 * A state is drawn at its own moment, so 39 precedes 28.
 *
 * The Deliveries page (27) keeps its own seven-day window, 20-26 Nov 2026 UTC:
 *   email    sent 412,  skipped 38, failed 3,  queued 6  = 459
 *   sms      sent 1204, skipped 96, failed 11, queued 24 = 1335
 *   whatsapp sent 288,  skipped 41, failed 2,  queued 9  = 340
 *   overall  sent 1904, skipped 175, failed 16, queued 39 = 2134
 * The 16 failures are 12 retryable (email 2, sms 9, whatsapp 1) and 4 terminal (3 provider
 * rejected, 1 channel unconfigured). 27 shows the whole range with the status select open on the
 * derived `Retryable failures (12)` option; 36 shows the filtered Failed set of 16, twelve selected.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shell } from '../v2-events/mock-shell.mjs';
import { COMPOSER_OVERLAYS, COMPOSER_CSS } from './composer-overlays.mjs';

/* The composer's channel pager lost its rule with the retired plain page: the buttons are styled by
   the shared sheet, but the row and the trailing title were the plain page's. Restored here, scoped
   to the pager so nothing else moves. */
const composerFixCss = `
      .chan-pager { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; margin: 4px 0 6px; }
      .chan-pager .chan-title { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--ink-2); }
      /* The reason-template combobox, drawn open on 32: the trigger, then the list with the scratch
         entry leading it (grill Q4c). */
      .combo { position: relative; }
      .combo-input { display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 32px; padding: 0 10px; border: 1px solid var(--control-line); border-radius: 4px; background: var(--field); font-size: 12.5px; }
      .combo-menu { margin-top: 4px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); box-shadow: 0 6px 16px rgba(0, 0, 0, 0.12); overflow: hidden; }
      .combo-opt { display: flex; flex-direction: column; gap: 1px; padding: 7px 10px; border-top: 1px solid var(--hair); font-size: 12.5px; }
      .combo-opt:first-child { border-top: 0; }
      .combo-opt.on { background: var(--brand-soft); }
      .combo-opt small { color: var(--muted); font-size: 11px; line-height: 14px; }
`;

/* The U4b sitting's dialog deltas, applied to the lifted overlays so the lift stays verbatim. */
const composerOverlay = (key) => {
  let html = COMPOSER_OVERLAYS[key];
  if (key === '32') {
    html = html.replace(
      '            <div class="field">\n              <label for="scratch-subject">Email subject</label>',
      `            <div class="field">
              <label for="reason-template">Reason template</label>
              <div class="combo">
                <div class="combo-input" id="reason-template" role="combobox" aria-expanded="true" aria-controls="reason-menu">Write it from scratch <span aria-hidden="true">▾</span></div>
                <div class="combo-menu" id="reason-menu" role="listbox" aria-label="Reason template">
                  <div class="combo-opt on" role="option" aria-selected="true"><b>Write it from scratch</b><small>No reason template - you write the notice yourself</small></div>
                  <div class="combo-opt" role="option">Cancellation - weather (roofing work)</div>
                  <div class="combo-opt" role="option">Cancellation - venue unavailable</div>
                  <div class="combo-opt" role="option">Cancellation - leader unavailable</div>
                  <div class="combo-opt" role="option">Public holiday</div>
                </div>
              </div>
              <p class="note" style="margin-top:4px">Switching back to a reason template asks first, because it replaces the text below.</p>
            </div>
            <div class="field">
              <label for="scratch-subject">Email subject</label>`,
    );
  }
  if (key === '56') {
    // Q3b: a suppressed page carries its state, its note and the render - no takeover.
    html = html.replace(
      /\n\s*<p class="note" style="margin:6px 0 0"><button class="link">Write this channel myself<\/button>[^<]*<\/p>/,
      '',
    );
  }
  if (key === '59') {
    // C9: the backdrop's 13 Dec group is Cancelled, so the band's splits are stopped, not scheduled.
    html = html.replace('still scheduled: reminder, starts', 'stopped: reminder, starts');
  }
  return html;
};

const here = dirname(fileURLToPath(import.meta.url));

const pageCss = `
      .mock-page { padding: 20px 26px 28px; }
      .mock-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 12px; }
      .mock-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .mock-title { margin: 3px 0 0; font-size: 28px; line-height: 36px; font-weight: 600; }
      .mock-meta { margin: 4px 0 0; color: var(--muted); font-size: 13px; }
      .mock-crumb { margin-bottom: 1px; font-size: 12.5px; color: var(--muted); }
      /* The plan page's second head line: the frozen-template link and the ownership line (FR-49). */
      .mock-head-note { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 6px; font-size: 12.5px; color: var(--muted); }
      .head-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .lock-banner { display: flex; align-items: center; gap: 10px; margin: 0 0 14px; padding: 9px 12px; border: 1px solid var(--control-line); border-radius: 6px; background: var(--field); font-size: 12.5px; color: var(--muted); }
      .lock-banner b { color: inherit; font-weight: 600; }
      .lock-banner .spacer { flex: 1; }
      /* A Fluent MessageBar: the re-freeze report, and the neutral "nothing to do" line. */
      .msgbar { display: flex; align-items: flex-start; gap: 10px; margin: 0 0 14px; padding: 9px 12px; border: 1px solid #b6d7f0; border-radius: 6px; background: #eff6fc; color: #0b4a7a; font-size: 12.5px; line-height: 18px; }
      .msgbar b { font-weight: 600; }
      .msgbar .spacer { flex: 1; }
      .plan-line { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 0 0 14px; }
      .plan-line .who { color: var(--muted); font-size: 12.5px; }
      .count { font-variant-numeric: tabular-nums; }
      .nw { white-space: nowrap; }
      /* The member overview's stat card, verbatim: 2px brand top border on a soft tint. */
      .tcards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
      .tcard { min-height: 91px; border: 1px solid var(--line); border-top: 2px solid var(--brand); border-radius: 8px; background: var(--brand-soft); padding: 10px 12px; }
      .tcard .label { font-size: 11px; color: var(--muted); }
      .tcard .value { margin-top: 4px; font-size: 20px; font-weight: 400; line-height: 24px; color: var(--ink); font-variant-numeric: tabular-nums; }
      .tcard .sub { margin-top: 1px; font-size: 10.5px; line-height: 13px; color: var(--muted); }
      .tcard.sent { border-top-color: #0f6cbd; background: #eff6fc; }
      .tcard.queued { border-top-color: #986f0b; background: #fdf6e7; }
      .tcard.failures { border-top-color: #c43501; background: #fdf3ef; }
      .tcard.failures .value { color: #c43501; }
      .tcard.skipped { border-top-color: #5c6a77; background: #f3f6f9; }
      .member-link { display: flex; flex-direction: column; gap: 1px; background: none; border: 0; padding: 0; text-align: left; font: inherit; color: inherit; cursor: pointer; }
      .member-link b { font-weight: 600; }
      .member-link small { color: var(--muted); font-size: 11px; }
      .link { color: var(--brand); cursor: pointer; }
      .member { display: flex; flex-direction: column; gap: 1px; }
      .member b { font-weight: 600; }
      .member small { color: var(--muted); font-size: 11px; }
      .auth-choices { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 6px; }
      .acc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px 14px; font-size: 12.5px; }
      .acc-grid span { display: flex; justify-content: space-between; gap: 6px; }
      .acc-grid b { font-weight: 600; }
      .filters .search { width: 172px; }
      .sub-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 16px 0 8px; }
      .sub-head h3 { margin: 0; font-size: 14px; font-weight: 600; }
      .slot-kind { display: inline-flex; align-items: center; gap: 6px; }
      .chan-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 14px; }
      .chan-grid.three { grid-template-columns: 1fr 1fr 1fr; }
      .chan-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
      .chan-count { color: var(--muted); font-size: 12px; }
      .stat-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 10px; }
      .stat .n { font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; line-height: 28px; }
      .stat .l { color: var(--muted); font-size: 11.5px; }
      .stat.failed .n { color: #c43501; }
      .filters { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; margin: 0 0 2px; padding: 0 0 10px; border-bottom: 1px solid var(--line); }
      .filters .chip { padding: 3px 9px; font-size: 11.5px; white-space: nowrap; }
      .filters .select-mini { white-space: nowrap; }
      .filters .search { width: 176px; flex: none; }
      /* The page-level filter bar (Grill 4, 2026-12-07): the landing's search first, then its chips,
         between the page head and the panel, as the v2-shell reference arranges a grid's filters. */
      .filter-bar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin: 2px 0 12px; }
      .filter-bar .search { width: 300px; flex: none; }
      .filter-bar .chips { flex: none; }
      /* A search field carries the magnifier inside it, with the text padded clear of the glyph -
         the reference's drawing. Scoped to the Notifications generator's own pages, never mock.css. */
      .search { position: relative; display: flex; align-items: center; }
      .search > svg { position: absolute; left: 9px; top: 50%; transform: translateY(-50%); color: var(--muted); pointer-events: none; }
      .search .input { width: 100%; min-width: 0; padding-left: 28px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      /* The Deliveries grid carries nine columns and an action inside the rail's neighbour, so it
         sets one size down from the shared table rhythm and pins its column widths. */
      .grid-table.dense { table-layout: fixed; }
      .grid-table.dense th, .grid-table.dense td { padding: 6px 8px; font-size: 11.5px; }
      .grid-table.dense th:last-child, .grid-table.dense td:last-child { text-align: right; padding-right: 10px; }
      .grid-table.dense td .btn.small { height: 24px; font-size: 11px; padding: 0 6px; }
      /* The destination is one token: never let it run into Created (owner 2026-12-02). */
      .grid-table.dense td.mono { white-space: nowrap; }
      .panel-head .right { display: flex; align-items: center; gap: 8px; margin-left: auto; }
      .cell-stack { display: flex; flex-direction: column; gap: 1px; }
      .cell-stack small { color: var(--muted); font-size: 10.5px; }
      .mail-body { border: 1px solid var(--control-line); border-radius: 6px; padding: 12px; background: var(--surface); }
      .mail-body h4 { margin: 0 0 6px; font-size: 15px; font-weight: 600; }
      .mail-body p { margin: 0 0 8px; font-size: 12.5px; line-height: 19px; }
      .mail-body .sig { margin: 0; color: var(--muted); font-size: 12px; }
      .wa { border: 1px solid var(--control-line); border-radius: 8px; padding: 10px; background: var(--field); }
      .wa .bubble { background: var(--surface); border-radius: 8px; padding: 8px 10px; font-size: 12.5px; line-height: 18px; }
      .wa .hdr { display: block; border-radius: 6px; border: 1px dashed var(--control-line); padding: 18px 10px; text-align: center; color: var(--muted); font-size: 11.5px; margin-bottom: 8px; }
      .params { margin: 8px 0 0; padding: 0; list-style: none; display: grid; gap: 3px; }
      .params li { font-size: 12px; color: var(--muted); }
      .params b { color: inherit; font-weight: 600; }
      .screen-lines { border: 1px solid var(--control-line); border-radius: 6px; background: #101112; color: #e8eaed; padding: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; line-height: 19px; white-space: pre-wrap; }
      .sms-body { border: 1px solid var(--control-line); border-radius: 6px; background: var(--field); padding: 9px 11px; font-size: 12px; line-height: 18px; }
      .seg { margin: 6px 0 0; color: var(--muted); font-size: 11.5px; font-variant-numeric: tabular-nums; }
      .excluded { display: flex; gap: 18px; flex-wrap: wrap; }
      .excluded .item { min-width: 96px; }
      .excluded .n { font-size: 20px; font-weight: 600; font-variant-numeric: tabular-nums; }
      .excluded .l { color: var(--muted); font-size: 11.5px; }
      .defer { width: 100%; border-collapse: collapse; font-size: 12.5px; }
      .defer th { text-align: left; font-weight: 600; font-size: 12px; color: var(--muted); padding: 0 0 6px; }
      .defer td { padding: 5px 0; border-top: 1px solid var(--control-line); }
      .defer td.num { text-align: right; font-variant-numeric: tabular-nums; }
      .ack { margin-top: 14px; }
      .ack .field label { font-weight: 600; }
      .ack .hint { color: var(--muted); font-size: 11.5px; margin-top: 4px; }
      .overlay { position: fixed; inset: 0; z-index: 100; background: rgba(20, 22, 24, 0.42); display: flex; align-items: center; justify-content: center; padding: 24px; }
      .overlay .dialog { width: 640px; max-width: 100%; }
      /* A full-page capture paints past the viewport, so a fixed overlay leaves the lower
         half of a long page undimmed. This variant anchors to the page instead. */
      .overlay.page { position: absolute; align-items: flex-start; padding-top: 96px; }
      .overlay.drawer-open { position: absolute; padding: 0; align-items: stretch; justify-content: flex-end; }
      .drawer { width: 700px; max-width: 100%; background: var(--surface); border-left: 1px solid var(--line); box-shadow: -14px 0 36px rgba(0,0,0,.18); display: flex; flex-direction: column; }
      .drawer-head { padding: 16px 18px 12px; border-bottom: 1px solid var(--line); }
      .drawer-head h2 { margin: 0; font-size: 18px; font-weight: 600; }
      .drawer-head .sub { margin-top: 3px; font-size: 12px; color: var(--muted); }
      .drawer-body { padding: 14px 18px; display: flex; flex-direction: column; gap: 12px; }
      .msg { border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; }
      .msg-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
      .msg-top b { font-size: 13px; }
      .msg-meta { margin-top: 2px; font-size: 11px; color: var(--muted); display: flex; align-items: center; gap: 8px; }
      .msg-body { margin: 8px 0 0; padding: 9px 10px; border-left: 2px solid var(--brand); background: var(--brand-soft); font-size: 12.5px; line-height: 1.5; }
      .msg .grid-table { margin-top: 8px; }
      .msg .grid-table th { font-size: 10.5px; }
      .checklist { display: flex; flex-direction: column; gap: 6px; margin: 10px 0 0; }
      .check { display: flex; gap: 8px; align-items: flex-start; font-size: 12.5px; line-height: 1.45; }
      .check .tick { color: #107c10; font-weight: 700; flex: none; }
      .warning { display: flex; gap: 8px; margin-top: 12px; padding: 9px 11px; border-radius: 6px; border: 1px solid #f0c8b4; background: #fdf3ef; color: #6b2a12; font-size: 12px; }
      /* The library ---------------------------------------------------------------------------- */
      .new-wrap { position: relative; }
      .new-menu { position: absolute; right: 0; top: 36px; z-index: 30; width: 246px; padding: 6px; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 12px 30px rgba(0,0,0,.16); }
      .new-menu button { display: block; width: 100%; padding: 7px 9px; border: 0; border-radius: 4px; background: transparent; font: inherit; font-size: 13px; text-align: left; color: var(--ink); }
      .new-menu .sub { display: block; margin-top: 1px; font-size: 11px; color: var(--muted); }
      .editor-grid { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 14px; align-items: start; }
      .rail { display: flex; flex-direction: column; gap: 14px; }
      .kind-chips { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .kind-chips .chip { border: 1px solid var(--line); background: var(--surface); }
      .kind-chips .chip.active { background: var(--field); border-color: var(--control-line); font-weight: 600; }
      .rt-toolbar { display: flex; align-items: center; gap: 2px; flex-wrap: wrap; padding: 5px 6px; border: 1px solid var(--control-line); border-bottom: 0; border-radius: 6px 6px 0 0; background: var(--field); }
      .rt-btn { min-width: 26px; height: 26px; display: inline-grid; place-items: center; padding: 0 5px; border: 0; border-radius: 4px; background: transparent; font: inherit; font-size: 12px; color: var(--ink-2); }
      .rt-btn.on { background: var(--surface); box-shadow: 0 0 0 1px var(--control-line); }
      .rt-sep { width: 1px; height: 18px; margin: 0 3px; background: var(--control-line); }
      .rt-body { min-height: 150px; padding: 12px 14px; border: 1px solid var(--control-line); border-radius: 0 0 6px 6px; background: var(--surface); font-size: 13px; line-height: 20px; }
      .rt-body h4 { margin: 0 0 6px; font-size: 15px; font-weight: 600; }
      .rt-body p { margin: 0 0 8px; }
      .plaintext { margin: 8px 0 0; padding: 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; line-height: 17px; white-space: pre-wrap; }
      .var-group { margin-top: 10px; }
      .var-group:first-child { margin-top: 0; }
      .var-group .cap { margin-bottom: 5px; font-size: 11px; color: var(--muted); }
      .palette { display: flex; flex-wrap: wrap; gap: 6px; }
      .var { padding: 2px 8px; border: 1px solid var(--line); border-radius: 999px; background: var(--field); font-size: 11.5px; color: var(--ink-2); }
      .rev-list { display: flex; flex-direction: column; }
      .rev { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 7px 0; border-top: 1px solid var(--hair); font-size: 12px; }
      .rev:first-child { border-top: 0; padding-top: 0; }
      .rev b { font-weight: 600; }
      .rev .who { color: var(--muted); font-size: 11px; white-space: nowrap; }
      .scope-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; }
      .thumb { width: 62px; height: 62px; flex: none; display: grid; place-items: center; border: 1px dashed var(--control-line); border-radius: 6px; background: var(--field); color: var(--muted); font-size: 10px; line-height: 12px; text-align: center; }
      .param-row { display: flex; align-items: center; gap: 10px; padding: 6px 0; border-top: 1px solid var(--hair); font-size: 12.5px; }
      .param-row:first-child { border-top: 0; }
      .param-row .grip { color: var(--muted); font-size: 12px; }
      .param-row .idx { width: 26px; color: var(--muted); font-variant-numeric: tabular-nums; }
      /* The preview's per-slot blocks ------------------------------------------------------------ */
      .pv { margin-bottom: 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); overflow: hidden; }
      .pv-head { display: flex; align-items: center; gap: 10px; padding: 7px 12px; border-bottom: 1px solid var(--line); background: var(--canvas); font-size: 12.5px; }
      .pv-head .pos { font-weight: 600; }
      .pv-head .when { margin-left: auto; color: var(--muted); font-size: 11.5px; }
      .pv-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }
      .pv-cell { min-height: 116px; padding: 10px 12px; border-left: 1px solid var(--hair); }
      .pv-cell:first-child { border-left: 0; }
      .pv-cell .lbl { margin-bottom: 6px; font-size: 11px; font-weight: 600; color: var(--muted); }
      .pv-cell .pv-text { font-size: 11.5px; line-height: 17px; color: var(--ink-2); }
      /* A link inside a cell or a crumb: no button chrome, the brand's colour. */
      button.link, .cell-link { background: none; border: 0; padding: 0; font: inherit; color: var(--brand); cursor: pointer; text-align: left; }
      .btn[disabled] { opacity: .48; cursor: default; }
      .plan-live { margin: -6px 0 14px; color: var(--muted); font-size: 12.5px; line-height: 18px; }
      .plan-live b { color: var(--ink-2); font-weight: 600; }
      /* The send controls: one live control per row with its note, author and instant, and the one
         verb that adds another (FR-90, FR-91, FR-93). */
      .sup-list { display: flex; flex-direction: column; }
      .sup-row { display: grid; grid-template-columns: 132px minmax(0, 1fr) 200px 72px; gap: 12px; align-items: center; padding: 7px 0; border-top: 1px solid var(--hair); font-size: 12.5px; }
      .sup-row:first-child { border-top: 0; padding-top: 0; }
      .sup-row .sup-ax { display: flex; align-items: center; gap: 8px; font-weight: 600; }
      .sup-row .sup-note { color: var(--ink-2); }
      .sup-row .sup-who { color: var(--muted); font-size: 11.5px; white-space: nowrap; }
      /* A channel's effective number: what will actually send, under the count it resolves. */
      .stat .eff { margin-top: 2px; font-size: 11px; line-height: 14px; color: var(--ink-2); }
      .stat .eff b { font-weight: 600; }
      /* The Add control dialog's axis choice: three options, then that axis's own value (FR-90). */
      .axis-list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
      .axis-opt { display: flex; flex-direction: column; gap: 3px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); font: inherit; font-size: 12.5px; text-align: left; color: var(--ink); cursor: pointer; }
      .axis-opt b { font-weight: 600; }
      .axis-opt small { font-size: 10.5px; line-height: 14px; color: var(--muted); font-weight: 400; }
      .axis-opt.active { border-color: var(--brand); background: var(--brand-soft); }
      .body-tag { margin: 0 0 6px; font-size: 11px; color: var(--muted); }
      .chan-bodies { margin: 8px 0 0; }
      /* The picker's grouped rows: a group caption, then its records. */
      .grid-table tr.group th { padding: 9px 8px 5px; border-top: 1px solid var(--line); border-bottom: 0; background: var(--canvas); text-align: left; font-size: 11px; font-weight: 600; color: var(--muted); text-transform: none; }
      .grid-table tr.group:first-child th { border-top: 0; }
      .dialog .grid-table th, .dialog .grid-table td { padding: 5px 6px; font-size: 11.5px; }
      /* ------------------------------------------------------------------------------------------
         The template-first model. Additions only: a rule that already exists above is composed,
         never restyled, so a carried state keeps its bytes.
         ------------------------------------------------------------------------------------------ */
      .kpi-value.attention { color: #c43501; }
      /* The status line's identity: the plan revision, its frozen template and the instant it
         went in force, on one row above the numbers. */
      .status-id { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 0 0 4px; }
      .status-id .big { font-size: 15px; font-weight: 600; }
      .status-id .who { color: var(--muted); font-size: 12.5px; }
      /* A numbered step in the not-revised state's reason list. */
      .reasons { margin: 10px 0 0; padding: 0 0 0 18px; font-size: 12.5px; line-height: 19px; color: var(--ink-2); }
      .reasons li { margin-bottom: 4px; }
      /* Kinds above channels: the matrix of what the revision carries. */
      .matrix { width: 100%; border-collapse: collapse; font-size: 12.5px; }
      .matrix th { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--line); font-size: 11.5px; color: var(--muted); font-weight: 500; }
      .matrix td { padding: 6px 8px; border-bottom: 1px solid var(--hair); }
      .matrix tr:last-child td { border-bottom: 0; }
      .matrix td.mid, .matrix th.mid { text-align: center; }
      .matrix .yes { color: var(--ink); }
      .matrix .off { color: var(--muted); }
      .matrix tr.selected td { background: var(--brand-soft); }
      /* A scope chip row inside the editor's details. */
      .detail-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; }
      .detail-line b { font-weight: 600; }
      /* The editor's kind block: the chosen kind's channels, then that channel's form. */
      .kind-block { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--hair); }
      .kind-block:first-child { margin-top: 0; padding-top: 0; border-top: 0; }
      .kind-block > .cap { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
      .kind-block > .cap b { font-size: 13px; }
      .ch-tabs { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; margin-bottom: 10px; }
      .ch-tabs .chip { border: 1px solid var(--line); background: var(--surface); }
      .ch-tabs .chip.active { background: var(--field); border-color: var(--control-line); font-weight: 600; }
      .ch-tabs .chip .off { color: var(--muted); font-weight: 400; }
      /* The In force rail: grouped by the frozen revision the plan holds. */
      .frozen-group { padding: 7px 0; border-top: 1px solid var(--hair); }
      .frozen-group:first-child { border-top: 0; padding-top: 0; }
      .frozen-group .cap { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; font-size: 11.5px; color: var(--muted); }
      .frozen-group .cap b { color: var(--ink); font-size: 12px; font-weight: 600; }
      .frozen-group .row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 3px 0; font-size: 12px; }
      .frozen-group .row .when { color: var(--muted); font-size: 11px; white-space: nowrap; }
      .frozen-group .row .badge { font-size: 10.5px; }
      /* The change-notice dialog's per-channel bodies. */
      .notice-chan { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--hair); }
      .notice-chan:first-child { margin-top: 0; padding-top: 0; border-top: 0; }
      .notice-chan > .cap { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 6px; font-size: 12px; color: var(--muted); }
      .notice-chan > .cap b { color: var(--ink); font-size: 12.5px; font-weight: 600; }
      /* Applies to: a Divider above the block, then one compact row of capsule pills. Each pill is
         one object in two segments - the Include or Except word in a filled left segment, then the
         type and value - with the close control inside the right end, and the two verbs together
         beside the list (owner 2026-12-02; FR-88, FR-89, AC-95). The pills wrap; there is no
         shadow beyond the surface's own. */
      .divider { height: 1px; margin: 14px 0 0; background: var(--line); }
      .applies-verbs { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .app-list { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
      .app-pill { display: inline-flex; align-items: stretch; min-height: 28px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); overflow: hidden; }
      .app-pill .seg { display: inline-flex; align-items: center; padding: 0 10px; border-right: 1px solid var(--line); background: var(--field); color: var(--muted); font-size: 11px; font-weight: 600; white-space: nowrap; }
      .app-pill.include .seg { border-right-color: color-mix(in srgb, var(--brand) 24%, var(--surface)); background: var(--brand-soft); color: var(--brand); }
      .app-pill .txt { display: inline-flex; align-items: center; gap: 6px; padding: 0 2px 0 11px; font-size: 12.5px; white-space: nowrap; }
      .app-pill .txt .type { color: var(--muted); font-size: 11.5px; }
      .app-pill .txt .dot { color: var(--muted); font-size: 11px; }
      .app-pill .txt .val { color: var(--ink); }
      .app-pill .rm { display: inline-grid; place-items: center; width: 26px; align-self: stretch; margin: 0; padding: 0; border: 0; background: none; color: var(--muted); font: inherit; font-size: 15px; line-height: 1; cursor: pointer; }
      .app-pill .rm:hover { color: var(--ink); }
      .app-empty { margin: 4px 0 0; font-size: 12.5px; color: var(--muted); }
      /* The retry selection: a Fluent checkbox column, drawn at the row's start. Only a retryable
         failed row carries one; a terminal row has no checkbox and no retry (FR-53). */
      .sel-cell { width: 30px; padding-right: 2px !important; }
      .cbox { display: inline-grid; place-items: center; width: 16px; height: 16px; border: 1px solid var(--control-line); border-radius: 4px; background: var(--surface); color: transparent; vertical-align: middle; }
      .cbox.on { border-color: var(--brand-bg); background: var(--brand-bg); color: #fff; }
      /* Schedule & content: one row per slot, drawn as three columns - the kind, the schedule with
         its resolved instant, then every channel the slot carries as its own labelled line. A
         channel that carries nothing is omitted, so three empty channels no longer hold three blank
         columns; the inbox is the last line wherever the slot carries SMS (FR-76, owner
         2026-12-02). The line is the link and opens the dialog on that channel. */
      .slot-grid { display: flex; flex-direction: column; }
      .slot-head, .slot-main { display: grid; grid-template-columns: 116px 224px minmax(0, 1fr); gap: 14px; }
      .slot-head { padding: 0 0 5px; border-bottom: 1px solid var(--line); font-size: 12px; color: var(--ink-2); }
      .slot-row { padding: 10px 0; border-bottom: 1px solid var(--hair); }
      .slot-row:last-child { border-bottom: 0; padding-bottom: 2px; }
      .slot-main { align-items: start; }
      /* The kind keeps its own column; the grip sits beside it. */
      .slot-kind { display: flex; align-items: flex-start; gap: 8px; font-size: 12.5px; font-weight: 600; line-height: 17px; }
      .slot-kind .grip { flex: none; color: var(--muted); font-size: 12px; line-height: 1; }
      /* The schedule: the offset in words is what the officer scans, so it keeps its weight and the
         resolved instant sits muted beneath it as a consequence (owner, 2026-12-02; AC-96). */
      .slot-when .off { font-size: 13.5px; line-height: 19px; font-weight: 600; color: var(--ink-2); }
      .slot-when .off b { font-weight: 700; color: var(--ink); }
      .slot-when .res { margin-top: 2px; font-size: 12px; line-height: 16px; color: var(--muted); }
      /* The content column: one line per channel, a fixed right-aligned label gutter then the
         snippet or the inheritance, the whole line the link. */
      .slot-content { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
      .slot-line { display: grid; grid-template-columns: 68px minmax(0, 1fr); gap: 10px; align-items: baseline; width: 100%; padding: 0; border: 0; background: none; font: inherit; font-size: 11.5px; line-height: 15px; text-align: left; color: var(--brand); cursor: pointer; }
      .slot-line .lbl { text-align: right; color: var(--muted); font-size: 11px; font-weight: 600; }
      .slot-line .val { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .slot-line .val.inh { display: inline; color: var(--muted); text-decoration: underline dotted; text-underline-offset: 2px; }
      .slot-line .val.none { color: var(--muted); }
      .slot-needs { font-size: 11.5px; line-height: 15px; font-weight: 600; color: #c43501; }
      .cell { min-width: 0; font-size: 11.5px; line-height: 15px; }
      .snip { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; width: 100%; padding: 0; border: 0; background: none; font: inherit; line-height: inherit; text-align: left; color: var(--brand); cursor: pointer; }
      .inh { display: block; padding: 0; border: 0; background: none; font: inherit; line-height: inherit; text-align: left; color: var(--muted); text-decoration: underline dotted; text-underline-offset: 2px; cursor: pointer; }
      .inh .src { display: block; margin-top: 1px; font-size: 10.5px; text-decoration: none; }
      .inh.inline { display: inline; font-size: 11.5px; }
      .none { color: var(--muted); }
      /* The slot dialog: the Inherits / Own choice sits above the channel tabs because it decides
         whose content the editor is editing (FR-70, owner 2026-12-02). */
      .msg-choice { padding: 9px 11px; border: 1px solid var(--control-line); border-radius: 6px; background: var(--field); }
      .msg-choice .cap2 { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; font-size: 11.5px; color: var(--muted); }
      .msg-choice .cap2 b { color: var(--ink-2); font-weight: 600; font-size: 12px; }
      .choice-row { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-top: 5px; }
      .msg-choice .note { margin: 6px 0 0; }
      .radio { display: inline-flex; align-items: center; gap: 7px; font-size: 12.5px; line-height: 20px; color: var(--ink); }
      .radio-mark { width: 16px; height: 16px; flex-shrink: 0; display: inline-grid; place-items: center; border: 1px solid var(--control-line); border-radius: 50%; background: var(--surface); }
      .radio.on .radio-mark { border-color: var(--brand); }
      .radio.on .radio-mark::after { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--brand); }
      .dialog .gapless { margin: 0; }
      .caption-line { margin-top: 6px; font-size: 12.5px; color: var(--ink-2); }
      /* The Add target dialog: the type column first, then that type's own value list. */
      .dialog .picker-body { border: 1px solid var(--control-line); border-radius: 6px; overflow: hidden; }
      .dialog .type-list { padding: 7px; }
      .dialog .value-list { min-height: 216px; }
      .picker-body { display: grid; grid-template-columns: 176px minmax(0, 1fr); }
      .type-list { border-right: 1px solid var(--line); padding: 6px; display: flex; flex-direction: column; gap: 1px; }
      .type-opt { display: block; width: 100%; padding: 6px 8px; border: 0; border-radius: 4px; background: transparent; font: inherit; font-size: 12.5px; text-align: left; color: var(--ink); }
      .type-opt.active { background: var(--field); font-weight: 600; }
      .type-opt:disabled { color: var(--muted); }
      .type-opt small { display: block; margin-top: 1px; font-size: 10.5px; line-height: 13px; color: var(--muted); font-weight: 400; }
      .value-list { padding: 8px 10px; }
      .value-list .cap2 { margin-bottom: 4px; font-size: 11px; color: var(--muted); }
      .value-opt { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 6px 6px; border-radius: 4px; font-size: 12.5px; }
      .value-opt:hover { background: var(--field); }
      .value-opt .count { color: var(--muted); font-size: 11px; white-space: nowrap; }
      .value-opt.selected { background: var(--brand-soft); font-weight: 600; }
      .value-opt .pick { color: var(--brand); }
      /* The matching-events preview: a read-only list in the rail, beside the form, never a step. */
      .aside-cap { margin: 0 0 4px; font-size: 10.5px; color: var(--muted); }
      .match-list { display: flex; flex-direction: column; }
      .match { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 5px 0; border-top: 1px solid var(--hair); font-size: 12px; }
      .match:first-child { border-top: 0; padding-top: 0; }
      .match .nm { color: var(--ink); }
      .match .mt { display: flex; align-items: baseline; gap: 6px; color: var(--muted); font-size: 11px; white-space: nowrap; }
      /* A slot's offset in words, with the instant it resolves beneath (FR-70, AC-96). */
      .slot-words b { font-weight: 600; }
      .slot-words small { display: block; margin-top: 1px; color: var(--muted); font-size: 11px; }
      /* ------------------------------------------------------------------------------------------
         The 2026-12-03 amendment: the plan page's rail, the Deliveries status select and the
         template editor's slot-less change body (FR-32, FR-70, FR-95, AC-50, AC-92).
         ------------------------------------------------------------------------------------------ */
      /* The plan page's two columns: the plan line, the controls, the instances and the deliveries on
         the left; the KPI counts, the per-channel recipients and the one-line history on the right
         (AC-92). There is no Frozen-pair panel: those facts are on the plan line. */
      .plan-grid { display: grid; grid-template-columns: minmax(0, 1fr) 330px; gap: 14px; align-items: start; }
      .plan-grid > .col { min-width: 0; }
      .plan-grid .panel { margin-bottom: 14px; }
      .rail-kpis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; }
      .rail-kpis .kpi { min-height: 86px; padding: 9px 10px; }
      .rail-kpis .kpi-value { font-size: 22px; }
      .rail .stat-row { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .rail .stat .n { font-size: 18px; line-height: 24px; }
      /* History is a one-line disclosure in the rail - "3 earlier revisions" - not a third state
         and not a panel (N-12, AC-92). */
      .history-line { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 13px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); font-size: 12.5px; }
      .history-line .hl-title { font-weight: 600; }
      .history-line .hl-note { margin-left: 8px; color: var(--muted); font-size: 11.5px; }
      /* The Deliveries status control is a select, not a chip row: its derived Retryable failures
         option carries the count in its own label (FR-32, AC-50). */
      .dd { position: relative; }
      .dd-trigger { height: 28px; display: inline-flex; align-items: center; gap: 8px; padding: 0 8px 0 10px; border: 1px solid var(--control-line); border-radius: 4px; background: var(--surface); font: inherit; font-size: 12px; color: var(--ink); white-space: nowrap; cursor: pointer; }
      .dd-trigger .chev { color: var(--muted); }
      .dd-list { position: absolute; z-index: 30; top: 33px; left: 0; min-width: 210px; padding: 4px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); box-shadow: 0 10px 24px rgba(0,0,0,.18); }
      .dd-opt { padding: 5px 8px; border-radius: 4px; font-size: 12.5px; color: var(--ink); white-space: nowrap; }
      .dd-opt.sel { background: var(--field); font-weight: 600; }
      /* The template editor's change body: the revision's own content, drawn beside the slot list and
         never as a slot (FR-70, FR-95). */
      .change-sep { display: flex; align-items: center; gap: 10px; margin: 14px 0 6px; font-size: 11px; font-weight: 600; color: var(--muted); }
      .change-sep::after { content: ""; flex: 1; height: 1px; background: var(--line); }
      .change-grid { padding: 4px 0 2px; }
      .change-grid .slot-kind { color: var(--ink-2); }
      /* The preview dialog: a summary line, then its twelve compact blocks. */
      .pv-summary { display: flex; flex-wrap: wrap; gap: 3px 14px; padding: 7px 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); font-size: 11.5px; color: var(--ink-2); }
      .pv-summary b { font-weight: 600; color: var(--ink); }
      .pv.compact { margin-bottom: 7px; }
      .pv.compact .pv-cell { min-height: 0; padding: 6px 9px; }
      .pv.compact .pv-head { padding: 5px 10px; }
      /* A landing grid's trailing row menu: a kebab whose open menu carries icon-bearing items, drawn
         under the trigger as the v2-shell reference draws it (Q9, owner 2026-12-07). */
      .grid-table td.action { position: relative; text-align: right; padding-left: 0; }
      .row-kebab { width: 26px; height: 26px; border: 0; border-radius: 4px; background: transparent; color: var(--muted); }
      .row-menu { position: absolute; right: 0; top: 32px; z-index: 5; min-width: 188px; padding: 4px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); box-shadow: 0 8px 20px rgba(0, 0, 0, 0.18); text-align: left; }
      .row-menu button { display: flex; align-items: center; gap: 8px; width: 100%; padding: 6px 8px; border: 0; border-radius: 4px; background: none; font: inherit; font-size: 12.5px; color: var(--ink); text-align: left; cursor: pointer; }
      .row-menu button svg { flex: none; color: var(--ink-2); }
      /* The plans landing's Plan cell: the state chip, then its in-force or cancelled date beneath. */
      .plan-chip { display: inline-flex; align-items: center; height: 18px; padding: 0 7px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); color: var(--ink-2); font-size: 11px; white-space: nowrap; }
      .plan-chip.inforce { border-color: color-mix(in srgb, var(--ok) 35%, var(--surface)); background: var(--ok-soft); color: var(--ok); }
      .plan-chip.cancelled { background: var(--field); color: var(--muted); }
      .plan-cell { align-items: flex-start; }
      /* The Template cell's second line is the template's own description (v5, FR-97/AC-106): the same
         grey 10.5 px sub-line as every other cell-stack, kept to one line so a longer description can
         never grow the row - it clips with an ellipsis inside the 24% column instead. */
      .plan-desc { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      /* The plans landing's lifetime rule: one footnote under the panel, not a banner (Grill 6, Q9). */
      .plans-foot { margin: 8px 2px 0; font-size: 11.5px; line-height: 16px; }
      /* ------------------------------------------------------------------------------------------
         Grill 3 (2026-12-07): the editor's Variables tab (Q6), its rail disclosures (Q6) and the
         slot dialog's three-step wizard (Q8i). Additions only.
         ------------------------------------------------------------------------------------------ */
      /* The panel's tab strip - the shape 28 draws above its tabs: a row of tabs, the chosen one
         underlined in the brand, each carrying its own count, so the two panes switch (Q6). */
      .panel-tabs { display: flex; align-items: stretch; gap: 2px; margin: 0 0 10px; border-bottom: 1px solid var(--line); }
      .panel-tab { position: relative; display: inline-flex; align-items: baseline; gap: 7px; padding: 5px 10px 9px; border: 0; border-radius: 4px 4px 0 0; background: none; font: inherit; font-size: 13px; line-height: 18px; color: var(--muted); cursor: pointer; }
      .panel-tab:hover { background: var(--field); }
      .panel-tab .n { font-size: 12px; color: var(--muted); font-variant-numeric: tabular-nums; }
      .panel-tab.on { color: var(--ink); font-weight: 600; }
      .panel-tab.on .n { color: var(--ink-2); font-weight: 400; }
      .panel-tab.on::after { content: ""; position: absolute; left: 8px; right: 8px; bottom: -1px; height: 2px; background: var(--brand); }
      /* The Variables tab is a reference list - the atom, what it resolves to and where - never a
         control: the body keeps the atoms the officer typed (Q7a). */
      .var-cap { margin: 12px 0 4px; font-size: 11px; color: var(--muted); }
      .var-cap:first-child { margin-top: 0; }
      .var-list { display: flex; flex-direction: column; }
      .var-row { display: grid; grid-template-columns: 152px minmax(0, 1fr) 176px; gap: 14px; align-items: baseline; padding: 6px 0; border-top: 1px solid var(--hair); font-size: 12px; }
      .var-row:first-child { border-top: 0; padding-top: 0; }
      .var-row .tok { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; color: var(--ink); }
      .var-row .what { color: var(--ink-2); }
      .var-row .where { color: var(--muted); font-size: 11.5px; }
      /* A rail disclosure: the plan page's one-line History row carries a collapsed body, so
         Revisions and In force stay on the rail without their prose (Q6). */
      .rail-disc .disc-body { padding: 10px 13px 12px; border: 1px solid var(--line); border-top: 0; border-bottom-left-radius: 8px; border-bottom-right-radius: 8px; background: var(--surface); }
      .rail-disc .disc-body > .note:last-child { margin-bottom: 0; }
      /* The slot dialog's three steps, on the reason editor's vertical rail (Q8i): Message,
         Content, Preview, with the four channel tabs inside Content. */
      .wizard-body { display: grid; grid-template-columns: 204px minmax(0, 1fr); }
      .v-stepper { border-right: 1px solid var(--line); padding: 14px 12px; display: flex; flex-direction: column; }
      .v-step { display: flex; align-items: flex-start; gap: 10px; padding: 8px; border-radius: 6px; }
      .v-step.current { background: var(--field); }
      .bubble { display: grid; place-items: center; width: 24px; height: 24px; border: 1px solid var(--control-line); border-radius: 999px; background: var(--surface); color: var(--muted); font-size: 11px; font-weight: 600; flex: 0 0 auto; }
      .v-step.done .bubble { border-color: var(--brand); background: var(--brand); color: #fff; }
      .v-step.current .bubble { border: 2px solid var(--brand); color: var(--brand); }
      .v-label { display: flex; flex-direction: column; gap: 2px; padding-top: 3px; }
      .v-label b { font-size: 12.5px; line-height: 16px; color: var(--muted); font-weight: 400; }
      .v-step.current .v-label b { color: var(--ink); font-weight: 600; }
      .v-step.done .v-label b { color: var(--ink-2); }
      .v-label span { color: var(--muted); font-size: 11px; line-height: 15px; }
      .v-connector { width: 1px; height: 16px; margin-left: 20px; background: var(--line); }
      .wizard-pane { padding: 12px 20px 8px 18px; min-width: 0; }
      /* The Preview step's labelled sample: the fixed event, a sample sentence, a sample recipient -
         it writes nothing (AC-105). */
      .sample-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; padding: 7px 10px; border: 1px solid var(--line); border-radius: 6px 6px 0 0; background: var(--field); font-size: 12px; color: var(--ink-2); }
      .sample-head .lbl { padding: 0 7px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); color: var(--muted); font-size: 10.5px; font-weight: 600; }
      .sample-head .who { margin-left: auto; color: var(--muted); font-size: 11px; }
      .sample-grid { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid var(--line); border-top: 0; border-radius: 0 0 6px 6px; background: var(--surface); }
      .sample-cell { padding: 9px 11px; border-left: 1px solid var(--hair); border-top: 1px solid var(--hair); }
      .sample-cell:nth-child(-n + 2) { border-top: 0; }
      .sample-cell:nth-child(odd) { border-left: 0; }
      .sample-cell .lbl { margin-bottom: 5px; font-size: 11px; font-weight: 600; color: var(--muted); }
      .sample-cell .txt { font-size: 11.5px; line-height: 17px; color: var(--ink-2); }
      .sample-cell .rec { display: block; margin-top: 5px; color: var(--muted); font-size: 10.5px; }
      /* ------------------------------------------------------------------------------------------
         The Add-a-slot wizard's Message step (39b, owner 2026-12-04): the kind is a fixed value, the
         five presets are the first choice and the offset repeats the words it will write. The rail,
         the bubbles and the foot are the slot dialog's - this is no second stepper.
         ------------------------------------------------------------------------------------------ */
      .preset-list { display: flex; flex-direction: column; border: 1px solid var(--control-line); border-radius: 6px; background: var(--surface); overflow: hidden; }
      .preset-row { display: grid; grid-template-columns: 18px minmax(0, 1fr) 196px; gap: 10px; align-items: center; padding: 7px 10px; border-top: 1px solid var(--hair); font-size: 12.5px; }
      .preset-row:first-child { border-top: 0; }
      .preset-row.on { background: var(--brand-soft); }
      .preset-row.on .radio-mark { border-color: var(--brand); }
      .preset-row.on .radio-mark::after { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--brand); }
      .preset-row .words { color: var(--ink-2); font-weight: 600; }
      .preset-row .words b { font-weight: 700; color: var(--ink); }
      .preset-row .res { color: var(--muted); font-size: 11px; text-align: right; white-space: nowrap; }
      .offset-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .offset-row .input { display: inline-flex; align-items: center; justify-content: space-between; gap: 6px; width: 104px; }
      .offset-row .input.num { width: 58px; justify-content: flex-start; }
      .offset-row .input .chev { color: var(--muted); }
      .offset-words { display: flex; flex-direction: column; padding-left: 12px; border-left: 1px solid var(--line); }
      .offset-words .off { font-size: 13.5px; line-height: 19px; font-weight: 600; color: var(--ink-2); }
      .offset-words .off b { font-weight: 700; color: var(--ink); }
      .offset-words .res { margin-top: 2px; font-size: 11.5px; color: var(--muted); }
      /* ------------------------------------------------------------------------------------------
         v7 (2026-12-10): the Kind cell's Badge and the Member cell drawn as a link. Additions only,
         so the states this recut does not touch keep their bytes.
         ------------------------------------------------------------------------------------------ */
      /* Muted is a Fluent Badge in its subtle (grey) appearance; Blocked is the warning one, which
         .badge.warn already paints. No drawn variant carries the subtle fill, so it is named here. */
      .badge.subtle { background: var(--field); color: var(--ink-2); }
      /* The Member cell is an anchor, not a button: the same two-line drawing with the name in the
         brand colour and no underline - the treatment .link and .cell-link already give a link. */
      a.member-link { color: var(--brand); text-decoration: none; }
      /* ------------------------------------------------------------------------------------------
         v8 (2026-12-10): 43 paginates at ten rows, and its footnote leaves the panel foot.
         ------------------------------------------------------------------------------------------ */
      /* The pager row is the members landing's panel foot (22): the page count on the left, the two
         verbs at 26 px on the right with Previous disabled on page 1. */
      .panel-foot.pager { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
      .panel-foot.pager .btn { height: 26px; }
      .panel-foot.pager .pager-verbs { display: flex; align-items: center; gap: 6px; }
      /* The footnote under a paginated panel keeps the muted 11.5 px line it had in the panel foot,
         now in the plans landing's under-panel shape because the foot holds the pager. */
      .mutes-foot { margin: 8px 2px 0; font-size: 11.5px; line-height: 16px; color: var(--muted); }
      /* ------------------------------------------------------------------------------------------
         v9 (2026-12-10): the page's create verb and the create dialog its two branches open
         (Grill round 3). Additions only, so the states this recut does not touch keep their rules.
         ------------------------------------------------------------------------------------------ */
      /* A field's chosen value: the .input field with the drawn chevron at its trailing edge, the
         way a Fluent Combobox and Dropdown place it - not the mid-field glyph 49's slot line prints. */
      .field-select { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .field-select > .val { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      /* ------------------------------------------------------------------------------------------
         v10 (2026-12-10): the create dialog's event branch, its text fields and the two MessageBars.
         Additions only; each new class is scoped so no other state's bytes move.
         ------------------------------------------------------------------------------------------ */
      /* A dialog's multi-line field: the three-row Textarea, on the drawing 31's reason field uses.
         Its own class, because 31 carries that drawing in its own signed stylesheet. */
      .dialog textarea.ta { width: 100%; height: auto; min-height: 69px; resize: none; padding: 8px 10px; background: var(--surface); font-size: 12.5px; line-height: 17px; }
      /* The line under a capped field: the hint on the left, the character count on the right. */
      .field-note { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
      .field-note .counter { color: var(--muted); font-size: 11px; font-variant-numeric: tabular-nums; white-space: nowrap; }
      /* A MessageBar inside a dialog body sits flush - the body's own gap already spaces it. */
      .dialog-body .msgbar { margin: 0; }
      /* The warning intent of the same bar: Fluent changes the appearance, not the shape. */
      .msgbar.warn { border-color: #f0c8b4; background: #fdf3ef; color: #6b2a12; }
      /* A checkbox option is the radio row's shape with the Fluent checkbox drawing in place of the
         circle, so the two option rows in one dialog keep one rhythm. */
      .check-opt { display: inline-flex; align-items: center; gap: 7px; font-size: 12.5px; line-height: 20px; color: var(--ink); }
      .choice-row .check-opt .cbox { flex: 0 0 auto; }
      /* The create dialog's setting block: one Fluent Card - a neutral hairline, the large radius,
         its own padding and the subtle canvas tint - so the dialog reads banner, panel, then the
         fields that describe how the preference is recorded. */
      .set-card { display: flex; flex-direction: column; gap: 10px; padding: 12px 14px; border: 1px solid var(--line); border-radius: 8px; background: var(--canvas); }
      /* Two fields on one line, where the pair is one decision: Channel beside Duration on the block
         branch. */
      .dialog-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: start; }
      /* The grouped landing: the member's own badge counts, the Covers tail, and the member page's
         number beside its name. */
      .status-badges { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .cover-more { color: var(--muted); font-size: 11.5px; }
      .id-no { color: var(--muted); font-size: 15px; font-weight: 400; font-variant-numeric: tabular-nums; }
`;

const chev = `<svg class="chev" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="m2.6 4.3 3.4 3.5 3.4-3.5" /></svg>`;
/* The checkbox tick, drawn rather than typed so it keeps its weight at 10 px. */
const tick = `<svg viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.4 6.2 2.3 2.3 4.9-5" /></svg>`;
/* The landing grids' row menu: the kebab trigger and the icons its items carry (Q9, owner
   2026-12-07 - the v2-shell reference draws the trigger as a glyph and the menu items with icons). */
const kebabIcon = `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg>`;
const iconEdit = `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.4 2.6l2 2-8 8-2.6.6.6-2.6z" /></svg>`;
const iconArchive = `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.6" y="3.4" width="10.8" height="2.6" rx="0.8" /><path d="M3.8 6v6.2c0 .7.5 1.2 1.2 1.2h6c.7 0 1.2-.5 1.2-1.2V6" /><path d="M6.6 8.6h2.8" /></svg>`;
const iconPlanOpen = `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.6" y="3.2" width="10.8" height="10.4" rx="1.3" /><path d="M2.6 6.4h10.8M5.6 2.2v2.2M10.4 2.2v2.2" /><path d="m5.6 9.5 1.6 1.6 3.2-3.3" /></svg>`;
const iconEventOpen = `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.6" y="3.2" width="10.8" height="10.4" rx="1.3" /><path d="M2.6 6.4h10.8M5.6 2.2v2.2M10.4 2.2v2.2" /><circle cx="8" cy="10" r="1.5" /></svg>`;

/* The two counters. SMS counts characters and segments (160 then 153); the inbox counts USSD
   screens at 120 characters each, capped at four (FR-57), because the two are different surfaces. */
const smsSegments = (text) =>
  text.length <= 160 ? 1 : 1 + Math.ceil((text.length - 160) / 153);
const USSD_CHARS_PER_SCREEN = 120;
const USSD_SCREEN_CAP = 4;
const inboxScreens = (text) => Math.max(1, Math.ceil(text.length / USSD_CHARS_PER_SCREEN));

/* The Notifications sub-nav is the shell's (`mock-shell.mjs`, section "notifications"); the plan
   family passes `active: null`, so its pages carry the nav with nothing marked. */

const doc = (title, state, body, extraCss = '', overlay = '', shellOptions = {}) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Mock - ${title}</title>
    <link rel="stylesheet" href="../mvp-offerings/mock.css" />
    <style>${pageCss}${extraCss}</style>
  </head>
  ${shell(state, shellOptions)}
      <main class="mock-page">
${body}
      </main>
    </div>
${overlay ? `${overlay}\n` : ''}  </body>
</html>
`;

const head = (title, meta, controls, crumb = '', note = '') => `<div class="mock-head">
        <div>
          ${crumb ? `<div class="mock-crumb">${crumb}</div>` : ''}<div class="mock-title-row"><h1 class="mock-title">${title}</h1></div>
          <p class="mock-meta">${meta}</p>
          ${note ? `<div class="mock-head-note">${note}</div>` : ''}
        </div>
        <div class="head-controls">${controls}</div>
      </div>`;

/* A search field carries the magnifier inside it, as the v2-shell reference draws it (Grill 4,
   2026-12-07). The field is drawn copy, not a live input. */
const searchField = (label) =>
  `<div class="search"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.2" /><path d="m10.2 10.2 3 3" /></svg><span class="input">${label}</span></div>`;

/* The page-level filter bar: search first, then the landing's own chips (Grill 4). Deliveries (27)
   adds its status select and date range after them (Grill 5, Q7): search, channel chips, status,
   range - each control showing its value, no visible label, so the bar reads in one line. */
const filterBar = (label, chips, extra = '') => `      <div class="filter-bar">
        ${searchField(label)}
        <div class="chips">${chips}</div>${extra ? `\n        ${extra}` : ''}
      </div>`;

const tcards = (items) => `<div class="tcards">
${items
  .map(
    ([kind, label, value, sub]) => `        <div class="tcard ${kind}">
          <div class="label">${label}</div>
          <div class="value">${value}</div>
          <div class="sub">${sub}</div>
        </div>`,
  )
  .join('\n')}
      </div>`;

/* `footClass` is the panel foot's own modifier (43's pager), so a state can arrange the strip without
   restyling `.panel-foot` for every panel that has one. */
const panel = (title, meta, body, foot = '', headMarkup = '', footClass = '') => `      <section class="panel">
        <div class="panel-head">
${
  headMarkup ||
  `          <h2>${title}</h2>
          ${meta ? `<span class="meta">${meta}</span>` : ''}`
}
        </div>
        <div class="panel-body">
${body}
        </div>
${foot ? `        <div class="panel-foot${footClass ? ` ${footClass}` : ''}">${foot}</div>\n` : ''}      </section>`;

const channelCard = (channel, total, rows) => `      <section class="panel">
        <div class="panel-head">
          <h2>${channel}</h2>
          <span class="meta">${total} <button class="expander" aria-expanded="true" aria-label="Collapse ${channel}">
            <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="m2.6 7.7 3.4-3.5 3.4 3.5" /></svg>
          </button></span>
        </div>
        <div class="panel-body">
          <div class="acc-grid">
${rows.map(([label, value]) => `            <span><b>${label}</b> ${value}</span>`).join('\n')}
          </div>
        </div>
      </section>`;

/* --------------------------------------------------------------------------------------------
 * 27 - Deliveries: the operations home.
 *
 * One row per delivery. `created` and `sent` are two instants of their own (AC-53): a row that has
 * not been sent carries an em dash, never a reason, in Sent. The reason a delivery is not on its way
 * belongs to Status, as the line under the badge - provider rejected, transport_unavailable, event
 * muted, not yet due - so a failed row is traced to the person without putting a contact value in the
 * grid.
 * The member cell opens the drawer (FR-51); the event cell opens that event's plan page (AC-71).
 * ------------------------------------------------------------------------------------------ */
const deliveryRows = [
  {
    member: 'Ama Mensah',
    no: 'M-1001',
    event: 'Sunday Service',
    kind: 'announce',
    channel: 'Email',
    status: 'sent',
    tone: 'ok',
    reason: '',
    attempts: 1,
    dest: 'a•••@example.org',
    created: '26 Nov 14:00',
    sent: '26 Nov 14:02',
    action: '<button class="btn small">Replay</button>',
  },
  {
    member: 'Kofi Appiah',
    no: 'M-1008',
    event: 'Sunday Service',
    kind: 'starts',
    channel: 'SMS',
    status: 'sent',
    tone: 'ok',
    reason: '',
    attempts: 1,
    dest: '+234•••••0142',
    created: '26 Nov 14:00',
    sent: '26 Nov 14:02',
    action: '<button class="btn small">Replay</button>',
  },
  {
    member: 'Yaw Darko',
    no: 'M-1006',
    event: 'Sunday Service',
    kind: 'last',
    channel: 'WhatsApp',
    status: 'sent',
    tone: 'ok',
    reason: '',
    attempts: 1,
    dest: '+234•••••0203',
    created: '26 Nov 14:00',
    sent: '26 Nov 14:01',
    action: '<button class="btn small">Replay</button>',
  },
  {
    member: 'Adaeze Okonkwo',
    no: 'M-0431',
    event: 'Carols by Candlelight',
    kind: 'reminder',
    channel: 'SMS',
    status: 'failed',
    tone: 'bad',
    reason: 'transport_unavailable · retryable',
    retryable: true,
    attempts: 2,
    dest: '+234•••••0188',
    created: '25 Nov 14:00',
    sent: '—',
    action: '<button class="btn small">Retry</button>',
  },
  {
    member: 'Emeka Balogun',
    no: 'M-0577',
    event: 'Carols by Candlelight',
    kind: 'announce',
    channel: 'Email',
    status: 'failed',
    tone: 'bad',
    reason: 'provider rejected',
    attempts: 1,
    dest: 'b•••@example.org',
    created: '25 Nov 14:00',
    sent: '—',
    action: '',
  },
  {
    member: 'Halima Yusuf',
    no: 'M-0602',
    event: 'Youth Night',
    kind: 'announce',
    channel: 'WhatsApp',
    status: 'queued',
    tone: '',
    reason: 'not yet due',
    attempts: 0,
    dest: '+234•••••0311',
    created: '26 Nov 14:00',
    sent: '—',
    action: '',
  },
  {
    member: 'Ngozi Adeyemi',
    no: 'M-0718',
    event: 'Youth Night',
    kind: 'reminder',
    channel: 'SMS',
    status: 'skipped',
    tone: '',
    reason: 'event muted',
    attempts: 0,
    dest: '+234•••••0417',
    created: '26 Nov 14:00',
    sent: '—',
    action: '<button class="btn small">Lift mute</button>',
  },
  {
    member: 'Tunde Fashola',
    no: 'M-0803',
    event: 'Men’s Fellowship',
    kind: 'announce',
    channel: 'Email',
    status: 'sent',
    tone: 'ok',
    reason: '',
    attempts: 1,
    dest: 'c•••@example.org',
    created: '24 Nov 14:00',
    sent: '24 Nov 14:03',
    action: '<button class="btn small">Replay</button>',
  },
];

/*
 * The failed set the retry selection works on: the sixteen rows the range holds (12 retryable =
 * email 2, SMS 9, WhatsApp 1; 4 terminal = 3 provider rejected, 1 channel unconfigured). The view is
 * the whole filtered set, so every one of the twelve ids the action names has been rendered by the
 * client - a selection never runs over a row it has not received (FR-53).
 */
const failedRows = [
  { member: 'Adaeze Okonkwo', no: 'M-0431', event: 'Carols by Candlelight', kind: 'reminder', channel: 'SMS', status: 'failed', tone: 'bad', reason: 'transport_unavailable · retryable', retryable: true, attempts: 2, dest: '+234•••••0188', created: '25 Nov 14:00', sent: '—', action: '<button class="btn small">Retry</button>' },
  { member: 'Ngozi Adeyemi', no: 'M-0718', event: 'Youth Night', kind: 'starts', channel: 'SMS', status: 'failed', tone: 'bad', reason: 'transport_unavailable · retryable', retryable: true, attempts: 3, dest: '+234•••••0417', created: '26 Nov 09:00', sent: '—', action: '<button class="btn small">Retry</button>' },
  { member: 'Tunde Fashola', no: 'M-0803', event: 'Sunday Service', kind: 'reminder', channel: 'SMS', status: 'failed', tone: 'bad', reason: 'transport_unavailable · retryable', retryable: true, attempts: 2, dest: '+234•••••0330', created: '25 Nov 09:00', sent: '—', action: '<button class="btn small">Retry</button>' },
  { member: 'Halima Yusuf', no: 'M-0602', event: 'Youth Night', kind: 'announce', channel: 'WhatsApp', status: 'failed', tone: 'bad', reason: 'transport_unavailable · retryable', retryable: true, attempts: 1, dest: '+234•••••0311', created: '26 Nov 14:00', sent: '—', action: '<button class="btn small">Retry</button>' },
  { member: 'Kofi Appiah', no: 'M-1008', event: 'Sunday Service', kind: 'announce', channel: 'SMS', status: 'failed', tone: 'bad', reason: 'transport_unavailable · retryable', retryable: true, attempts: 1, dest: '+234•••••0142', created: '24 Nov 14:00', sent: '—', action: '<button class="btn small">Retry</button>' },
  { member: 'Yaw Darko', no: 'M-1006', event: 'Sunday Service', kind: 'last', channel: 'SMS', status: 'failed', tone: 'bad', reason: 'transport_unavailable · retryable', retryable: true, attempts: 2, dest: '+234•••••0203', created: '26 Nov 11:00', sent: '—', action: '<button class="btn small">Retry</button>' },
  { member: 'Ama Mensah', no: 'M-1001', event: 'Sunday Service', kind: 'starts', channel: 'Email', status: 'failed', tone: 'bad', reason: 'transport_unavailable · retryable', retryable: true, attempts: 1, dest: 'a•••@example.org', created: '26 Nov 08:30', sent: '—', action: '<button class="btn small">Retry</button>' },
  { member: 'Akosua Boateng', no: 'M-0455', event: 'Carols by Candlelight', kind: 'last', channel: 'SMS', status: 'failed', tone: 'bad', reason: 'transport_unavailable · retryable', retryable: true, attempts: 2, dest: '+234•••••0522', created: '25 Nov 21:30', sent: '—', action: '<button class="btn small">Retry</button>' },
  { member: 'Fatima Bello', no: 'M-0688', event: 'Sunday Service', kind: 'reminder', channel: 'SMS', status: 'failed', tone: 'bad', reason: 'transport_unavailable · retryable', retryable: true, attempts: 2, dest: '+234•••••0741', created: '25 Nov 09:00', sent: '—', action: '<button class="btn small">Retry</button>' },
  { member: 'Kwame Asante', no: 'M-0742', event: 'Sunday Service', kind: 'starts', channel: 'SMS', status: 'failed', tone: 'bad', reason: 'transport_unavailable · retryable', retryable: true, attempts: 1, dest: '+234•••••0819', created: '26 Nov 08:30', sent: '—', action: '<button class="btn small">Retry</button>' },
  { member: 'Mabel Owusu', no: 'M-0790', event: 'Carols by Candlelight', kind: 'starts', channel: 'Email', status: 'failed', tone: 'bad', reason: 'transport_unavailable · retryable', retryable: true, attempts: 1, dest: 'm•••@example.org', created: '24 Nov 18:30', sent: '—', action: '<button class="btn small">Retry</button>' },
  { member: 'Rukayat Salami', no: 'M-0866', event: 'Youth Night', kind: 'last', channel: 'SMS', status: 'failed', tone: 'bad', reason: 'transport_unavailable · retryable', retryable: true, attempts: 2, dest: '+234•••••0913', created: '26 Nov 20:30', sent: '—', action: '<button class="btn small">Retry</button>' },
  { member: 'Emeka Balogun', no: 'M-0577', event: 'Carols by Candlelight', kind: 'announce', channel: 'Email', status: 'failed', tone: 'bad', reason: 'provider rejected · terminal', attempts: 1, dest: 'b•••@example.org', created: '24 Nov 14:00', sent: '—', action: '' },
  { member: 'Chidi Nwosu', no: 'M-0612', event: 'Youth Night', kind: 'reminder', channel: 'SMS', status: 'failed', tone: 'bad', reason: 'channel unconfigured · terminal', attempts: 1, dest: '+234•••••0644', created: '26 Nov 09:00', sent: '—', action: '' },
  { member: 'Sefu Adjei', no: 'M-0821', event: 'Men’s Fellowship', kind: 'announce', channel: 'Email', status: 'failed', tone: 'bad', reason: 'provider rejected · terminal', attempts: 1, dest: 's•••@example.org', created: '25 Nov 07:00', sent: '—', action: '' },
  { member: 'Daniel Eze', no: 'M-0902', event: 'Sunday Service', kind: 'announce', channel: 'SMS', status: 'failed', tone: 'bad', reason: 'provider rejected · terminal', attempts: 1, dest: '+234•••••0955', created: '24 Nov 14:00', sent: '—', action: '' },
];

const deliveryRow = (row, selection) => `              <tr>${selection ? `<td class="sel-cell">${row.retryable ? `<span class="cbox on" role="checkbox" aria-checked="true" tabindex="0" aria-label="Select ${row.member}’s ${row.channel} delivery">${tick}</span>` : ''}</td>` : ''}<td><button class="member-link"><b>${row.member}</b><small>${row.no}</small></button></td><td><button class="cell-link">${row.event}</button></td><td>${row.kind}</td><td>${row.channel}</td><td><div class="cell-stack"><span class="badge${row.tone ? ` ${row.tone}` : ''}">${row.status}</span>${row.reason ? `<small>${row.reason}</small>` : ''}</div></td><td class="num">${row.attempts}</td><td class="mono">${row.dest}</td><td class="nw">${row.created}</td><td class="nw">${row.sent}</td><td>${row.action}</td></tr>`;

/* The status control is a select: `Retryable failures (12)` is one of its options, and the count
   lives in the option's own label (FR-32, AC-50). `open` draws the list, so a reader can see it. */
const statusOptions = ['Any status', 'Sent', 'Skipped', 'Failed', 'Queued', 'Retryable failures (12)'];
const statusControl = ({ open = false, value = 'Any status' } = {}) =>
  open
    ? `            <div class="dd">
              <button class="dd-trigger" aria-haspopup="listbox" aria-expanded="true">${value} ${chev}</button>
              <div class="dd-list" role="listbox" aria-label="Status">
${statusOptions
  .map(
    (option) =>
      `                <div class="dd-opt${option === value ? ' sel' : ''}" role="option"${option === value ? ' aria-selected="true"' : ''}>${option}</div>`,
  )
  .join('\n')}
              </div>
            </div>`
    : `            <div class="dd"><button class="dd-trigger" aria-haspopup="listbox" aria-expanded="false">${value} ${chev}</button></div>`;

const deliveries = ({ selection = false, statusOpen = false, pageBar = false } = {}) => {
  const rows = selection ? failedRows : deliveryRows;
  /* 27 draws the filters on the page bar below the four digest tiles (Grill 5, Q7): search, then the
     channel chips, then the status select, then the date range - the range chips, Message search and
     Send failure report stay in the head. The filtered set (36) and the overlay states (34, 35) keep
     the in-panel row they were signed with until their own re-cut. */
  const channelChips = selection
    ? '<button class="chip active">All 16</button><button class="chip">Email 3</button><button class="chip">SMS 11</button><button class="chip">WhatsApp 2</button>'
    : '<button class="chip active">All 2,134</button><button class="chip">Email 459</button><button class="chip">SMS 1,335</button><button class="chip">WhatsApp 340</button>';
  const pageFilterBar = pageBar
    ? `${filterBar(
        'Search event or member no.',
        channelChips,
        `${statusControl({ open: statusOpen })}
        <span class="select-mini">20–26 Nov 2026 ${chev}</span>`,
      )}\n`
    : '';
  return `${head(
    'Deliveries',
    selection
      ? '20–26 Nov 2026 (UTC) · failed only · 16 of 2,134 deliveries in view'
      : '20–26 Nov 2026 (UTC) · email, SMS and WhatsApp · 2,134 deliveries',
    `<div class="chips"><button class="chip">Today</button><button class="chip active">7 days</button><button class="chip">30 days</button></div>
          <button class="btn ghost">Message search</button>
          <button class="btn">Send failure report</button>`,
  )}
${tcards([
    ['sent', 'Sent', '1,904', 'accepted by a provider'],
    ['skipped', 'Skipped', '175', 'the member’s choice'],
    ['failures', 'Failed', '16', '12 retryable · 4 terminal'],
    ['queued', 'Queued', '39', 'pending or sending'],
  ])}
${pageFilterBar}      <div class="panels wide-left">
${panel(
  'Deliveries',
  '',
  `${pageBar ? '' : `          <div class="filters">
            <div class="chips">${channelChips}</div>
${statusControl(selection ? { value: 'Failed' } : { open: statusOpen })}
            <span class="select-mini">20–26 Nov 2026
              ${chev}
            </span>
            ${searchField('Search event or member no.')}
          </div>
`}          <table class="grid-table dense" aria-label="Deliveries">
            <colgroup>${selection ? '<col style="width: 4%" />' : ''}${selection ? '<col style="width: 10%" /><col style="width: 11%" /><col style="width: 8%" /><col style="width: 8%" /><col style="width: 10%" /><col style="width: 5%" /><col style="width: 15%" /><col style="width: 10%" /><col style="width: 10%" /><col style="width: 9%" />' : '<col style="width: 10%" /><col style="width: 11%" /><col style="width: 8%" /><col style="width: 8%" /><col style="width: 10%" /><col style="width: 6%" /><col style="width: 15%" /><col style="width: 10%" /><col style="width: 10%" /><col style="width: 12%" />'}</colgroup>
            <thead><tr>${selection ? `<th class="sel-cell"><span class="cbox on" role="checkbox" aria-checked="true" tabindex="0" aria-label="Select all retryable deliveries">${tick}</span></th>` : ''}<th>Member</th><th>Event</th><th>Kind</th><th>Channel</th><th>Status</th><th>Attempts</th><th>Destination</th><th>Created</th><th>Sent</th><th><span class="sr-only">Action</span></th></tr></thead>
            <tbody>
${rows.map((row) => deliveryRow(row, selection)).join('\n')}
            </tbody>
          </table>`,
  selection
    ? 'Retry re-checks the member’s live blocks, mutes and send controls, so a row can end skipped rather than sent. Each retryable failed row carries a checkbox and each terminal row carries none, so the selection can never include one; <b>Retry the retryable failures (12)</b> is disabled at zero, and <b>Select all 12 retryable</b> is the one-click path over the sixteen rows in view. The request names the twelve ids, never a filter (FR-53).'
    : 'Retry re-checks the member’s live blocks and mutes, so it can end skipped rather than sent. A terminal failure - provider rejected or channel unconfigured - carries no retry. Replay is one delivery at a time; a skipped row offers the lift instead. Sent is an em dash until the provider accepts the message. The status select offers a derived <b>Retryable failures (12)</b> option - failed rows whose last error is <span class="mono">transport_unavailable</span> - and the four terminal failures stay counted beside it (FR-32, AC-50).',
  selection
    ? `          <h2>Deliveries</h2>
          <div class="right"><span class="meta">16 of 16 in view · Failed · 12 retryable · 4 terminal · 12 selected</span><button class="btn small">Select all 12 retryable</button><button class="btn small primary">Retry the retryable failures (12)</button></div>`
    : `          <h2>Deliveries</h2>
          <div class="right"><span class="meta">8 of 2,134 in view · 12 retryable · 4 terminal</span><button class="btn small">Retry the retryable failures (12)</button></div>`,
)}
        <div class="col">
${channelCard('Email', '459', [
  ['Sent', '412'],
  ['Skipped', '38'],
  ['Failed', '3'],
  ['Queued', '6'],
])}
${channelCard('SMS', '1,335', [
  ['Sent', '1,204'],
  ['Skipped', '96'],
  ['Failed', '11'],
  ['Queued', '24'],
])}
${channelCard('WhatsApp', '340', [
  ['Sent', '288'],
  ['Skipped', '41'],
  ['Failed', '2'],
  ['Queued', '9'],
])}
        </div>
      </div>
      <p class="note">A skipped delivery is a member’s choice - a block, a mute, no contact or a cadence filter - and is never counted as a failure. Created and sent are two instants, and sent stays an em dash until it happens; there is no delivery receipt yet, so the page does not claim one. The status line carries the reason a row is not on its way. The event cell opens that event’s plan page, and the member cell opens the drawer.</p>`;
};

/* --------------------------------------------------------------------------------------------
 * 43 - Mutes & blocks: the live list and its lift.
 * ------------------------------------------------------------------------------------------ */
/* --------------------------------------------------------------------------------------------
 * 43 - Mutes & blocks, grouped by member (Grill round 4).
 *
 * One row per **member**, not per preference: the member's identity label links to their own page,
 * the Status cell counts what they carry (`Muted 2`, `Blocked 1`), Covers names the first two scopes
 * or channels with a `+N` for the rest, and Next to end is the earliest end date. The lift moved off
 * the landing into the row menu, so the landing is a register and the member page does the work.
 *
 * The fixture: **13 members, 18 preference rows** — twelve members hold at least one mute, five hold
 * at least one channel block, and four hold both (Adaeze, Emeka, Tunde, Yaw). The chips are member
 * counts, so they add up past All (12 + 5 = 17 over 13 members). Page 1 is the first ten members by
 * name; page 2 (Kwame Asante, Tunde Fashola, Yaw Darko) is not drawn.
 *
 * Every preference is a v8 roster row, with three moved off members this register no longer lists:
 * Adaeze's second mute was Ngozi Adeyemi's Sunday Service, Yaw's mute was Zainab Musa's Youth Night
 * and Emeka's mute was Peter Nwachukwu's Carols by Candlelight. Adaeze's WhatsApp block is the one
 * the member drawer (34) already shows as a skipped, channel-blocked delivery.
 * ------------------------------------------------------------------------------------------ */
const mutesByMember = [
  {
    name: 'Adaeze Okonkwo',
    identity: 'Female, 34y',
    no: 'M-0431',
    next: '12 Dec 2026',
    preferences: [
      ['Muted', 'Communion Week', 'period', 'Member', '12 Dec 2026'],
      ['Muted', 'Sunday Service', 'event', 'Member', '19 Dec 2026'],
      ['Blocked', 'WhatsApp', '', 'Member', '18 Jan 2027'],
    ],
  },
  {
    name: 'Ama Serwaa',
    identity: 'Female, 31y',
    no: 'M-1103',
    next: '9 Dec 2026',
    preferences: [['Muted', "Men's Fellowship", 'event', 'Officer', '9 Dec 2026']],
  },
  {
    name: 'Bola Adebayo',
    identity: 'Female, 29y',
    no: 'M-0614',
    next: '11 Dec 2026',
    preferences: [['Muted', 'Youth Night', 'event', 'Officer', '11 Dec 2026']],
  },
  {
    name: 'Chidinma Eze',
    identity: 'Female, 36y',
    no: 'M-0522',
    next: '16 Dec 2026',
    preferences: [['Muted', 'Harvest Thanksgiving', 'event', 'Member', '16 Dec 2026']],
  },
  {
    name: 'Chukwuemeka Obi',
    identity: 'Male, 33y',
    no: 'M-0905',
    next: '3 Apr 2027',
    preferences: [['Blocked', 'SMS', '', 'Officer', '3 Apr 2027']],
  },
  {
    name: 'Emeka Balogun',
    identity: 'Male, 41y',
    no: 'M-0577',
    next: '20 Dec 2026',
    preferences: [
      ['Muted', 'Carols by Candlelight', 'event', 'Officer', '20 Dec 2026'],
      ['Blocked', 'SMS', '', 'Officer', '18 Jan 2027'],
    ],
  },
  {
    name: 'Fatima Bello',
    identity: 'Female, 52y',
    no: 'M-0688',
    next: '12 Dec 2026',
    preferences: [['Muted', 'Advent Retreat', 'event', 'Member', '12 Dec 2026']],
  },
  {
    name: 'Grace Mensah',
    identity: 'Female, 27y',
    no: 'M-0677',
    next: '12 Dec 2026',
    preferences: [['Muted', 'Sunday Service', 'event', 'Officer', '12 Dec 2026']],
  },
  {
    name: 'Halima Yusuf',
    identity: 'Female, 41y',
    no: 'M-0602',
    next: '28 Dec 2026',
    preferences: [['Muted', 'Carols by Candlelight', 'event', 'Officer', '28 Dec 2026']],
  },
  {
    name: 'Ibrahim Sule',
    identity: 'Male, 38y',
    no: 'M-0651',
    next: '22 Dec 2026',
    preferences: [['Muted', 'Communion Week', 'period', 'Member', '22 Dec 2026']],
  },
  {
    name: 'Kwame Asante',
    identity: 'Male, 45y',
    no: 'M-0742',
    next: '22 Aug 2027',
    preferences: [['Muted', 'Convention 2027', 'event', 'Officer', '22 Aug 2027']],
  },
  {
    name: 'Tunde Fashola',
    identity: 'Male, 47y',
    no: 'M-0803',
    next: '24 Dec 2026',
    preferences: [
      ['Muted', 'Communion Week', 'period', 'Officer', '24 Dec 2026'],
      ['Blocked', 'WhatsApp', '', 'Officer', '24 Feb 2027'],
    ],
  },
  {
    name: 'Yaw Darko',
    identity: 'Male, 30y',
    no: 'M-1006',
    next: '13 Dec 2026',
    preferences: [
      ['Muted', 'Youth Night', 'event', 'Member', '13 Dec 2026'],
      ['Blocked', 'Email', '', 'Member', '2 Jan 2027'],
    ],
  },
];

/* The badge count for one status, and the Covers text: the first two names, then `+N`. */
const countOf = (member, status) =>
  member.preferences.filter(([value]) => value === status).length;
const coversOf = (member) => {
  const names = member.preferences.map(([, cover]) => cover);
  const more = names.length - 2;
  return `${names.slice(0, 2).join(', ')}${more > 0 ? ` <span class="cover-more">+${more}</span>` : ''}`;
};

const mutesRow = (member) => {
  const muted = countOf(member, 'Muted');
  const blocked = countOf(member, 'Blocked');
  const badges = `${muted ? `<span class="badge subtle">Muted ${muted}</span>` : ''}${
    blocked ? `<span class="badge warn">Blocked ${blocked}</span>` : ''
  }`;
  return `              <tr><td><a class="member-link" href="#/notifications/mutes-blocks/${member.no}"><b>${member.name} (${member.identity})</b><small>${member.no}</small></a></td><td><div class="status-badges">${badges}</div></td><td>${coversOf(member)}</td><td class="nw">${member.next}</td><td class="action"><button class="row-kebab" aria-label="Actions for ${member.name}">${kebabIcon}</button></td></tr>`;
};

const pageOne = mutesByMember.slice(0, 10);

const mutesBlocks = () => `${head(
  'Mutes & blocks',
  'Every live mute and channel block, who set it and when it ends, with the lift for a member who changes their mind.',
  // The trailing edge holds the verb, with the bare Refresh immediately before it (drift checklist,
  // Utility order). Same refresh glyph as the v2-events landing; the verb opens the create dialog.
  `<button class="icon-btn" aria-label="Refresh"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7" /><path d="M13 2.6V5h-2.4" /></svg></button>
          <button class="btn primary">New mute or block</button>`,
)}
${filterBar('Search member or number', '<button class="chip active">All 13</button><button class="chip">Mutes 12</button><button class="chip">Blocks 5</button>')}
${panel(
  'Live mutes and blocks',
  '10 of 13 in view',
  // The member cell is the Members landing's identity label - Name (Gender, Ny) over the muted
  // number - and it opens that member's own page. Status is a pair of Fluent Badges carrying the
  // member's own counts, Covers the first two scopes or channels, and Next to end the earliest of
  // them. There is no inline lift on the landing: the trailing kebab holds it.
  `          <table class="grid-table" aria-label="Live mutes and blocks">
            <colgroup><col style="width: 30%" /><col style="width: 17%" /><col style="width: 28%" /><col style="width: 15%" /><col style="width: 10%" /></colgroup>
            <thead><tr><th>Member</th><th>Status</th><th>Covers</th><th>Next to end</th><th><span class="sr-only">Action</span></th></tr></thead>
            <tbody>
${pageOne.map((member) => mutesRow(member)).join('\n')}
            </tbody>
          </table>`,
  // The pager is the members landing's panel foot, not a second one: the page count at the start,
  // Previous (disabled on page 1) and Next at 26 px at the trailing edge.
  `<span>Page 1 of 2 · 10 per page</span>
          <span class="pager-verbs">
            <button class="btn" disabled aria-label="Previous page"><svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7.7 2.6-3.5 3.4 3.5 3.4" /></svg>Previous</button>
            <button class="btn">Next<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.3 2.6 3.5 3.4-3.5 3.4" /></svg></button>
          </span>`,
  '',
  'pager',
)}
      <p class="mutes-foot"><b>A mute or block</b> ends by itself on its date. <b>Lifting one early</b> happens only at the member's own request; <b>the audit</b> keeps the actor, the method, the reference and the time.</p>
      <p class="note">The chips count members, not preferences, so Mutes and Blocks add up past All when a member carries both. The event card counts these and never lists the names: who declined one service is privacy, not an explanation. The named list is here and on the member's own record.</p>`;

/* --------------------------------------------------------------------------------------------
 * 43d - one member's page: the three live preferences, each with its own lift.
 * ------------------------------------------------------------------------------------------ */
const preferenceRow = ([status, cover, kind, source, ends]) => {
  const block = status === 'Blocked';
  return `              <tr><td><span class="badge ${block ? 'warn' : 'subtle'}">${status}</span></td><td>${cover}${kind ? ` (${kind})` : ''}</td><td>${source}</td><td class="nw">${ends}</td><td class="action"><button class="btn small">${block ? 'Unblock' : 'Unmute'}</button></td></tr>`;
};

const memberPreferences = () => {
  const member = mutesByMember[0];
  return `${head(
    `${member.name} (${member.identity}) <span class="id-no">· ${member.no}</span>`,
    '3 live preferences · 2 mutes · 1 channel block · the lift for each sits on its own row.',
    // The landing's two controls, with the member fixed by the page.
    `<button class="icon-btn" aria-label="Refresh"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7" /><path d="M13 2.6V5h-2.4" /></svg></button>
          <button class="btn primary">New mute or block</button>`,
    '<button class="link">← Back to live mutes and blocks</button>',
  )}
${panel(
  'Live mutes and blocks',
  '3 in view',
  // One row per preference, in the API's order - the mutes, then the block. The five facts are the
  // landing's, minus the member: status, scope or channel, how it was set, and the date it ends.
  `          <table class="grid-table" aria-label="Live mutes and blocks for ${member.name}">
            <colgroup><col style="width: 14%" /><col style="width: 38%" /><col style="width: 16%" /><col style="width: 17%" /><col style="width: 15%" /></colgroup>
            <thead><tr><th>Status</th><th>Scope or channel</th><th>How it was set</th><th>Ends</th><th><span class="sr-only">Action</span></th></tr></thead>
            <tbody>
${member.preferences.map((preference) => preferenceRow(preference)).join('\n')}
            </tbody>
          </table>`,
)}
      <p class="note">The lift records the actor, the method, the reference and the time. Nothing already skipped is sent, and each preference ends by itself on its date.</p>`;
};

/* --------------------------------------------------------------------------------------------
 * 28, 31 and 44 - the event-scoped plan page, now a **status page** (AC-92, N-12).
 *
 * It authors nothing: no slot, template, flier or audience control lives here (AC-92). Its two
 * states are 44 (nothing in force, with its Revise confirmation) and 28 (a revision in force, with
 * the rail and the one-line history), and 31 is 28 under the change-notice trigger. The Frozen-pair
 * panel and the revision dialog retired with the 2026-12-03 amendment: the pair is on the plan line
 * and Revise is one direct verb with one confirmation.
 *
 * It is an **Events route** (FR-49, AC-71, AC-92): 28, 31 and 44 mark the **Events** top-nav item
 * active, carry the event as their breadcrumb (the link back to it), show the Events sidebar with
 * **no Notifications sub-nav**, and put two things in the head - one link to the frozen template and
 * the line that the event owns the plan and the template owns the words. 49 predates the amendment
 * and still draws the Notifications-section backdrop; it is re-cut in its own round.
 * ------------------------------------------------------------------------------------------ */
const ownershipLine = 'The event owns the plan; the template owns the words.';

/* `home` is the page's section. `events` draws the amended chrome above; `notifications` is the
   superseded backdrop 49 still carries (it marks no sub-nav item active there). */
const planHead = ({ controls, meta, event, home = 'events', frozen = '' }) => {
  if (home !== 'events') {
    return head(
      'Notifications plan',
      meta,
      controls,
      `<button class="link">← Back to ${event}</button>`,
    );
  }
  const note = `${
    frozen ? `<button class="link">From template: ${frozen}</button> · ` : ''
  }<span>${ownershipLine}</span>`;
  return head(
    'Notifications plan',
    meta,
    controls,
    `<button class="link">Events</button> / <button class="link">${event}</button>`,
    note,
  );
};

/* The plan's identity: the revision in force, when it went in force, the frozen pair, and the next
   send that is not suppressed - the SMS control leaves email and WhatsApp sending (FR-93). */
const inForceLine = () => `      <div class="plan-line">
        <span class="badge ok">In force</span>
        <span class="who">since <b>18 Nov 2026, 14:00</b></span>
        <span class="who">frozen <b>Sunday announcement · r7</b></span>
        <span class="who">plan revision <b>r4</b></span>
        <span class="who">next send <b>5 Dec 2026, 09:00</b></span>
        <span class="who">SMS off for this event</span>
      </div>`;

/*
 * The nine instances the revision materialised. One row per (slot, occurrence); `announce` is
 * anchor `revision`, so it resolves once; `reminder` and `starts` repeat per occurrence. Every fired
 * row partitions 279 deliveries (email 97 + WhatsApp 54 + SMS 128) into sent + skipped + failed.
 * Sent 812 + skipped 19 + failed 6 + queued 0 = 837 = 3 x 279, for the three instances that have
 * fanned out. A pending instance carries 151 deliveries, not 279: SMS is off for this event, so its
 * row resolves email 97 + WhatsApp 54 only, and still writes its 128 inbox messages (FR-91). It
 * carries an em dash in Sent: its delivery rows are written when it fires.
 */
const instanceRows = [
  ['announce', '— · at revise', '18 Nov 14:00', '279', '271', '4', '4', '0'],
  ['reminder', '29 Nov 2026', '28 Nov 09:00', '279', '273', '5', '1', '0'],
  ['starts', '29 Nov 2026', '29 Nov 08:30', '279', '268', '10', '1', '0'],
  ['reminder', '6 Dec 2026', '5 Dec 09:00', '151', '—', '—', '—', '—'],
  ['starts', '6 Dec 2026', '6 Dec 08:30', '151', '—', '—', '—', '—'],
  ['reminder', '13 Dec 2026', '12 Dec 09:00', '151', '—', '—', '—', '—'],
  ['starts', '13 Dec 2026', '13 Dec 08:30', '151', '—', '—', '—', '—'],
  ['reminder', '20 Dec 2026', '19 Dec 09:00', '151', '—', '—', '—', '—'],
  ['starts', '20 Dec 2026', '20 Dec 08:30', '151', '—', '—', '—', '—'],
];

const instancesPanel = () => panel(
  'Instances',
  '9 of 366 · 3 kinds · 4 occurrences',
  `          <table class="grid-table" aria-label="Plan instances">
            <colgroup><col style="width: 13%" /><col style="width: 19%" /><col style="width: 17%" /><col style="width: 11%" /><col style="width: 12%" /><col style="width: 8%" /><col style="width: 10%" /><col style="width: 10%" /></colgroup>
            <thead><tr><th>Kind</th><th>Occurrence</th><th>Resolved</th><th>Deliveries</th><th>Sent</th><th>Skipped</th><th>Failed</th><th>Queued</th></tr></thead>
            <tbody>
${instanceRows
  .map(
    (row) => `              <tr><td>${row[0]}</td><td>${row[1]}</td><td class="mono nw">${row[2]}</td><td class="num">${row[3]}</td><td class="num">${row[4]}</td><td class="num">${row[5]}</td><td class="num">${row[6]}</td><td class="num">${row[7]}</td></tr>`,
  )
  .join('\n')}
            </tbody>
          </table>
          <p class="note" style="margin-top:10px">Each of the three fired instances wrote <b>128 inbox messages</b> beside its 279 deliveries, because every slot carries an SMS body and the inbox inherits it (FR-70, FR-84). Each pending instance writes <b>151 deliveries</b> - email 97 and WhatsApp 54 - and still 128 inbox rows, because SMS is off and the inbox row is written all the same (FR-91). The inbox is the member’s readable copy, not one of the deliveries.</p>`,
  'The instance is the unit the fan-out turns into inbox messages, and its deliveries follow. A cancelled occurrence produces no instance; an occurrence generated after the revision went in force still materialises, inside the 366 cap and the 90-day horizon (FR-5). A kind or slot control cancels a pending instance before fan-out and writes no inbox row, so its rows would leave this table (FR-91).',
);

/* The plan's own deliveries: its six failures and two sent rows, with the two audited verbs. Every
   SMS row here is refused while the SMS control is live: retry and replay answer
   `delivery_not_retryable` (FR-52, FR-53, FR-92). */
const planDeliveryRows = [
  ['Adaeze Okonkwo', 'M-0431', 'reminder', 'SMS', 'failed', 'transport_unavailable · retry refused', '2', '+234•••••0188', '28 Nov 09:00', '—', '<button class="btn small" disabled aria-disabled="true">Retry</button>'],
  ['Emeka Balogun', 'M-0577', 'announce', 'Email', 'failed', 'provider rejected · terminal', '1', 'b•••@example.org', '18 Nov 14:00', '—', ''],
  ['Ngozi Adeyemi', 'M-0718', 'starts', 'SMS', 'failed', 'transport_unavailable · retry refused', '3', '+234•••••0417', '29 Nov 08:30', '—', '<button class="btn small" disabled aria-disabled="true">Retry</button>'],
  ['Tunde Fashola', 'M-0803', 'reminder', 'SMS', 'failed', 'transport_unavailable · retry refused', '2', '+234•••••0330', '28 Nov 09:00', '—', '<button class="btn small" disabled aria-disabled="true">Retry</button>'],
  ['Halima Yusuf', 'M-0602', 'starts', 'SMS', 'failed', 'transport_unavailable · retry refused', '4', '+234•••••0311', '29 Nov 08:30', '—', '<button class="btn small" disabled aria-disabled="true">Retry</button>'],
  ['Yaw Darko', 'M-1006', 'starts', 'SMS', 'failed', 'transport_unavailable · retry refused', '2', '+234•••••0203', '29 Nov 08:30', '—', '<button class="btn small" disabled aria-disabled="true">Retry</button>'],
  ['Ama Mensah', 'M-1001', 'announce', 'Email', 'sent', '', '1', 'a•••@example.org', '18 Nov 14:00', '18 Nov 14:01', '<button class="btn small">Replay</button>'],
  ['Kofi Appiah', 'M-1008', 'starts', 'SMS', 'sent', '', '1', '+234•••••0142', '29 Nov 08:30', '29 Nov 08:31', '<button class="btn small" disabled aria-disabled="true">Replay</button>'],
];

const planDeliveriesPanel = () => panel(
  'Deliveries',
  '',
  `          <table class="grid-table dense" aria-label="This plan's deliveries">
            <colgroup><col style="width: 14%" /><col style="width: 9%" /><col style="width: 8%" /><col style="width: 16%" /><col style="width: 7%" /><col style="width: 17%" /><col style="width: 10%" /><col style="width: 10%" /><col style="width: 9%" /></colgroup>
            <thead><tr><th>Member</th><th>Kind</th><th>Channel</th><th>Status</th><th>Attempts</th><th>Destination</th><th>Created</th><th>Sent</th><th><span class="sr-only">Action</span></th></tr></thead>
            <tbody>
${planDeliveryRows
  .map(
    (row) => `              <tr><td><button class="member-link"><b>${row[0]}</b><small>${row[1]}</small></button></td><td>${row[2]}</td><td>${row[3]}</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge${row[4] === 'failed' ? ' bad' : ' ok'}">${row[4]}</span>${row[5] ? `<small>${row[5]}</small>` : ''}</div></td><td class="num">${row[6]}</td><td class="mono">${row[7]}</td><td class="nw">${row[8]}</td><td class="nw">${row[9]}</td><td>${row[10]}</td></tr>`,
  )
  .join('\n')}
            </tbody>
          </table>`,
  '8 of 837 rows in view: all six failures and two sent rows. A retry re-checks the member’s live blocks, mutes and controls, so it can end skipped - and while SMS is off every SMS retry or replay is refused <span class="mono">delivery_not_retryable</span>, which is why the five SMS verbs are disabled (FR-92). The email failure is provider rejected, which is terminal. Replay is one delivery at a time and is refused for a `change` notice. Destinations are masked.',
  `          <h2>Deliveries</h2>
          <div class="right"><span class="meta">8 of 837 in view · 0 retryable · SMS off</span><button class="btn small" disabled aria-disabled="true">Retry all failed</button></div>`,
);

/* History is a one-line disclosure in the rail: "3 earlier revisions", collapsed. Expanding it lists
   the superseded and cancelled revisions; it is not a third state and not a panel (N-12, AC-92). */
const historyDisclosure = () => `      <div class="history-line">
        <div><span class="hl-title">History</span><span class="hl-note">3 earlier revisions · nothing deleted</span></div>
        <button class="expander" aria-expanded="false" aria-label="Show the 3 earlier revisions">
          <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="m2.6 4.3 3.4 3.5 3.4-3.5" /></svg>
        </button>
      </div>`;

/* The rail's KPI cards: the four counts the plan is read by (AC-92). */
const railKpis = () => `      <div class="rail-kpis" aria-label="The plan’s counts">
        <div class="kpi"><div class="kpi-eyebrow">Instances</div><div class="kpi-value count">9</div><div class="kpi-caption">3 kinds over 4 occurrences · 9 of 366</div></div>
        <div class="kpi"><div class="kpi-eyebrow">Recipients</div><div class="kpi-value count">128</div><div class="kpi-caption">the event’s own audience · of 150</div></div>
        <div class="kpi"><div class="kpi-eyebrow">Deliveries</div><div class="kpi-value count">837</div><div class="kpi-caption">written · 3 of 9 instances fanned out</div></div>
        <div class="kpi"><div class="kpi-eyebrow">Failed</div><div class="kpi-value count attention">6</div><div class="kpi-caption">1 terminal · 5 refused while SMS is off</div></div>
      </div>`;

/* The plan's per-channel read: the inbox is a written message, not one of the deliveries, and its
   count matches SMS because every SMS recipient gets the slot's SMS body as their inbox copy
   (FR-70, FR-86). The Inbox tile is the one the owner reads against the SMS tile - and it is the
   tile a channel control does not move: the row is still written, the deliveries are not (FR-91). */
const planChannelsPanel = () => panel(
  'Recipients by channel',
  'the event’s own audience · 150',
  `          <div class="stat-row">
            <div class="stat"><div class="n count">97</div><div class="l">Email</div></div>
            <div class="stat"><div class="n count">54</div><div class="l">WhatsApp</div></div>
            <div class="stat"><div class="n count">128</div><div class="l">SMS</div><div class="eff"><b>0 will send</b> - SMS is off for this event</div></div>
            <div class="stat"><div class="n count">128</div><div class="l">Inbox</div></div>
          </div>
          <p class="note" style="margin-top:10px">128 of the event’s 150 resolve at least one channel. SMS resolves 128 but <b>0 will send</b>: every SMS delivery is <span class="mono">skipped/event_suppressed</span> while the control is live, and the reason outranks a member’s own block (FR-9). The Inbox count stays 128 because the inbox row is still written and renders the slot’s SMS body - the inbox is not a delivery channel (FR-91). Counts are live: they can fall without a revision (FR-92).</p>`,
);

/*
 * The Send controls: live, per event, append-only (FR-90). One row per live control with its note,
 * author and instant, and the one verb that adds another. It sits above the counts it explains,
 * because the channel readout beneath it reads 0 will send (FR-93).
 */
const sendControlsPanel = () => panel(
  'Send controls',
  '',
  `          <div class="sup-list">
            <div class="sup-row">
              <span class="sup-ax">SMS <span class="badge">off</span></span>
              <span class="sup-note">“SMS budget this month”</span>
              <span class="sup-who">A. Mensah · 2 Dec 2026, 14:02</span>
              <button class="btn small">Revoke</button>
            </div>
          </div>
          <p class="note" style="margin-top:10px">Live: a control is read at fan-out and at delivery, so the counts below can fall without a revision. It is revoked, never deleted, and it carries who added it and when. A <b>kind</b> or <b>slot</b> control stops the instance <b>and its inbox row</b>; a <b>channel</b> control skips only that channel’s deliveries, so the inbox still receives the SMS body (FR-90, FR-91).</p>`,
  '',
  `          <h2>Send controls</h2>
          <span class="meta">1 live · applies to work not yet sent</span>
          <div class="right"><button class="btn small">Add suppression</button></div>`,
);

/* The change-notice trigger: the frozen revision carries the slot-less `change` body, and the plan
   offers it on demand. Triggering writes one append-only notice linked to the frozen pair; it creates
   no instance and moves no slot (FR-95). It obeys a channel control, never the kind axis (FR-94). */
const changeTriggerPanel = () => panel(
  'Change notice',
  'from the frozen revision · not a slot · 128 recipients',
  `          <p class="note" style="margin:0">The frozen revision carries the <b>change</b> body, so this plan can tell everyone already notified that a service is cancelled, moved or postponed. Triggering writes <b>one append-only notice</b> linked to the frozen pair - no instance, no slot, no schedule change - and the officer supplies only <b>what changed</b> and a <b>reason</b>, prefilled from the cancelled occurrence’s note when there is one (FR-95). It sends on the channels not suppressed: email and WhatsApp here, because SMS is off for this event, while the inbox still receives the body (FR-94). A revision with no change body simply offers no trigger.</p>`,
  '<button class="btn small">Trigger notice</button>',
);

/* 28 - a revision is in force. The main column is the plan line, the Send controls, the change-notice
   trigger, the instances and the deliveries; the rail is the KPI counts, the per-channel recipients
   and the one-line history (AC-92). The Frozen-pair panel and the long newer-revision paragraph are
   gone: the pair is on the plan line and the newer ready revision is one line with Re-freeze inline. */
const planInForceSuperseded = ({ event = 'Sunday Service', home = 'events' } = {}) => `${planHead({
  controls: '<button class="btn ghost">Cancel plan</button>',
  meta: `${event} · weekly on Sunday, 09:00–11:00 · Auditorium`,
  event,
  home,
  frozen: home === 'events' ? 'Sunday announcement, r7' : '',
})}
${inForceLine()}
      <div class="plan-grid">
        <div class="col">
      <p class="plan-live"><b>Sunday announcement has a newer ready revision - r8</b>, published 1 Dec 2026, 14:05. <button class="link">Revise</button> adopts it: r8 changes the schedule, so it writes plan revision r5 and rematerialises the future instances; sent history is untouched.</p>
${sendControlsPanel()}
${changeTriggerPanel()}
${instancesPanel()}
${planDeliveriesPanel()}
        </div>
        <aside class="rail" aria-label="The plan at a glance">
${railKpis()}
${planChannelsPanel()}
${historyDisclosure()}
        </aside>
      </div>`;

/*
 * 44 - nothing in force, in four sub-states (the Plans amendment, 2026-12-12). One coherent fixture
 * runs through all four: the Carols by Candlelight event with three templates that select it -
 * Carols announcement (r5), Carols invitation (r2) and Carols evening (r4) - and only their ready /
 * draft / archived states move.
 *
 *   ready      - one ready match: the caption names it, Revise is enabled, no picker anywhere
 *   none       - no ready match: the `not ready yet` caption, Revise disabled with its caption line
 *   several    - two ready matches: Revise enabled; the picker lives in the Revise confirmation
 *   cancelled  - the plan was cancelled: the Cancelled chip and reason line on the same shell, and
 *                the rail carries the cancelled revision (reason, author, instant)
 *
 * Revise is a direct verb: it opens one confirmation that restates the template, the frozen pair and
 * the counts, with a picker when several ready templates match (AC-92, FR-79, FR-80, FR-87).
 */
const carolsTemplates = {
  ready: { announcement: 'ready', invitation: 'draft', evening: 'archived' },
  none: { announcement: 'draft', invitation: 'draft', evening: 'archived' },
  several: { announcement: 'ready', invitation: 'ready', evening: 'draft' },
  cancelled: { announcement: 'ready', invitation: 'draft', evening: 'archived' },
};

const carolsTemplateRow = (name, revision, state) => {
  const mark =
    state === 'ready'
      ? `<span class="badge current">ready</span>offered at revise`
      : state === 'draft'
        ? `<span class="badge warn">draft</span>not offered`
        : `<span class="badge">archived</span>not offered`;
  return `            <div class="match"><span class="nm"><b>${name}</b> · ${revision}</span><span class="mt">${mark}</span></div>`;
};

const carolsEventPanel = () => `      <section class="panel">
        <div class="panel-head">
          <h2>Event</h2>
          <span class="meta">active · one date</span>
        </div>
        <div class="panel-body">
          <div class="acc-grid" style="grid-template-columns:1fr">
            <span><b>Cycle</b> one date · 24 Dec 2026</span>
            <span><b>Next occurrence</b> 24 Dec 2026, 19:00-21:00</span>
            <span><b>Venue</b> Auditorium</span>
            <span><b>Audience</b> Everyone · 132 members</span>
            <span><b>Status</b> Active</span>
          </div>
        </div>
        <div class="panel-foot"><button class="link">Open the event</button></div>
      </section>`;

const carolsPlanPanel = (variant) =>
  variant === 'cancelled'
    ? `      <section class="panel">
        <div class="panel-head">
          <h2>Plan</h2>
          <span class="meta">the cancelled revision</span>
        </div>
        <div class="panel-body">
          <div class="plan-line" style="margin:0">
            <span class="who">cancelled <b>9 Dec 2026, 16:40</b></span>
            <span class="who">frozen <b>Carols announcement · r5</b></span>
            <span class="who">plan revision <b>r1</b></span>
          </div>
          <p class="plan-live" style="margin:10px 0 0"><b>Cancelled by A. Mensah.</b> Reason: “Service moved to the 23rd, so the 24 Dec notifications are not needed.” Members were not told.</p>
        </div>
      </section>`
    : `      <section class="panel">
        <div class="panel-head">
          <h2>Plan</h2>
          <span class="meta">nothing in force</span>
        </div>
        <div class="panel-body">
          <p class="note" style="margin:0">${
            variant === 'none'
              ? 'No revision is in force. Revise stays disabled until a template that selects this event is ready.'
              : 'No revision is in force. Revise materialises the first revision and freezes the ready template.'
          }</p>
        </div>
      </section>`;

const carolsHistory = (variant) =>
  variant === 'cancelled'
    ? `      <div class="history-line">
        <div><span class="hl-title">History</span><span class="hl-note">1 cancelled revision · nothing deleted</span></div>
        <button class="expander" aria-expanded="true" aria-label="Hide the revisions">
          <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="m2.6 7.7 3.4-3.5 3.4 3.5" /></svg>
        </button>
      </div>
      <div class="rev-list" style="margin-top:8px;padding:9px 13px;border:1px solid var(--line);border-radius:8px;background:var(--surface)">
        <div class="rev" style="align-items:flex-start">
          <div>
            <b>r1 · Carols announcement · r5</b>
            <div class="who" style="margin-top:2px;white-space:normal">in force 2 Dec 2026, 10:15 · cancelled 9 Dec 2026, 16:40</div>
            <div class="who" style="margin-top:2px;white-space:normal">A. Mensah · reason: Service moved to the 23rd, so the 24 Dec notifications are not needed.</div>
          </div>
          <span class="badge">cancelled</span>
        </div>
      </div>`
    : `      <div class="history-line">
        <div><span class="hl-title">History</span><span class="hl-note">no revisions yet · nothing deleted</span></div>
        <button class="expander" aria-expanded="false" aria-label="Show the revisions">
          <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="m2.6 4.3 3.4 3.5 3.4-3.5" /></svg>
        </button>
      </div>`;

const planNotRevised = ({ home = 'events', variant = 'ready' } = {}) => {
  const t = carolsTemplates[variant] ?? carolsTemplates.ready;
  const caption =
    variant === 'none'
      ? `<b>Matches «Carols announcement» - not ready yet</b> <span class="who">· its r5 is a draft, so it is listed here and not offered at revise</span>`
      : variant === 'several'
        ? `<b>Matches «Carols announcement» and «Carols invitation»</b> <span class="who">· both are ready, so Revise opens a confirmation that picks one</span>`
        : `<b>Matches «Carols announcement»</b> <span class="who">· r5 is ready, so Revise freezes it without a picker</span>`;
  const meta =
    variant === 'none'
      ? '3 select this event · none ready'
      : variant === 'several'
        ? '3 select this event · 2 ready'
        : '3 select this event · 1 ready';
  const note =
    variant === 'none'
      ? 'No matching template is ready, so <b>Revise</b> stays disabled: Carols announcement · r5 is a draft until it publishes. The page\'s caption is one of exactly three: <b>No template matches this event</b>, <b>Matches «X» - not ready yet</b> or <b>Matches «X» - archived</b> (FR-79, FR-80, FR-87).'
      : variant === 'several'
        ? 'Two matches are <b>ready</b>, so <b>Revise</b> opens a confirmation that picks one - without a pick, two ready matches answer <code>422 template_ambiguous</code>. The page\'s caption is one of exactly three: <b>No template matches this event</b>, <b>Matches «X» - not ready yet</b> or <b>Matches «X» - archived</b> (FR-79, FR-80, FR-87).'
        : variant === 'cancelled'
          ? 'The plan was cancelled, so nothing is in force and <b>Revise</b> is legal again: it materialises the next revision and freezes Carols announcement · r5. Members were not told when the plan was cancelled (FR-85, AC-104).'
          : 'One match is <b>ready</b>, so <b>Revise</b> freezes it with no picker. The page\'s caption is one of exactly three: <b>No template matches this event</b>, <b>Matches «X» - not ready yet</b> or <b>Matches «X» - archived</b> (FR-79, FR-80, FR-87).';
  const controls =
    variant === 'none'
      ? `<div class="head-controls" style="flex-direction:column;align-items:flex-end;gap:3px"><button class="btn primary" disabled aria-disabled="true">Revise</button><span class="who" style="font-size:11.5px;color:var(--muted)">no ready template</span></div>`
      : '<button class="btn primary">Revise</button>';
  const chip =
    variant === 'cancelled'
      ? '<span class="badge">Cancelled 9 Dec 2026</span>'
      : '<span class="badge">Not revised</span>';
  const reason =
    variant === 'cancelled'
      ? `      <p class="plan-live" style="margin:-6px 0 14px"><b>Cancelled by A. Mensah, 9 Dec 2026, 16:40.</b> Reason: “Service moved to the 23rd, so the 24 Dec notifications are not needed.” Members were not told.</p>`
      : '';
  return `${planHead({
    controls,
    meta: 'Carols by Candlelight · Thu 24 Dec 2026, 19:00–21:00 · Auditorium · nothing in force',
    event: 'Carols by Candlelight',
    home,
  })}
      <div class="plan-line">
        ${chip}
        <span class="badge ok">Published</span>
        <span class="who">published 2 Dec 2026, 09:40 · locked from edit</span>
        <span class="who">0 instances · 0 deliveries · no revision in force</span>
      </div>
${reason}
      <div class="plan-grid">
        <div class="col">
${panel(
  'Matching templates',
  meta,
  `          <div class="caption-line" style="margin:0 0 6px">${caption}</div>
          <div class="detail-line" style="margin-bottom:8px"><span>Per-channel counts · this event’s own audience 132</span><b>Email 80</b><span>·</span><b>WhatsApp 46</b><span>·</span><b>SMS 104</b><span>·</span><b>Inbox 104</b></div>
          <div class="match-list">
${carolsTemplateRow('Carols announcement', 'r5', t.announcement)}
${carolsTemplateRow('Carols invitation', 'r2', t.invitation)}
${carolsTemplateRow('Carols evening', 'r4', t.evening)}
          </div>
          <p class="note" style="margin-top:8px">${note}</p>`,
  '104 of the event’s 132 resolve at least one channel. The Inbox count equals SMS because the inbox is written for every recipient who receives SMS and inherits the slot’s SMS body; recipients are the event’s own audience, because a template carries no member audience (FR-70, FR-84, FR-86).',
)}
      <p class="note">This page authors nothing: the Applies to, the slots, the content and the flier live on the template; what materialises here is the frozen set. One <b>Revise</b> is the page’s only verb, and it opens a confirmation rather than a dialog of its own.</p>
        </div>
        <aside class="rail" aria-label="The plan at a glance">
${carolsEventPanel()}
${carolsPlanPanel(variant)}
${variant === 'cancelled' ? '      <p class="rail-prompt"><b>1 cancelled date</b> · no notice sent · <span class="date-note">24 Dec 2026</span></p>' : ''}
${carolsHistory(variant)}
        </aside>
      </div>`;
};

/* The plan page no longer shows per-channel assignments or bodies: the template carries them, and
   the plan holds one frozen pair. There is no Change template verb - a wrong pick is Cancel then
   Revise (FR-85) - so nothing here authors content. */

/*
 * 44's confirmation - the Revise act, in one small dialog (AC-92, FR-79, AC-82).
 *
 * Revise is the materialisation act (N-1, FR-17). This event was published on 2 Dec 2026 when no
 * ready template matched it, so publishing opened no plan; Revise now makes the first revision in
 * force. The confirmation restates
 * the template, the frozen pair and the counts, and carries a ready-match picker because two ready
 * templates select this event. Materialisation copies the ready revision's slots and freezes the
 * pair; a second call is idempotent per revision (AC-12).
 */
const reviseOverlay = `      <div class="overlay page" style="padding-top:412px">
        <div class="dialog" style="width: 620px">
          <div class="dialog-head"><h2>Revise · Carols by Candlelight</h2><button class="dialog-close" aria-label="Close">×</button></div>
          <div class="dialog-body">
            <p class="dialog-context">A revision copies the ready revision's slots against this event's occurrences and freezes the pair. Recipients are <b>this event's own audience</b> at each instance's date - the template contributes no audience. The event was published on 2 Dec 2026, when no ready template matched it, so publishing opened no plan; Revise makes the first revision in force, and its announce sends at the revise instant.</p>
            <div class="field"><label>Template · 2 ready matches</label>
              <div class="dd"><button class="dd-trigger" aria-haspopup="listbox" aria-expanded="false" style="width:100%;justify-content:space-between">Carols announcement · r5 · ready ${chev}</button></div>
              <p class="note" style="margin-top:4px">Carols invitation · r2 is the other ready match. Two matches without a pick answer <code>422 template_ambiguous</code>; a name that does not select this event answers <code>422 no_matching_template</code>; one that selects it with no ready revision answers <code>422 template_not_ready</code> (FR-79).</p>
            </div>
            <div class="acc-grid" style="margin-top:4px">
              <span><b>Freezes</b> Carols announcement · r5</span>
              <span><b>Pair</b> <span class="mono">(template_id, template_revision)</span></span>
              <span><b>Recipients</b> this event's own audience · 104 of 132</span>
              <span><b>Slots</b> 5 of 20, copied from the ready revision</span>
              <span><b>Instances</b> 5 · 230 deliveries each</span>
              <span><b>Applies to</b> Carols by Candlelight (event)</span>
            </div>
          </div>
          <div class="dialog-foot">
            <button class="btn">Cancel</button>
            <button class="btn primary">Revise · 5 instances in force</button>
          </div>
        </div>
      </div>`;

/*
 * 29 and 39e - the preview, one slot on one channel at a time (FR-78, AC-85, amended 2026-12-12).
 *
 * The read still carries **one block per slot per content channel**, but the presentation draws a
 * single pair, fully as the message sends: the wizard's step fixes the slot, the page dialog adds the
 * slot chooser, and the tabs name the channel. The twelve-block grid this replaces could not show an
 * email as it sends, because a quarter of one row has no room for a subject, a shell, a poster and a
 * signature - and the whole-template view is exactly what the amendment removes.
 *
 * One sample fixture serves both states: the first matching event (Sunday Service), slot 3 (Reminder,
 * 1 day before each occurrence), resolving Sat 5 Dec 2026, 09:00 with four live instants, and the
 * sample event's plan in force at revision 4. This event **has a design**, so the poster resolves and
 * is drawn inline; the labelled Sample flier placeholder is the other branch (FR-78) and is not this
 * state. Every atom is substituted, the recipient is the labelled Sample recipient, and the read
 * writes nothing and calls no provider.
 *
 * One block function serves both states: the wizard's step and the page's dialog must never draw two
 * renderings of one message.
 */
const previewSample = {
  facts: 'Sunday Service · Sun 6 Dec 2026 · 09:00–11:00 · Auditorium',
  slotWords: '1 day before each occurrence',
  resolved: 'Sat 5 Dec 2026, 09:00',
  subject: 'Reminder: Sunday Service on 6 Dec 2026',
  emailRecipients: 97,
};

/* The plan's poster, drawn as an image at the body's flier position. A data URI keeps the mock
   self-contained and free of any real photograph, member data or provider URL. */
const previewPoster = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" role="img">
          <rect width="400" height="500" fill="#123a5c" />
          <rect x="30" y="30" width="340" height="440" fill="none" stroke="#6ba7dd" stroke-width="1.5" />
          <text x="48" y="88" font-family="Segoe UI, Arial, sans-serif" font-size="14" letter-spacing="4" fill="#9dc9f5">GRACE CHAPEL</text>
          <text x="48" y="176" font-family="Segoe UI, Arial, sans-serif" font-size="42" font-weight="600" fill="#ffffff">Sunday</text>
          <text x="48" y="224" font-family="Segoe UI, Arial, sans-serif" font-size="42" font-weight="600" fill="#ffffff">Service</text>
          <rect x="48" y="252" width="72" height="3" fill="#5aa6ea" />
          <text x="48" y="316" font-family="Segoe UI, Arial, sans-serif" font-size="28" font-weight="600" fill="#ffffff">6 Dec 2026</text>
          <text x="48" y="352" font-family="Segoe UI, Arial, sans-serif" font-size="19" fill="#cfe4f7">09:00–11:00 · Auditorium</text>
          <text x="48" y="424" font-family="Segoe UI, Arial, sans-serif" font-size="14" fill="#9dc9f5">Everyone is welcome</text>
        </svg>`,
)}`;

/* The one rendered block: the email as it sends. The subject is the block's own field (it is not part
   of the html), the shell draws the body's own title, the poster, the signature and the footer, and
   the labelled Sample recipient stands in for the member. */
const previewEmailBlock = () => `                <div class="pv">
                  <div class="pv-head">
                    <span class="pos">Email</span>
                    <span class="badge">${previewSample.emailRecipients} recipients</span>
                    <span class="when">slot 3 · revision 8 · the poster resolves from the sample event’s plan</span>
                  </div>
                  <div class="pv-solo">
                    <div class="sample-head"><span class="lbl">Sample</span><span>${previewSample.facts}</span><span class="who">writes nothing</span></div>
                    <p class="mail-subject"><span class="lbl">Subject</span><span>${previewSample.subject}</span></p>
                    <div class="mail-body mail-measure">
                      <h3>Sunday Service</h3>
                      <p>Sun 6 Dec 2026 · 09:00–11:00 · Auditorium</p>
                      <img class="poster" src="${previewPoster}" alt="The plan's poster: Sunday Service, 6 Dec 2026, 09:00–11:00, Auditorium" />
                      <p>You are reminded of Sunday Service on Sun 6 Dec 2026 at 09:00, Auditorium.</p>
                      <p class="sig">Grace Chapel · manage alerts in USSD</p>
                      <p class="foot">Sent to Sample recipient · reply-to the office · the shell and signature are injected</p>
                    </div>
                  </div>
                </div>`;

/* The preview's own rules: one block, so the card takes the email's own measure and the four-up grid
   that drew twelve does not apply. Nothing here restyles a shared class. */
const previewU1bCss = `
      .pv-choice { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .pv-choice .lbl { color: var(--muted); font-size: 11px; font-weight: 600; }
      .pv-choice .when { color: var(--muted); font-size: 11.5px; }
      .pv-solo { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; }
      .pv-solo .sample-head { border-radius: 6px; }
      .mail-measure { width: 100%; }
      .mail-subject { display: flex; align-items: baseline; gap: 8px; margin: 0; }
      .mail-subject .lbl { color: var(--muted); font-size: 10.5px; font-weight: 600; }
      /* The body's own title is an H3 - the one heading level the closed node set has (FR-88). */
      .mail-body h3 { margin: 0 0 2px; font-size: 15px; font-weight: 600; }
      /* The poster, drawn where the body's flier variable sits: an image, never a token. */
      .mail-body .poster { display: block; width: 150px; max-width: 100%; height: auto; margin: 2px 0 10px; border: 1px solid var(--hair); border-radius: 4px; }
      .mail-body .foot { margin: 8px 0 0; padding-top: 7px; border-top: 1px solid var(--hair); color: var(--muted); font-size: 11px; }
      /* 29 re-cut (owner): the top controls crowd the form, so filtering and info
         move to a right rail - sample picker, slot chooser, channel toggles and
         the recipient counts - leaving the rendered block the full main column. */
      .pv-layout { display: flex; gap: 14px; align-items: flex-start; }
      .pv-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
      .pv-rail { width: 230px; flex: none; display: flex; flex-direction: column; gap: 12px; border-left: 1px solid var(--hair); padding-left: 14px; }
      .pv-rail-sec { display: flex; flex-direction: column; gap: 6px; }
      .pv-rail-sec .lbl { color: var(--muted); font-size: 11px; font-weight: 600; }
      .pv-rail-sec .when { color: var(--muted); font-size: 11.5px; }
      .pv-rail-sec .dd-trigger { width: 100%; justify-content: space-between; }
      .pv-rail-tabs { flex-direction: column; align-items: stretch; }
      .pv-rail-tabs .chip { text-align: left; }
      .pv-rail-summary { display: flex; flex-direction: column; gap: 4px; }
`;

/*
 * 29 - the preview dialog over the template editor (its own route retires). The sample event is the
 * dialog's, the slot is the chooser's and the channel is the tabs'; one block is drawn, fully. The
 * counts line and the SMS segment range are the read's; the resolved instant and the live-instant
 * count are the slot entry's (FR-78).
 */
const previewOverlay = `      <div class="overlay page">
        <div class="dialog" style="width: 900px">
          <div class="dialog-head">
            <h2>Preview · Sunday announcement r8</h2>
            <div class="head-controls">
              <button class="dialog-close" aria-label="Close">×</button>
            </div>
          </div>
          <div class="dialog-body" style="gap:8px">
            <div class="pv-layout">
              <div class="pv-main">
                <p class="dialog-context">One slot on one channel at a time, rendered as the message sends. Pick the slot, then read each channel as its members will receive it.</p>
${previewEmailBlock()}
              </div>
              <aside class="pv-rail" aria-label="Preview filters and recipient counts">
                <div class="pv-rail-sec">
                  <span class="lbl">Sample event</span>
                  <button class="dd-trigger" aria-haspopup="listbox" aria-expanded="false" style="height:30px;font-size:12.5px">Sunday Service ${chev}</button>
                </div>
                <div class="pv-rail-sec">
                  <span class="lbl">Slot</span>
                  <button class="dd-trigger" aria-haspopup="listbox" aria-expanded="false" style="height:30px;font-size:12.5px">Reminder · slot 3 ${chev}</button>
                  <span class="when">${previewSample.slotWords} · resolves ${previewSample.resolved} · 4 live instants</span>
                </div>
                <div class="pv-rail-sec">
                  <span class="lbl">Channel</span>
                  <div class="ch-tabs pv-rail-tabs">
                    <button class="chip active">Email</button>
                    <button class="chip">SMS</button>
                    <button class="chip">WhatsApp</button>
                    <button class="chip">Inbox</button>
                  </div>
                </div>
                <div class="pv-rail-sec">
                  <span class="lbl">Recipients</span>
                  <div class="pv-summary pv-rail-summary">
                    <span><b>128</b> recipients</span>
                    <span>Email <b>97</b></span>
                    <span>WhatsApp <b>54</b></span>
                    <span>SMS <b>0</b></span>
                    <span>Inbox <b>128</b></span>
                    <span>SMS <b>1–2</b> segments</span>
                  </div>
                </div>
              </aside>
            </div>
          </div>
          <div class="dialog-foot">
            <p class="note" style="margin-right:auto">The read carries every block; this surface draws the pair you chose. The sample is the event’s real values with the labelled Sample recipient, the segment range is measured over the audience’s shortest and longest names, and nothing is written or sent.</p>
            <button class="btn">Close</button>
          </div>
        </div>
      </div>`;

/*
 * 39e - the slot wizard landed on its **Preview** step (FR-76's Message → Content → Preview). The step
 * is save-gated and reads the stored head this wizard wrote, so the drawn state is clean and the
 * saved-revision caveat is not shown. The step fixes the slot, so it carries no chooser; the one
 * channel is the tabs'. Full preview is the door to the page dialog and is not a second primary -
 * Save and preview belongs to the Content foot.
 */
const wizardPreviewDialog = () => `      <div class="overlay page">
        <div class="dialog" style="width: 900px">
          <div class="dialog-head"><h2>Reminder · slot 3</h2><button class="dialog-close" aria-label="Close">×</button></div>
          <div class="wizard-body">
            <nav class="v-stepper" aria-label="Form steps">
              <div class="v-step done"><div class="bubble">${tick}</div><div class="v-label"><b>Message</b><span>inherits the first Reminder</span></div></div>
              <div class="v-connector" aria-hidden="true"></div>
              <div class="v-step done"><div class="bubble">${tick}</div><div class="v-label"><b>Content</b><span>four channels · Email</span></div></div>
              <div class="v-connector" aria-hidden="true"></div>
              <div class="v-step current" aria-current="step"><div class="bubble">3</div><div class="v-label"><b>Preview</b><span>current, as it sends</span></div></div>
            </nav>
            <div class="wizard-pane">
              <p class="dialog-context">${previewSample.slotWords} · resolves to ${previewSample.resolved} for Sunday Service · opened from the Email line</p>
              <div class="ch-tabs">
                <button class="chip active">Email</button>
                <button class="chip">SMS</button>
                <button class="chip">WhatsApp</button>
                <button class="chip">Inbox</button>
              </div>
${previewEmailBlock()}
            </div>
          </div>
          <div class="dialog-foot"><button class="btn">Cancel</button><span class="spacer"></span><button class="btn">Previous</button><button class="btn">Full preview</button></div>
        </div>
      </div>`;

/* --------------------------------------------------------------------------------------------
 * The three trigger kinds, as one block inside Schedule & content (occurrence-media spec Q9, Q14).
 *
 * A template revision may define content for `occurrence_opened`, `activity_start` and
 * `media_posted` **alongside** its 1-20 time-offset slots, so the block sits under the slot matrix
 * behind the slot-less `change` body's own divider (`change-sep`): it is never a slot, carries no
 * offset and no anchor, and the kind's condition is the whole of its "schedule". The channel lines
 * are the slot rows' - one labelled line per channel, the whole line opening that channel's editor.
 * ------------------------------------------------------------------------------------------ */
const triggerRows = [
  {
    name: 'Occurrence opened',
    code: 'occurrence_opened',
    when: 'an officer <b>marks opened</b>',
    resolves: 'on the commit · or at the officer’s set instant, from the tick',
    cells: {
      email: 'Sunday Service is open · join us at {{startTime}} in {{venue}}.',
      sms: '{{eventName}} has started. Join us at {{venue}}.',
      whatsapp: 'service_opened_v1 · {{eventName}}, {{eventDate}}, {{venue}}',
    },
  },
  {
    name: 'Sub-activity start',
    code: 'activity_start',
    when: 'a sub-activity’s <b>start time</b> is reached',
    resolves: 'from the tick, within 15 minutes of the start · never for a past start',
    cells: {
      email: '{{subActivityName}} begins now, in {{venue}}.',
      sms: '{{subActivityName}} starts now at {{venue}}.',
      whatsapp: 'study_start_v1 · {{subActivityName}}, {{eventName}}, {{startTime}}',
    },
  },
  {
    name: 'Media live',
    code: 'media_posted',
    when: 'an item is <b>posted</b>',
    resolves: 'on the commit · held to the first opening outside quiet hours',
    cells: {
      email: '{{mediaTitle}} is ready · {{mediaUrl}}',
      sms: '{{mediaTitle}}: {{mediaUrl}}',
      whatsapp: 'media_post_v1 · {{mediaTitle}}, {{subActivityName}}',
    },
  },
];

/* A function, not a constant: the channel lines it composes are declared after this block, and the
   evaluation must wait for them. */
const triggerBlock = () => `              <div class="change-sep">Trigger content · 3 kinds, no schedule</div>
              <div class="slot-grid triggers" aria-label="Trigger content, one row per trigger kind, with the condition it fires on and every channel it carries">
                <div class="slot-head"><span>Kind</span><span>Fires when</span><span>Content</span></div>
${triggerRows
  .map(
    (row, index) => `                <div class="slot-row">
                  <div class="slot-main">
                    <div class="slot-kind"><span class="row-marker" aria-hidden="true">${index + 1}</span><span>${row.name}</span></div>
                    <div class="slot-when">
                      <div class="off">${row.when}</div>
                      <div class="res">${row.resolves}</div>
                    </div>
                    <div class="slot-content">
${channelLines(row, index, () => `the ${row.name} trigger`)}
                    </div>
                  </div>
                </div>`,
  )
  .join('\n')}
              </div>
              <p class="note" style="margin-top:10px">A trigger kind is <b>not a slot</b>: it carries no offset, no anchor and no row in the schedule, and its condition is the whole of when it fires. The three kinds are closed - <span class="mono">occurrence_opened</span>, <span class="mono">activity_start</span> and <span class="mono">media_posted</span> - and a revision defines their content beside its slots, never instead of them: a template still needs at least one scheduled slot (FR-70). <b>WhatsApp</b> carries the title and the sub-activity name only, so <span class="mono">{{mediaUrl}}</span> is refused there and allowed in email, SMS, inbox and the USSD body (Q14). <b>Sub-activity start</b> fires from the tick within 15 minutes of the start, and nothing fires for a start already past.</p>`;

/* The trigger block's own rules: the kind column carries a name where a slot carries its kind, so it
   needs the words' width; nothing else is restyled. */
const triggerCss = `
      .slot-grid.triggers .slot-head, .slot-grid.triggers .slot-main { grid-template-columns: 150px 236px minmax(0, 1fr); }
      .slot-grid.triggers { margin-top: 2px; }
      /* A long reference list pages at 20 names, like every grid in the set. */
      /* Status pills: shrink-to-fit, centred, semibold, a hairline in the status colour (owner, 2026-12-24). */
      .grid-table .badge { width: 8.5rem; max-width: 100%; } /* one width inside a grid */
      .badge { display: inline-flex; width: fit-content; max-width: 8.5rem; min-height: 18px; padding: 0 8px; align-items: center; justify-content: center; text-align: center; vertical-align: middle; border: 1px solid currentColor; font-weight: 600; }
      .pager { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 10px; padding-top: 8px; border-top: 1px solid var(--hair); }
      .pager-line { font-size: 11.5px; color: var(--muted); }
      .pager-verbs { display: flex; gap: 6px; }
      .kind-picker { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .kind-picker .chip { border: 1px solid var(--line); background: var(--surface); }
      .kind-picker .chip.active { background: var(--field); border-color: var(--control-line); font-weight: 600; }
      .kind-note { color: var(--muted); font-size: 11.5px; }
      /* A refused WhatsApp parameter: the atom is legal elsewhere, so it is struck rather than hidden. */
      .param-row.refused .mono { color: #a4262c; text-decoration: line-through; }
`;

/* --------------------------------------------------------------------------------------------
 * 82 - the media_posted trigger's WhatsApp content, and the atom it refuses.
 *
 * WhatsApp is a structured form over an approved template, and v1 has no URL-button template, so
 * `{{mediaUrl}}` cannot be a parameter: it is drawn in the refused state the save answers. The three
 * accepted atoms and the form are the slot dialog's own.
 * ------------------------------------------------------------------------------------------ */
const triggerWhatsAppDialog = () => `      <div class="overlay page">
        <div class="dialog" style="width: 900px">
          <div class="dialog-head"><h2>Media live · WhatsApp</h2><button class="dialog-close" aria-label="Close">×</button></div>
          <div class="wizard-body">
            <nav class="v-stepper" aria-label="Form steps">
              <div class="v-step done"><div class="bubble">${tick}</div><div class="v-label"><b>Kind</b><span>media_posted · no slot</span></div></div>
              <div class="v-connector" aria-hidden="true"></div>
              <div class="v-step current" aria-current="step"><div class="bubble">2</div><div class="v-label"><b>Content</b><span>four channels · WhatsApp</span></div></div>
              <div class="v-connector" aria-hidden="true"></div>
              <div class="v-step"><div class="bubble">3</div><div class="v-label"><b>Preview</b><span>the sample render</span></div></div>
            </nav>
            <div class="wizard-pane">
              <p class="dialog-context">Fires when an item is posted · on the commit, held to the first opening outside quiet hours · opened from the WhatsApp line</p>
              <div class="ch-tabs">
                <button class="chip">Email</button>
                <button class="chip">SMS</button>
                <button class="chip active">WhatsApp</button>
                <button class="chip">Inbox</button>
              </div>
              <div class="warning" role="alert">
                <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6" /><path d="m5.9 5.9 4.2 4.2M10.1 5.9 5.9 10.1" /></svg>
                <span><b>{{mediaUrl}} is not allowed on WhatsApp.</b> WhatsApp carries the title and the sub-activity name only — v1 has no URL-button template, so the link parameter is refused with <span class="mono">422 unsupported_variable</span>. Remove it, or put the link in the email, SMS or inbox body.</span>
              </div>
              <div class="field"><label>Approved template name</label><div class="input">media_post_v1 ${chev}</div></div>
              <p class="note">Chosen from <span class="mono">notification_defaults.whatsapp_templates</span>, which stays the allowlist; a name outside it is refused (FR-62).</p>
              <div class="sub-head"><h3>Ordered parameters</h3><span class="chan-count">2 parameters · every parameter must resolve</span></div>
              <div>
                <div class="param-row"><span class="idx">1</span><span>{{1}}</span><span class="mono">{{mediaTitle}}</span><span class="spacer"></span><button class="btn small">Remove</button></div>
                <div class="param-row"><span class="idx">2</span><span>{{2}}</span><span class="mono">{{subActivityName}}</span><span class="spacer"></span><button class="btn small">Remove</button></div>
                <div class="param-row refused"><span class="idx">3</span><span>{{3}}</span><span class="mono">{{mediaUrl}}</span><span class="chan-count">refused — WhatsApp has no URL parameter</span><span class="spacer"></span><button class="btn small">Remove</button></div>
              </div>
              <div class="palette" style="margin-top:8px"><button class="btn small">Add a parameter</button></div>
              <p class="note">A parameter that resolves empty refuses the revision, and there is no free text and no HTML: the channel’s formatting lives in the approved template. The inbox and the text channels carry the link; WhatsApp does not, in this round or in v1.</p>
            </div>
          </div>
          <div class="dialog-foot"><button class="btn">Cancel</button><span class="spacer"></span><button class="btn">Previous</button><button class="btn primary" disabled aria-disabled="true">Save</button></div>
        </div>
      </div>`;

/* --------------------------------------------------------------------------------------------
 * 83 - the preview, one block per trigger kind (spec Q14, Q22): each kind's four channels rendered
 * with the sample occurrence, sub-activity and media values, and the line that no file is attached
 * on any channel. The blocks are the slot preview's (`pv`, `pv-grid`, `pv-cell`).
 * ------------------------------------------------------------------------------------------ */
const triggerSample = {
  facts: 'Sunday Service · Sun 6 Dec 2026 · 09:00–11:00 · Auditorium',
  sub: 'Bible study',
  media: 'Order of service',
  shortUrl: 'bit.ly/9c1e4a7b2d',
  recipients: 128,
  email: 97,
  whatsapp: 54,
  sms: 128,
  inbox: 128,
};

const triggerPreviewRow = ({ name, code, when, subject, email, sms, whatsapp, whatsappNote = '' }) => `              <div class="pv">
                <div class="pv-head">
                  <span class="pos">${name}</span>
                  <span class="badge">${code}</span>
                  <span class="when">${when}</span>
                </div>
                <div class="pv-grid">
                  <div class="pv-cell"><div class="lbl">Email · subject</div><div class="pv-text">${subject}</div><div class="lbl" style="margin-top:6px">Email · body</div><div class="pv-text">${email}</div></div>
                  <div class="pv-cell"><div class="lbl">SMS · plain text, 1 segment</div><div class="pv-text">${sms}</div></div>
                  <div class="pv-cell"><div class="lbl">WhatsApp · approved template</div><div class="pv-text">${whatsapp}</div>${whatsappNote ? `<div class="pv-text" style="margin-top:6px;color:var(--muted)">${whatsappNote}</div>` : ''}</div>
                  <div class="pv-cell"><div class="lbl">Inbox · from SMS, 1 screen</div><div class="pv-text">${sms}</div></div>
                </div>
              </div>`;

const triggerPreviewOverlay = () => `      <div class="overlay page">
        <div class="dialog" style="width: 980px">
          <div class="dialog-head"><h2>Preview · Sunday announcement r8</h2><button class="dialog-close" aria-label="Close">×</button></div>
          <div class="dialog-body" style="gap:8px">
            <p class="dialog-context">One trigger kind at a time, on the four channels the revision carries, on one labelled sample. It writes nothing, calls no provider and carries no member's data.</p>
            <div class="pv-summary">
              <span><b>${triggerSample.facts}</b></span>
              <span><b>${triggerSample.recipients}</b> recipients · email <b>${triggerSample.email}</b> · WhatsApp <b>${triggerSample.whatsapp}</b> · SMS <b>${triggerSample.sms}</b> · inbox <b>${triggerSample.inbox}</b></span>
            </div>
            <div class="kind-picker" role="tablist" aria-label="Trigger kind">
              <button class="chip active" role="tab" aria-selected="true">Occurrence opened</button>
              <button class="chip" role="tab" aria-selected="false">Sub-activity start</button>
              <button class="chip" role="tab" aria-selected="false">Media live</button>
              <span class="kind-note">1 of 3 · choose a kind to read its render</span>
            </div>
${triggerPreviewRow({
  name: 'Occurrence opened',
  code: 'occurrence_opened',
  when: 'marked opened at 09:02 · quiet hours do not hold it',
  subject: 'Sunday Service is open',
  email: 'Sunday Service is open — join us at 09:00 in the Auditorium.',
  sms: 'Sunday Service has started. Join us at the Auditorium.',
  whatsapp: 'service_opened_v1 · Sunday Service · 6 Dec 2026 · Auditorium',
})}
            <p class="note" style="margin:2px 0 0"><b>No file is attached on any channel.</b> A PDF or a link is reached through its shortened first-party link in the email, SMS, inbox and USSD body; WhatsApp carries the title alone, because v1 has no URL-button template. The trigger content is frozen with the revision, so this render is what a plan in force would send.</p>
          </div>
          <div class="dialog-foot"><p class="note" style="margin-right:auto">Sample values only · the occurrence, the sub-activity and the item are the sample's, not a member's.</p><button class="btn">Close</button></div>
        </div>
      </div>`;

const suppressionOverlay = `      <div class="overlay page">
        <div class="dialog" style="width: 660px">
          <div class="dialog-head"><h2>Add a send control</h2><button class="dialog-close" aria-label="Close">×</button></div>
          <div class="dialog-body">
            <p class="dialog-context">A control applies to <b>Sunday Service</b> alone, and only to work <b>not yet sent</b>: a due, sending or sent instance never moves. It is live - read at fan-out and at delivery - so the plan’s counts can fall without a revision.</p>
            <div class="field"><label>What to control</label></div>
            <div class="axis-list">
              <button class="axis-opt"><b>Kind</b><small>A whole kind, every channel - an announcement</small></button>
              <button class="axis-opt active"><b>Slot</b><small>One slot only - the second reminder</small></button>
              <button class="axis-opt"><b>Channel</b><small>Selected channels only - Email, SMS and WhatsApp. The inbox is not a delivery channel.</small></button>
            </div>
            <div class="field" style="margin-top:12px"><label>Slot</label><div class="input">Reminder, second in kind ${chev}</div></div>
            <p class="note" style="margin-top:4px">Named by its kind and its 1-based position in that kind, never by an id, so the control means the same slot after a revision or a re-freeze. This one resolves <b>1 day before each occurrence</b> - 5 Dec 2026, 09:00 for the next.</p>
            <div class="field" style="margin-top:12px"><label>Note · optional</label><div class="input">Second reminder is redundant</div></div>
            <div class="lock-banner" style="margin:12px 0 0">
              <span>A <b>kind</b> or <b>slot</b> control stops the instance and <b>its inbox row</b>. A <b>channel</b> control skips only that channel’s deliveries - the inbox row is still written and keeps the SMS body. Any officer may add one; V2 has no per-officer permission (FR-38, FR-90, FR-91).</span>
            </div>
          </div>
          <div class="dialog-foot">
            <button class="btn">Cancel</button>
            <button class="btn primary">Add control</button>
          </div>
        </div>
      </div>`;

/* --------------------------------------------------------------------------------------------
 * 33, 34, 35, 36 - the dialogs and the drawer, over their pages.
 * ------------------------------------------------------------------------------------------ */
const unmuteOverlay = `      <div class="overlay page">
        <div class="dialog" style="width: 580px">
          <div class="dialog-head"><h2>Unmute Communion Week?</h2><button class="dialog-close" aria-label="Close">×</button></div>
          <div class="dialog-body">
            <!-- The context line is a sentence, not a list of facts: the member and their number carry
                 the weight, the scope, the date and how it was set read as the sentence they are in. -->
            <p class="dialog-context"><b>Adaeze Okonkwo</b> · <b>M-0431</b> · muted Communion Week until 12 Dec 2026, set by the member.</p>
            <div class="field"><label>Authorised via</label>
              <!-- Two radios, none preselected (v14): a lift is asked for in person or by phone - there
                   is no USSD path to one - and the officer has to say which. -->
              <div class="choice-row">
                <span class="radio"><span class="radio-mark"></span>In person</span>
                <span class="radio"><span class="radio-mark"></span>By phone</span>
              </div>
            </div>
            <div class="field" style="margin-top: 12px"><label for="ref">Reference</label><textarea class="input ta" id="ref" rows="3"></textarea></div>
            <div class="msgbar"><span>Their alerts resume after the end date. Lifting does not resend anything they missed.</span></div>
          </div>
          <div class="dialog-foot">
            <button class="btn">Cancel</button>
            <button class="btn primary" disabled>Unmute</button>
          </div>
        </div>
      </div>`;

/* --------------------------------------------------------------------------------------------
 * 43b, 43c — the create dialog, on its mute (event, narrowed) and its block branch (Grill round 3).
 *
 * One drawing, two branches: the **What** radio decides the scope controls, the extra fields, the bar
 * above and below them, and which verb the foot carries. The member control is the shared
 * `MemberPicker` closed on its selection — the Combobox value is the picker option's
 * `memberNo · name (code, age)` label — and the method pair and the reference field are the lift
 * dialog's, because a create records the same pair (FR-26, FR-28, FR-50).
 * ------------------------------------------------------------------------------------------ */
/* A field's chosen value: the `.input` field with the drawn chevron at its trailing edge, the way a
   Fluent Combobox and Dropdown place it. */
const valueField = (text) =>
  `<div class="input field-select"><span class="val">${text}</span>${chev}</div>`;
const pickerValue = valueField('M-0431 \u00b7 Adaeze Okonkwo (F, 34y)');

const muteWhat = (chosen) => `<div class="choice-row">
                <span class="radio${chosen === 'Mute an event' ? ' on' : ''}"><span class="radio-mark"></span>Mute an event</span>
                <span class="radio${chosen === 'Mute a period' ? ' on' : ''}"><span class="radio-mark"></span>Mute a period</span>
                <span class="radio${chosen === 'Block a channel' ? ' on' : ''}"><span class="radio-mark"></span>Block a channel</span>
              </div>`;

const channelRadios = `<div class="choice-row">
                <span class="radio"><span class="radio-mark"></span>Email</span>
                <span class="radio"><span class="radio-mark"></span>WhatsApp</span>
                <span class="radio on"><span class="radio-mark"></span>SMS</span>
              </div>`;

/* Which alerts the mute narrows: four Fluent checkboxes, only the reminder one checked, so the
   officer sees that this mute leaves announcements, starts and last calls reaching the member. */
const alertChecks = `<div class="choice-row">
                <span class="check-opt"><span class="cbox"></span>Announcements</span>
                <span class="check-opt"><span class="cbox on">${tick}</span>Reminders</span>
                <span class="check-opt"><span class="cbox"></span>Starts</span>
                <span class="check-opt"><span class="cbox"></span>Last call</span>
              </div>`;

const durationRadios = `<div class="choice-row">
                <span class="radio"><span class="radio-mark"></span>30 days</span>
                <span class="radio"><span class="radio-mark"></span>90 days</span>
                <span class="radio"><span class="radio-mark"></span>A year</span>
              </div>`;

const methodRadios = `<div class="choice-row">
                <span class="radio"><span class="radio-mark"></span>In person</span>
                <span class="radio"><span class="radio-mark"></span>By phone</span>
              </div>`;

/* One drawing, two drawn branches. The mute branch is narrowed **by kinds only**: it asks which
   alerts it narrows, so the officer sees that a reminders-only mute leaves everything else alone, and
   the info bar says the inbox is untouched. There is no occurrence control (v4): an occurrence and a
   duration are two answers to the same question - how long, and from which date - so drawing both put
   two time semantics in one choice, and the occurrence picker (its eligibility rules and the engine
   work behind it) cost far more than its case carried. The block branch asks why, in the member's own
   words, and warns what a channel block stops. Both keep the method pair and the reference the lift
   dialog records, because a create is audited the same way (FR-26, FR-28, FR-50).
 *
 * The branch's own settings sit in one bordered card - banner, panel, then the fields that record how
 * the preference was taken. On the block, Channel and Duration share a row because they are one
 * decision; on the mute the Duration takes the full row under the panel. `fixedMember` is the member
 * page's variant, where the member is already decided and the picker draws no search affordance. */
const createPreferenceOverlay = ({ branch, fixedMember = false }) => {
  const block = branch === 'block';
  const memberField = fixedMember
    ? `<div class="input field-select"><span class="val">M-0431 · Adaeze Okonkwo (F, 34y)</span></div>`
    : pickerValue;
  return `      <div class="overlay page">
        <div class="dialog" style="width: 580px">
          <div class="dialog-head"><h2>New mute or block</h2><button class="dialog-close" aria-label="Close">x</button></div>
          <div class="dialog-body">
            <div class="msgbar${block ? ' warn' : ''}"><span>${
              block
                ? 'This stops SMS everywhere, including reminders for events they registered for. Inbox messages still arrive.'
                : 'Inbox messages still arrive; only deliveries stop.'
            }</span></div>
            <div class="field"><label>Member</label>
              ${memberField}
            </div>
            <div class="set-card">
              <div class="field"><label>What</label>
                ${muteWhat(block ? 'Block a channel' : 'Mute an event')}
              </div>
${
  block
    ? `              <div class="dialog-cols">
                <div class="field"><label>Channel</label>
                  ${channelRadios}
                </div>
                <div class="field"><label>Duration</label>
                  ${durationRadios}
                </div>
              </div>
`
    : `              <div class="field"><label>Event</label>
                ${valueField('Silent Service')}
              </div>
              <div class="field"><label>Which alerts</label>
                ${alertChecks}
              </div>
`
}${
  block
    ? `              <div class="field"><label for="reason">Reason — optional</label>
                <textarea class="input ta" id="reason" rows="3"></textarea>
                <div class="field-note"><span class="note">The member's own words are named in the notice.</span><span class="counter">0/200</span></div>
              </div>
`
    : ''
}            </div>
${
  block
    ? ''
    : `            <div class="field"><label>Duration</label>
              ${durationRadios}
            </div>
`
}            <div class="field"><label>Authorised via</label>
              ${methodRadios}
            </div>
            <div class="field"><label for="ref">Reference</label>
              <textarea class="input ta" id="ref" rows="3"></textarea>
            </div>
          </div>
          <div class="dialog-foot">
            <button class="btn">Cancel</button>
            <button class="btn primary" disabled>${block ? 'Set block' : 'Set mute'}</button>
          </div>
        </div>
      </div>`;
};

/* --------------------------------------------------------------------------------------------
 * 34 / 34b - the member drawer (FR-51, AC-55; Grill Q5/Q6/Q8/Q17, owner 2026-12-11).
 *
 * One frame, two tab states cut as two images so each tab's own list is the claim. The head slot
 * carries the identity of the row that opened it and nothing else. The preferences are a single
 * summary line - the live counts and the earliest end - linking to her **Mutes & blocks detail**,
 * because that page is the canonical list and the only place a lift happens: the signed v11
 * drawing's Cadence line and its in-place Lift mute are gone, and the amended FR-51 rules them out.
 *
 * The Inbox is pending-first with the rendered body (an event notification is a broadcast, not
 * private), paged at 50 with **Load more** and the read's `pendingCount`; opening the drawer sets
 * no `read_at`. The Deliveries tab groups by event, newest group first, each group carrying its
 * own retry count and channels and no per-row selection; it keeps her full history, so the grid's
 * occurrence-cancelled exclusion is the grid's alone.
 *
 * The fixture is the family 43/43d already draw: Adaeze Okonkwo (Female, 34y), M-0431, carrying
 * two mutes (Communion Week to 12 Dec 2026, Sunday Service to 19 Dec 2026) and a WhatsApp block
 * to 18 Jan 2027 - so every WhatsApp row is skipped `channel blocked` while the message stays in
 * her inbox. Her Carols reminder's failed SMS is the same row the grid behind shows.
 * ------------------------------------------------------------------------------------------ */
const drawerCss = `
      /* The drawer's two tabs reuse 28's drawn tab strip, scoped so 28's own CSS is untouched. */
      .drawer .plan-tabs { display: flex; gap: 2px; margin: 0; border-bottom: 1px solid var(--line); }
      .drawer .plan-tabs button { border: 0; background: none; padding: 8px 12px; font: inherit; font-size: 13px; color: var(--muted); cursor: pointer; border-bottom: 2px solid transparent; }
      .drawer .plan-tabs button[aria-selected='true'] { color: var(--ink); border-bottom-color: var(--brand); font-weight: 600; }
      .dh-title { display: flex; align-items: center; gap: 8px; }
      .drawer-close { margin-left: auto; padding: 2px; border: 0; background: none; color: var(--muted); cursor: pointer; }
      .pref-line { margin: 0; font-size: 12.5px; }
      .list-meta { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin: 0; font-size: 11.5px; color: var(--muted); }
      /* One event group: a header naming the event with its own retry, over that group's rows. */
      .ev-group { border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
      .ev-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 12px; background: var(--canvas); border-bottom: 1px solid var(--line); }
      .ev-head b { font-size: 13px; }
      .ev-head .ev-meta { display: block; margin-top: 1px; font-size: 11px; color: var(--muted); }
      .ev-group .grid-table { margin: 0; }
      .ev-group .grid-table th { font-size: 10.5px; }
      .ev-group .grid-table td { font-size: 12px; }
      /* The status cell is wider than the grid's, so its badge starts at the cell's edge. */
      .ev-group .cell-stack { align-items: flex-start; }
      .load-more { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
`;

const drawerHead = `          <div class="drawer-head">
            <div class="dh-title">
              <h2>Adaeze Okonkwo <span class="badge">M-0431</span></h2>
              <button class="drawer-close" aria-label="Close"><svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" aria-hidden="true"><path d="m3.5 3.5 9 9m0-9-9 9" /></svg></button>
            </div>
            <div class="sub">Female, 34y</div>
          </div>`;

const drawerTabs = (active) => `          <div class="plan-tabs" role="tablist" aria-label="Member notifications">
            <button role="tab" id="tab-inbox" aria-controls="drawer-inbox" aria-selected="${active === 'Inbox'}">Inbox</button>
            <button role="tab" id="tab-deliveries" aria-controls="drawer-deliveries" aria-selected="${active === 'Deliveries'}">Deliveries</button>
          </div>`;

/* The summary line: counts and the earliest end, and it is the link to the canonical list. */
const drawerPreferences = `          <p class="pref-line"><button class="link">2 mutes · 1 block — next ends 12 Dec 2026</button></p>`;

/* Pending first, newest first; the body is the broadcast's rendered content. */
const inboxMessages = [
  ['Sunday Service · reminder', 'pending', '', '26 Nov 2026 · Email, SMS, WhatsApp', 'This Sunday we meet at 09:00 in the Main Hall. Doors open at 08:30.'],
  ['Carols by Candlelight · reminder', 'pending', '', '25 Nov 2026 · Email, SMS, WhatsApp', 'Join us for Carols by Candlelight on Sunday 21 December at 6:00 pm in the Main Hall. A flier is in your email.'],
  ['Communion Week · announce', 'read', 'ok', '19 Nov 2026 · Email, SMS', 'Communion Week begins on Sunday 23 November. The week’s services are listed in your inbox.'],
];

const inboxTab = `          <div class="list-meta"><span><b>2 pending</b> · 3 of 12 messages</span><span>newest first</span></div>
${inboxMessages
  .map(
    ([title, badge, tone, meta, body]) => `          <div class="msg">
            <div class="msg-top"><b>${title}</b><span class="badge${tone ? ` ${tone}` : ''}">${badge}</span></div>
            <div class="msg-meta">${meta}</div>
            <p class="msg-body">${body}</p>
          </div>`,
  )
  .join('\n')}
          <div class="load-more"><span class="note">50 per page</span><button class="btn">Load more</button></div>
          <p class="note">Opening this drawer sets no read mark; only her own read does. A mute or a block skips a channel, never the message, so a skipped delivery still leaves the message here.</p>`;

/* Two event groups, ordered by their newest row. The header's count is that group's retryable
   rows - 0 on Sunday Service, so its action is drawn disabled as 28 draws its own zero. */
const drawerGroups = [
  {
    event: 'Sunday Service',
    meta: 'reminder · 3 channels · 0 retryable',
    retryable: 0,
    rows: [
      ['Email', 'sent', 'ok', '', 'a•••@example.org', '26 Nov 09:00', '26 Nov 09:01'],
      ['SMS', 'sent', 'ok', '', '+234•••••0188', '26 Nov 09:00', '26 Nov 09:01'],
      ['WhatsApp', 'skipped', '', 'channel blocked', '+234•••••0188', '26 Nov 09:00', '—'],
    ],
  },
  {
    event: 'Carols by Candlelight',
    meta: 'reminder · 3 channels · 1 retryable',
    retryable: 1,
    rows: [
      ['Email', 'sent', 'ok', '', 'a•••@example.org', '25 Nov 14:00', '25 Nov 14:01'],
      ['SMS', 'failed', 'bad', 'transport_unavailable · retryable', '+234•••••0188', '25 Nov 14:00', '—'],
      ['WhatsApp', 'skipped', '', 'channel blocked', '+234•••••0188', '25 Nov 14:00', '—'],
    ],
  },
];

const drawerGroup = (group) => `          <section class="ev-group">
            <div class="ev-head">
              <div><b>${group.event}</b><span class="ev-meta">${group.meta}</span></div>
              <button class="btn small"${group.retryable === 0 ? ' disabled aria-disabled="true"' : ''}>Retry the retryable failures (${group.retryable})</button>
            </div>
            <table class="grid-table dense" aria-label="Her deliveries for ${group.event}">
              <colgroup><col style="width: 13%" /><col style="width: 27%" /><col style="width: 24%" /><col style="width: 18%" /><col style="width: 18%" /></colgroup>
              <thead><tr><th>Channel</th><th>Status</th><th>Destination</th><th>Created</th><th>Sent</th></tr></thead>
              <tbody>
${group.rows
  .map(
    ([channel, status, tone, reason, dest, created, sent]) => `                <tr><td>${channel}</td><td><div class="cell-stack"><span class="badge${tone ? ` ${tone}` : ''}">${status}</span>${reason ? `<small>${reason}</small>` : ''}</div></td><td class="mono">${dest}</td><td class="nw">${created}</td><td class="nw">${sent}</td></tr>`,
  )
  .join('\n')}
              </tbody>
            </table>
          </section>`;

const deliveriesTab = `          <div class="list-meta"><span><b>2 events</b> · 6 of 41 deliveries</span><span>newest group first</span></div>
${drawerGroups.map(drawerGroup).join('\n')}
          <div class="load-more"><span class="note">50 per page · groups regroup as pages append</span><button class="btn">Load more</button></div>
          <p class="note">A group retry names the ids it saw, never a filter, and re-checks her live mutes and blocks, so it can end skipped. Only retryable failures are offered; a terminal one never is. Destinations are masked, and this tab keeps her whole history.</p>`;

const memberDrawer = ({ tab = 'Inbox' } = {}) => `      <div class="overlay drawer-open">
        <aside class="drawer" aria-label="Member notifications">
${drawerHead}
          <div class="drawer-body">
${drawerTabs(tab)}
${drawerPreferences}
${tab === 'Inbox' ? inboxTab : deliveriesTab}
          </div>
        </aside>
      </div>`;

const replayOverlay = `      <div class="overlay page">
        <div class="dialog" style="width: 600px">
          <div class="dialog-head"><h2>Replay this notification?</h2><button class="dialog-close" aria-label="Close">×</button></div>
          <div class="dialog-body">
            <p class="dialog-context"><b>Ama Mensah</b> · M-1001 · <b>Sunday Service</b> · announce · Email · originally sent 26 Nov 14:02 to a•••@example.org</p>
            <div class="checklist">
              <div class="check"><span class="tick">✓</span><span>The instance is not cancelled, and the event is neither cancelled nor archived.</span></div>
              <div class="check"><span class="tick">✓</span><span>The inbox message still exists and has not been anonymised by a purge.</span></div>
              <div class="check"><span class="tick">✓</span><span>A live email contact exists for this member.</span></div>
              <div class="check"><span class="tick">✓</span><span>No live mute covers this event, and email is not blocked.</span></div>
              <div class="check"><span class="tick">✓</span><span>Cadence is All, so the message is not filtered.</span></div>
              <div class="check"><span class="tick">✓</span><span>The occurrence, 29 Nov 2026, is still ahead.</span></div>
              <div class="check"><span class="tick">✓</span><span>This delivery has not been replayed before.</span></div>
            </div>
            <div class="warning"><span>Replay sends a second copy to the same destination and adds a new delivery row; the original stays in the history. It is never offered for a list, and a replay that fails is retried rather than replayed again.</span></div>
          </div>
          <div class="dialog-foot"><button class="btn">Cancel</button><button class="btn primary">Replay</button></div>
        </div>
      </div>`;

const retryAllOverlay = `      <div class="overlay page" style="justify-content: flex-end; align-items: flex-start; padding-top: 310px; padding-right: 26px">
        <div class="dialog" style="width: 620px">
          <div class="dialog-head"><h2>Retry 12 selected deliveries?</h2><button class="dialog-close" aria-label="Close">×</button></div>
          <div class="dialog-body">
            <p class="dialog-context">The <b>12 retryable</b> of the <b>16 failures</b> in this view, 20–26 Nov, across <b>4 events</b>: <b>Sunday Service 6 · Carols by Candlelight 3 · Youth Night 3</b>. Channels: <b>SMS 9 · Email 2 · WhatsApp 1</b>. The other four are terminal - 3 provider rejected, 1 channel unconfigured - carry no checkbox and no retry, and need a corrected contact or a configured provider.</p>
            <div class="warning"><span>Retry re-sends a message that never arrived. It does not duplicate a delivered one, which is why it can run over a selection while replay cannot. The request names the <b>12 delivery ids</b> the selection saw - never a filter - and a row that changed status since this view loaded is reported refused, not retried (FR-53).</span></div>
            <p class="note">A selection above the <b>100 cap</b> runs in stated batches before the first call: 140 retryable would read "140 retryable - 100 per call, batch 1 of 2", and run 100 then 40, each audited separately.</p>
          </div>
          <div class="dialog-foot"><button class="btn">Cancel</button><button class="btn primary">Retry 12 selected</button></div>
        </div>
      </div>`;

/* --------------------------------------------------------------------------------------------
 * 38 - the Templates landing. Templates only - no pattern row, no record-kind chip (Q8, AC-74
 * retired) - one row per template with its name, description, **Applies to**, **Matching events**,
 * **In force**, kinds, content channels, revision count, its **state** and last edit, behind one
 * **New template** verb (FR-77, N-12). Matching and in force are different sets, which is the
 * footnote's point; state is the head revision's readiness, not its scope's.
 * ------------------------------------------------------------------------------------------ */
const landingRows = [
  ['Sunday announcement', 'The weekly Sunday invite, every channel', 'Sunday · except The Carol Service', 6, 4, 1, 'Announcement, Reminder, Start', 'Email, WhatsApp, SMS, Inbox', 'r8', 'ready', '1 Dec 2026'],
  ['Communion reminder', 'Communion Week run-up and last call', 'Communion Week (period)', 2, 2, 0, 'Reminder, Last', 'SMS, Inbox', 'r3', 'ready', '18 Nov 2026'],
  ['Carols announcement', 'Carols by Candlelight invite', 'Carols by Candlelight (event)', 1, 0, 0, 'Announcement, Reminder, Start, Last', 'Email, WhatsApp, SMS, Inbox', 'r5', 'ready', '2 Dec 2026'],
  ['Advent invite', 'Advent retreat invite', 'Advent (period)', 3, 1, 0, 'Announcement, Reminder', 'Email, SMS', 'r2', 'draft', '2 Nov 2026'],
  ['Youth Night starter', 'Thursday youth night: start and last', 'Youth Night (event)', 1, 1, 0, 'Start, Last', 'WhatsApp, SMS', 'r2', 'ready', '21 Nov 2026'],
  ['Convention announcement', 'Convention week run-up', 'Global', 5, 0, 0, 'Announcement, Reminder, Start, Last', 'Email, SMS, Inbox', 'r1', 'draft', '28 Nov 2026'],
  ['Men’s Fellowship', 'Monthly breakfast invite', 'Men’s Fellowship (event)', 1, 0, 0, 'Announcement', 'SMS', 'r1', 'ready', '14 Nov 2026'],
  ['Welcome back', 'Re-engagement for lapsed members', 'Global', 2, 2, 0, 'Announcement', 'Email', 'r3', 'archived', '9 Oct 2026'],
];

const landingRow = (row, index) => {
  const [name, desc, applies, matching, inForce, older, kinds, channels, revision, state, edited] = row;
  const tone = state === 'ready' ? 'current' : state === 'draft' ? 'warn' : 'superseded';
  /* The row's one affordance is the kebab; an archived template has Edit only, because there is no
     restore endpoint and the row stays editable (Q9, owner 2026-12-07). */
  const menu = `<button role="menuitem">${iconEdit}Edit</button>${
    state === 'archived' ? '' : `<button role="menuitem">${iconArchive}Archive</button>`
  }`;
  return `              <tr><td><b>${name}</b>${state === 'archived' ? ' <span class="badge superseded">archived</span>' : ''}</td><td>${desc}</td><td>${applies}</td><td class="count nw">${matching}</td><td class="count nw">${inForce}${older > 0 ? '<small class="chan-count"> · 1 older</small>' : ''}</td><td><div class="cell-stack"><span>${kinds}</span><small>${channels}</small></div></td><td class="mono">${revision}</td><td><span class="badge ${tone}">${state === 'archived' ? `archived · in force on ${inForce}` : state}</span></td><td class="nw">${edited}</td><td class="action"><button class="row-kebab" aria-label="More actions for ${name}">${kebabIcon}</button><div class="row-menu" role="menu" aria-label="Actions for ${name}"${index === 0 ? '' : ' hidden'}>${menu}</div></td></tr>`;
};

const templatesLanding = () => `${head(
  'Notification templates',
  'the section’s landing · 8 templates · 2 drafts · 1 archived · 10 events in force',
  '<button class="btn primary">New template</button>',
)}
${filterBar('Search templates', '<button class="chip active">All 8</button><button class="chip">Draft 2</button><button class="chip">Ready 5</button><button class="chip">Archived 1</button>')}
${panel(
  'Library',
  '8 of 8 in view · 21 matching events · 10 in force',
  `          <table class="grid-table" aria-label="Templates">
            <colgroup><col style="width: 15%" /><col style="width: 18%" /><col style="width: 14%" /><col style="width: 7%" /><col style="width: 9%" /><col style="width: 15%" /><col style="width: 5%" /><col style="width: 9%" /><col style="width: 5%" /><col style="width: 3%" /></colgroup>
            <thead><tr><th>Name</th><th>Description</th><th>Applies to</th><th>Matching events</th><th>In force</th><th>Kinds · content channels</th><th>Revision</th><th>State</th><th>Last edited</th><th><span class="sr-only">Actions</span></th></tr></thead>
            <tbody>
${landingRows.map(landingRow).join('\n')}
            </tbody>
          </table>`,
  '<b>Matching events</b> are the events the <b>Applies to</b> selects, derived at read time; <b>in force</b> counts the plans that hold a frozen revision from this template and still send. The two sets are not nested, so a matching event is never presented as in force. A row’s <b>state</b> is <b>draft</b> while its head revision is unpublished and <b>ready</b> once <b>Publish</b> has made it ready; an archived template stays editable, still renders every frozen plan, and a new revision naming it answers <code>422 template_archived</code>.',
)}`;

/* --------------------------------------------------------------------------------------------
 * 61 - the Plans landing (FR-97, AC-106, N-12's sixth item). One row per **active** event,
 * left-joined to its plan, so a never-revised event still lists and reads Not revised. The panel
 * meta is "N of N in view · N sending"; the chips and the meta are counts over the same seven rows.
 * There is no New plan verb (Revise on the plan page makes a plan) and no destructive verb; the
 * trailing menu opens the plan or the event. The empty state is reviewed in code, not drawn.
 * ------------------------------------------------------------------------------------------ */
/* The ninth field is the frozen template's own description - the officer-entered text the template lands
   with - drawn as the Template cell's grey sub-line (owner correction 2026-12-07, v5; FR-97/AC-106). */
const planRows = [
  ['Sunday Service', 'Weekly · next Sun 13 Dec', 'inforce', 'revised 29 Nov 2026', 'Sunday announcement · template r8', '13 Dec · in 6 days', 'announce', 318, 'The weekly announcement of Sunday’s service.'],
  ['Communion Week 2026', 'Period · 6–13 Dec', 'inforce', 'revised 18 Nov 2026', 'Communion reminder · template r3', '13 Dec · in 6 days', 'last', 274, 'A reminder of the Communion Week services.'],
  ['Youth Night', 'Weekly · next Thu 10 Dec', 'inforce', 'revised 21 Nov 2026', 'Youth Night starter · template r2', '10 Dec · in 3 days', 'starts', 86, 'The monthly Youth Night announcement.'],
  ['Carols by Candlelight', 'One date · 20 Dec', 'inforce', 'revised 2 Dec 2026', 'Carols announcement · template r5', '20 Dec · in 13 days', 'announce', 412, 'Carols by Candlelight: date, time and tickets.'],
  ['Harvest Thanksgiving', 'Period · 19–20 Dec', 'cancelled', 'cancelled 28 Nov 2026', 'Convention announcement · template r1', '—', '', 391, 'The Convention’s dates, venue and registration.'],
  ['Christmas Day Service', 'One date · 25 Dec', 'notrevised', '', '—', '—', '', 356, ''],
  ['Watchnight Service', 'One date · 31 Dec', 'notrevised', '', '—', '', '', 203, ''],
];

const planRow = ([name, cycle, state, date, template, sendDate, sendKind, audience, description], index) => {
  const chip =
    state === 'inforce'
      ? `<span class="plan-chip inforce">In force</span>`
      : state === 'cancelled'
        ? `<span class="plan-chip cancelled">Cancelled</span>`
        : `<span class="plan-chip">Not revised</span>`;
  const plan = `<div class="cell-stack plan-cell">${chip}${date ? `<small>${date}</small>` : ''}</div>`;
  const next =
    sendDate === '—'
      ? '<span class="none">—</span>'
      : `<div class="cell-stack"><span class="nw">${sendDate}</span><small>${sendKind}</small></div>`;
  /* The frozen template and revision, then its own one-line description on the five rows that hold one
     (owner correction 2026-12-07, v5; FR-97/AC-106) - the officer-entered text, not a status. A
     not-revised row keeps its em dash and no sub-line; its Event cell already sets the row's two-line
     height, so the rows stay level. */
  const templateCell =
    template === '—'
      ? '<span class="none">—</span>'
      : `<div class="cell-stack"><span class="nw">${template}</span>${description ? `<small class="plan-desc">${description}</small>` : ''}</div>`;
  return `              <tr><td><button class="plan-link" aria-label="Open the plan for ${name}"><span class="nm">${name}</span><small>${cycle}</small></button></td><td>${plan}</td><td>${templateCell}</td><td>${next}</td><td class="count">${audience}</td><td class="action"><button class="row-kebab" aria-label="More actions for ${name}">${kebabIcon}</button><div class="row-menu" role="menu" aria-label="Actions for ${name}"${index === 0 ? '' : ' hidden'}><button role="menuitem">${iconEventOpen}Open event</button></div></td></tr>`;
};

const planIdentityCss = `
      /* The Plans landing's identity link (Grill 2 Q1, 2026-12-12): the Event cell opens the plan page,
         its name in the brand colour and its cycle line beneath, muted. */
      .plan-link { display: flex; flex-direction: column; gap: 1px; background: none; border: 0; padding: 0; text-align: left; font: inherit; cursor: pointer; }
      .plan-link .nm { color: var(--brand); font-weight: 600; }
      .plan-link small { color: var(--muted); font-size: 11px; }
`;

const plansLanding = () => `${head(
  'Notification plans',
  'A plan is what an event tells its audience, and when. One plan per event: a change is a revision, and it sends from then on. An event with no plan tells no one.',
  '',
)}
${filterBar('Search event', '<button class="chip active">All 7</button><button class="chip">In force 4</button><button class="chip">Not revised 2</button><button class="chip">Cancelled 1</button>')}
${panel(
  'Plans',
  '7 of 7 in view · 4 sending',
  `          <table class="grid-table" aria-label="Notification plans">
            <colgroup><col style="width: 28%" /><col style="width: 18%" /><col style="width: 24%" /><col style="width: 15%" /><col style="width: 10%" /><col style="width: 5%" /></colgroup>
            <thead><tr><th>Event</th><th>Plan</th><th>Template</th><th>Next send</th><th>Audience</th><th><span class="sr-only">Actions</span></th></tr></thead>
            <tbody>
${planRows.map(planRow).join('\n')}
            </tbody>
          </table>`,
)}
      <p class="note plans-foot">A plan sends from its last revision until its event ends; cancelling stops it sooner. An archived event's plan leaves this list, and its history stays on the event.</p>`;


/* --------------------------------------------------------------------------------------------
 * 39, 40 and 46 - the template editor. One editor (FR-76): details and Applies to, then one
 * **Schedule & content** section whose rows are slots and whose columns are content channels, with
 * the matching events a read-only preview in the rail beside the form - never a step of it. No row
 * expands in place: a cell opens the slot dialog on its own channel (FR-68, FR-70, AC-80).
 * ------------------------------------------------------------------------------------------ */
const matchingRows = [
  ['Sunday Service', 'Active', '29 Nov 2026'],
  ['Communion Week 2026', 'Active', '6 Dec 2026'],
  ['Youth Night', 'Active', '3 Dec 2026'],
  ['Harvest Thanksgiving', 'Active', '29 Nov 2026'],
  ['Men’s Fellowship', 'Draft', '5 Dec 2026'],
  ['Advent Retreat', 'Draft', '12 Dec 2026'],
];

/* 47 - the email pane as the built `EmailContentPane.tsx` draws it (round
   notifications-ui-editor-slot): the subject as a field, the small Fluent toolbar - B/I/U/S, H2/H3,
   the two lists, link, undo/redo - the body with each typed `{{name}}` drawn as the editor's chip,
   the pane's own note, then the plain-text alternative with its generated caption and the two
   actions beside it. The 2026-12-07 drawing printed the atoms as bare text, closed on a flier note
   and put the generation flag in the drawing; none of the three is the built pane. */
const atom = (name) => `<span class="var-chip">{{${name}}}</span>`;

const emailForm = ({ subject, plain }) => `            <div class="field"><label>Subject</label><div class="input">${subject}</div></div>
            <div class="field" style="margin-top:10px"><label>Body</label>
              <div class="rt-toolbar">
                <button class="rt-btn on" aria-label="Bold"><b>B</b></button>
                <button class="rt-btn" aria-label="Italic"><i>I</i></button>
                <button class="rt-btn" aria-label="Underline"><u>U</u></button>
                <button class="rt-btn" aria-label="Strikethrough"><s>S</s></button>
                <span class="rt-sep"></span>
                <button class="rt-btn" aria-label="Heading 2">H2</button>
                <button class="rt-btn" aria-label="Heading 3">H3</button>
                <span class="rt-sep"></span>
                <button class="rt-btn" aria-label="Bulleted list">•</button>
                <button class="rt-btn" aria-label="Numbered list">1.</button>
                <span class="rt-sep"></span>
                <button class="rt-btn" aria-label="Link">🔗</button>
                <span class="rt-sep"></span>
                <button class="rt-btn" aria-label="Undo">↶</button>
                <button class="rt-btn" aria-label="Redo">↷</button>
              </div>
              <div class="rt-body">
                <h3>${atom('eventName')}</h3>
                <p>${atom('eventDate')} · ${atom('startTime')}–${atom('endTime')} · ${atom('venue')}</p>
                <p>You are reminded of ${atom('eventName')} on ${atom('eventDate')} at ${atom('startTime')}, ${atom('venue')}.</p>
                <p class="sig">${atom('churchName')} · manage alerts in USSD</p>
              </div>
            </div>
            <p class="note" style="margin-top:8px">A variable is typed into the body as <span class="mono">{{name}}</span> - the reference lists the names, and nothing inserts one for you. A pasted or dropped picture is refused: the flier is the image.</p>
            <div class="field" style="margin-top:12px"><label>Plain-text alternative</label>
              <div class="plaintext">Sunday Service
29 Nov 2026 · 09:00–11:00 · Auditorium

${plain}

Grace Chapel · manage alerts in USSD</div>
              <p class="note" style="margin:0">Generated from the body when you save. Edit it to write your own.</p>
            </div>
            <div class="palette" style="margin-top:8px"><button class="btn small">Edit the alternative</button><button class="btn small">Regenerate</button></div>`;

/* The built pane opens on the approved template name. The 2026-12-11 batch-1 cut put a one-line
   flier pointer above it; the 2026-12-12 correction removes that line - fliers are plan-owned, so
   the template page states nothing about them (FR-22, N-9). */
const whatsappForm = ({ readonly = false } = {}) => `            <div class="field"><label>Approved template name</label><div class="input">service_reminder_v1 ${chev}</div></div>
            <p class="note">Chosen from <span class="mono">notification_defaults.whatsapp_templates</span>, which stays the allowlist; a name outside it is refused (FR-62).</p>
            <div class="sub-head"><h3>Ordered parameters</h3><span class="chan-count">3 parameters · every parameter must resolve</span></div>
            <div>
              <div class="param-row"><span class="idx">1</span><span>{{1}}</span><span class="mono">{{eventName}}</span><span class="spacer"></span>${readonly ? '' : '<button class="btn small">Remove</button>'}</div>
              <div class="param-row"><span class="idx">2</span><span>{{2}}</span><span class="mono">{{daysToGo}}</span><span class="spacer"></span>${readonly ? '' : '<button class="btn small">Remove</button>'}</div>
              <div class="param-row"><span class="idx">3</span><span>{{3}}</span><span class="mono">{{churchName}}</span><span class="spacer"></span>${readonly ? '' : '<button class="btn small">Remove</button>'}</div>
            </div>
            ${readonly ? '<p class="note">Read-only because this slot inherits: the first Reminder slot’s parameters are what this slot sends.</p>' : '<div class="palette" style="margin-top:8px"><button class="btn small">Add a parameter</button></div>'}
            <p class="note">A parameter that resolves empty refuses the revision, and there is no free text and no HTML: the channel’s formatting lives in the approved template. The church name is an ordered parameter because it is billed as text; no signature is injected.</p>`;

/* The built WhatsApp pane carries no header-media block: the flier is the template's header image and
   belongs to the server (U1b-2), so the drawn "Header media · flier 1080 x 1350" section and its note
   are gone rather than redrawn. The rows no longer carry the drag grip either - the order is the
   order they were added in, and removing one closes the gap (FR-62). */

/* SMS is plain text with a live counter: the drawn count is the length of the drawn body, so the
   two cannot disagree (N-7). */
const smsForm = (text) => `            <div class="field"><label>Body</label><div class="sms-body">${text}</div></div>
            <p class="seg">${text.length} characters · ${smsSegments(text)} segment${smsSegments(text) === 1 ? '' : 's'}</p>
            <p class="note" style="margin-top:8px">SMS is plain text with a live counter; email is the only rich surface and WhatsApp is a structured form over the approved template (N-7).</p>`;

/* One capsule of Applies to: the Include or Except word in the filled left segment, then the type
   and its value, with the close control inside the right end (owner 2026-12-02; AC-95). */
const appItems = (rows) =>
  rows
    .map(
      ([side, type, value]) =>
        `            <div class="app-pill ${side}"><span class="seg">${side === 'include' ? 'Include' : 'Except'}</span><span class="txt"><span class="type">${type}</span><span class="dot">·</span><span class="val">${value}</span></span><button class="rm" aria-label="Remove ${value}">×</button></div>`,
    )
    .join('\n');

/* The change body is the revision's own content, slot-less: drawn beside the slot list, never as a
   slot, with the note that the plan triggers it (FR-70, FR-95). A revision with no change body
   simply offers no trigger, and that is not a publish refusal (FR-88). */
const changeBodyBlock = () => `          <div class="change-sep">Change · the revision’s own content, not a slot</div>
          <div class="slot-grid change-grid" aria-label="The change body, drawn outside the slot list">
            <div class="slot-row">
              <div class="slot-main">
                <div class="slot-kind"><span class="grip" aria-hidden="true">⠿</span><span>Change</span></div>
                <div class="slot-when">
                  <div class="off">no slot · triggered on demand</div>
                  <div class="res">the plan triggers it, with what changed and a reason</div>
                </div>
                <div class="slot-content">
                  <button class="slot-line" title="Open the Email editor for the change body"><span class="lbl">Email</span><span class="val">This Sunday moves to 11:00 - subject and body</span></button>
                  <button class="slot-line" title="Open the SMS editor for the change body"><span class="lbl">SMS</span><span class="val">Sunday Service moves to 11:00 this Sunday, 29 Nov.</span></button>
                  <button class="slot-line" title="Open the WhatsApp editor for the change body"><span class="lbl">WhatsApp</span><span class="val">service_change_v1 · {{eventName}}, {{startTime}}</span></button>
                  <button class="slot-line" title="Open the Inbox editor for the change body"><span class="lbl">Inbox</span><span class="val">own · 1 screen</span></button>
                </div>
              </div>
            </div>
          </div>`;



const channelCols = ['email', 'sms', 'whatsapp'];
const dialogTabs = [...channelCols, 'inbox'];
const channelLabel = { email: 'Email', sms: 'SMS', whatsapp: 'WhatsApp', inbox: 'Inbox' };

/* The Reminder kind's SMS body, shared by the cell, the inbox band and the dialogs so the drawn
   counter is the length of the drawn text. No reply prompt: chrome is email-only (FR-57, FR-67) and
   USSD cannot reply. */
const SMS_REMINDER =
  'Reminder: Sunday Service is on Sunday 6 December at 09:00 in the Main Hall. Doors open 08:30. If you cannot come, tell your ministry leader.';

/* The template in states 39, 40, 46, 47 and 48: four slots, three kinds, one of them inheriting.
   Every slot carries an inbox band that inherits that slot's SMS body unless `inbox` names its
   own text (FR-70). */
const editorSlots = [
  {
    kind: 'Announcement',
    when: 'at the moment you revise',
    resolves: 'at the revise instant',
    cells: {
      email: 'This Sunday, 6 Dec - join us at 09:00 in the Main Hall for worship and the word.',
      sms: 'Sunday Service begins 09:00, Main Hall. Doors open 08:30.',
      whatsapp: 'service_announce_v1 · {{eventName}}, {{eventDate}}, {{venue}}',
    },
  },
  {
    kind: 'Reminder',
    when: '2 days before each occurrence',
    resolves: 'Fri 4 Dec 2026, 09:00',
    cells: {
      email: 'You are reminded of Sunday Service on Sunday 6 December at 09:00, Main Hall.',
      sms: SMS_REMINDER,
      whatsapp: 'service_reminder_v1 · {{eventName}}, {{daysToGo}}, {{churchName}}',
    },
  },
  {
    kind: 'Reminder',
    when: '1 day before each occurrence',
    resolves: 'Sat 5 Dec 2026, 09:00',
    cells: {
      email: { inherits: 'the first Reminder' },
      sms: { inherits: 'the first Reminder' },
      whatsapp: { inherits: 'the first Reminder' },
    },
  },
  {
    kind: 'Start',
    when: '30 minutes before each occurrence',
    resolves: 'Sun 6 Dec 2026, 08:30',
    cells: {
      email: 'Sunday Service starts in 30 minutes. Doors are open - come as you are.',
      sms: 'Service starts in 30 minutes at Main Hall.',
      whatsapp: 'service_starts_v1 · {{eventName}}, {{startTime}}, {{venue}}',
    },
  },
];

/* The create state drew its preset slots from this list. The build's create page shows none - the
   slot list arrives with the saved revision (U1b-2 batch 1) - so the data left with the rows. */

/* One labelled line per channel the slot carries. A channel with no body and no inheritance is
   omitted - the point of the line list - and the inbox is the last line wherever the slot carries
   SMS (FR-70, FR-76). The whole line is the link that opens the dialog on that channel. */
const channelLines = (row, index, titleOf = (at) => `slot ${at + 1}`) => {
  if (row.needs) return `                  <div class="slot-needs">Needs content</div>`;
  const lines = channelCols
    .filter((channel) => row.cells?.[channel] !== null && row.cells?.[channel] !== undefined)
    .map((channel) => {
      const value = row.cells[channel];
      if (typeof value === 'object') {
        return `                  <button class="slot-line" title="Open the ${channelLabel[channel]} editor for ${titleOf(index)}"><span class="lbl">${channelLabel[channel]}</span><span class="val inh">Inherits ${value.inherits}</span></button>`;
      }
      return `                  <button class="slot-line" title="Open the ${channelLabel[channel]} editor for ${titleOf(index)}"><span class="lbl">${channelLabel[channel]}</span><span class="val">${value}</span></button>`;
    });
  const hasSms = row.cells?.sms !== null && row.cells?.sms !== undefined;
  const own = typeof row.inbox === 'string';
  const inbox = own
    ? `<span class="val">own · ${inboxScreens(row.inbox)} screens</span>`
    : hasSms
      ? '<span class="val inh">from SMS</span>'
      : '<span class="val none">no SMS body</span>';
  lines.push(
    `                  <button class="slot-line" title="Open the Inbox editor for ${titleOf(index)}"><span class="lbl">Inbox</span>${inbox}</button>`,
  );
  return lines.join('\n');
};

/* The offset line weights its number and unit - "2 days before each occurrence" - because it is
   what an officer scans the column for; a phrase with no number stays whole. */
const offsetLine = (when) => when.replace(/^(\d+\s+\w+)(\s+)/, '<b>$1</b>$2');

/* The built row's verbs (`SchedulePanel.tsx`): **Edit** opens the slot's Message step, and
   **Remove** is offered on the last row of its kind only, because removing an earlier one would
   renumber the later slots and strand the messages they own. The built row also numbers each slot
   in place of the dragged grip the 2026-12-07 drawing carried - there is no drag and no reorder. */
const iconRemove = `<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.4 4.6h9.2" /><path d="M6.1 4.6V3.3h3.8v1.3" /><path d="M4.7 4.6l.5 8c0 .5.4.9.9.9h4.4c.5 0 .9-.4.9-.9l.5-8" /></svg>`;

const slotRow = (row, index, rows, built = false) => {
  const lastInKind = !rows.slice(index + 1).some((candidate) => candidate.kind === row.kind);
  const removeHint = lastInKind
    ? 'Remove this slot'
    : `Remove the later ${row.kind.toLowerCase()} slots first`;
  return `              <div class="slot-row">
                <div class="slot-main">
                  <div class="slot-kind">${
                    built
                      ? `<span class="row-marker" aria-hidden="true">${index + 1}</span>`
                      : '<span class="grip" aria-hidden="true">⠿</span>'
                  }<span>${row.kind}</span></div>
                  <div class="slot-when">
                    <div class="off">${offsetLine(row.when)}</div>
                    <div class="res">resolves ${row.resolves}</div>
                  </div>
                  <div class="slot-content">
${channelLines(row, index)}
                  </div>${
                    built
                      ? `
                  <div class="row-actions"><button class="icon-btn" title="Open this slot in the wizard" aria-label="Edit slot ${index + 1}">${iconEdit}</button><button class="icon-btn" title="${removeHint}" aria-label="Remove slot ${index + 1}"${lastInKind ? '' : ' disabled'}>${iconRemove}</button></div>`
                      : ''
                  }
                </div>
              </div>`;
};

const slotMatrix = (rows, built = false) => `            <div class="slot-grid${built ? ' asbuilt' : ''}" aria-label="Schedule and content, one row per slot carrying its kind, its schedule and every channel it carries">
              <div class="slot-head"><span>Kind</span><span>Schedule</span><span>Content</span>${built ? '<span class="acts">Actions</span>' : ''}</div>
${rows.map((row, index) => slotRow(row, index, rows, built)).join('\n')}
            </div>`;

/* The matching-events preview is a read-only list beside the form, never a step in it (FR-76). It
   carries the same three facts as the landing's table - name, status, next occurrence - on two lines
   because the rail is 300 px wide. */
const matchPreview = (rows) =>
  `          <p class="aside-cap">Read-only preview · derived from Applies to</p>
          <div class="match-list">
${rows
  .map(
    ([name, status, next]) => `            <div class="match"><span class="nm">${name}</span><span class="mt"><span class="badge${status === 'Active' ? ' ok' : ''}">${status}</span>${next}</span></div>`,
  )
  .join('\n')}
          </div>`;

/* The rail's disclosure: one line that carries its count in its own header and keeps its prose in a
   collapsed body, drawn on the plan page's History row (Q6, owner 2026-12-07). `open` draws the
   body shown (U1b-2, 39c) and only ever moves the three attributes and the chevron's class, so a
   collapsed rail is byte-identical to the cut before this option existed. */
const railDisclosure = (title, note, body, label, open = false) => `      <div class="rail-disc">
        <div class="history-line">
          <div><span class="hl-title">${title}</span><span class="hl-note">${note}</span></div>
          <button class="expander" aria-expanded="${open}" aria-label="${open ? 'Hide' : 'Show'} ${label}">
            <svg${open ? ' class="up"' : ''} viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="m2.6 4.3 3.4 3.5 3.4-3.5" /></svg>
          </button>
        </div>
        <div class="disc-body"${open ? '' : ' hidden'}>
${body}
        </div>
      </div>`;

/* The Variables tab: a reference, not a control (Q6, Q7a). Every atom the body may carry, what it
   resolves to and where the value comes from; the two positional counters are a reminder body's, and
   the flier left the node set (FR-88). */
const variablesTab = (trigger = false) => {
  const groups = [
    [
      'Event & member',
      [
        ['firstName', 'The member’s first name.', 'per member, at fan-out'],
        ['fullName', 'The member’s full name.', 'per member, at fan-out'],
        ['memberNo', 'The member’s number, e.g. M-0431.', 'per member, at fan-out'],
        ['eventName', 'The event’s name · Sunday Service.', 'the event, frozen at send'],
        ['eventDate', 'The occurrence’s date · 6 Dec 2026.', 'the occurrence, frozen at send'],
        ['startTime', 'The occurrence’s start · 09:00.', 'the occurrence, frozen at send'],
        ['endTime', 'The occurrence’s end · 11:00.', 'the occurrence, frozen at send'],
        ['venue', 'The occurrence’s venue · Auditorium.', 'the occurrence, frozen at send'],
        ['periodName', 'The period it falls in · Advent.', 'the event, frozen at send'],
        ['churchName', 'The church’s name · Grace Chapel.', 'the church record, frozen at send'],
      ],
    ],
    [
      'Positional & dates',
      [
        ['daysToGo', 'Days from the send to the occurrence · 2 on Fri 4 Dec.', 'the occurrence'],
        ['reminderNumber', 'This reminder’s position among the reminder slots · 2 on this one.', 'the slot’s anchor frame'],
        ['reminderCount', 'How many reminder slots that frame carries · 2 here.', 'the slot’s anchor frame'],
        ['weekday', 'The occurrence’s weekday · Sunday.', 'the occurrence'],
        ['occurrenceDate', 'The occurrence’s date · Sun 6 Dec 2026.', 'the occurrence'],
        ['eventEndDate', 'The series’ last occurrence · 20 Dec 2026.', 'the event'],
      ],
    ],
  ];
  /* The three closed trigger atoms (occurrence-media spec Q14). They resolve only inside a trigger
     kind's content, and only `mediaUrl` is refused on WhatsApp - the third column is where that is
     said, because the atom itself is legal everywhere else. */
  if (trigger) {
    groups.push([
      'Trigger content · 3 closed',
      [
        [
          'subActivityName',
          "The sub-activity's name · Bible study.",
          'activity_start · title and sub-activity name on WhatsApp',
        ],
        ['mediaTitle', "The posted item's title · Order of service.", 'media_posted · every channel'],
        [
          'mediaUrl',
          "The item's shortened first-party link · bit.ly/9c1e4a7b2d.",
          'media_posted · email, SMS, inbox, USSD · refused on WhatsApp',
        ],
      ],
    ]);
  }
  const rows = groups
    .map(
      ([cap, items]) => `          <div class="var-cap">${cap}</div>
          <div class="var-list">
${items
  .map(
    ([name, what, where]) =>
      `            <div class="var-row"><span class="tok">{{${name}}}</span><span class="what">${what}</span><span class="where">${where}</span></div>`,
  )
  .join('\n')}
          </div>`,
    )
    .join('\n');
  const count = groups.reduce((total, [, items]) => total + items.length, 0);
  return { count, html: rows };
};

/* The Applies-to dialog as the built `ScopeTargetDialog.tsx` draws it (#320, FR-89, AC-95): a
   660 px Fluent surface (24 px padding, 12 px gaps, no dividers) carrying the intro paragraph, the
   **two panes** - the type list on the left in shaded chrome with Event chosen, the chosen type's
   values on the right - the tag foot note, and the foot Cancel · **Add to include**. The Event rows
   carry the date the built `formatDate` appends; the chosen one carries Fluent's check at the row's
   end and the brand tint `templates-styles.ts` gives `[aria-selected]`, and the type row marks the
   choice with the fill alone (the built `checkIcon` there draws nothing). The v15 drawing's head and
   foot hairlines are not drawn: the built DialogTitle and DialogActions carry no border. */
const scopeCheck = `<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M13.78 4.22a.75.75 0 0 0-1.06 0L6 10.94 3.28 8.22a.75.75 0 1 0-1.06 1.06l3.25 3.25a.75.75 0 0 0 1.06 0l7.25-7.25a.75.75 0 0 0 0-1.06Z" /></svg>`;

const addTargetOverlay = `      <div class="overlay page">
        <div class="dialog scope-dialog" role="dialog" aria-modal="true" aria-labelledby="scope-title">
          <div class="scope-title"><h2 id="scope-title">Add an include target</h2><button class="dialog-close" aria-label="Close">×</button></div>
          <div class="scope-body">
            <p class="scope-intro">A target is one row of <b>Applies to</b>, picked here and listed on the page. Choose the <b>type</b> first and then its value - the six types do not share one list - and the row lands in <b>Include</b>. <b>Add except</b> opens this same dialog for <b>Except</b>, which removes what an include would have selected (FR-88, FR-89).</p>
            <div class="scope-panes">
              <div class="scope-types" role="listbox" aria-label="Target type">
                <div class="scope-type sel" role="option" aria-selected="true">Event</div>
                <div class="scope-type" role="option" aria-selected="false">Period</div>
                <div class="scope-type" role="option" aria-selected="false">Audience</div>
                <div class="scope-type" role="option" aria-selected="false">Venue type</div>
                <div class="scope-type" role="option" aria-selected="false">Weekday</div>
                <div class="scope-type off" role="option" aria-selected="false" aria-disabled="true"><span>Tag</span><span class="scope-type-note">Not available yet - the tag catalogue lands in its own round</span></div>
              </div>
              <div class="scope-values">
                <p class="scope-value-head">Choose an event</p>
                <div class="scope-list" role="listbox" aria-label="Choose an event">
                  <div class="scope-value sel" role="option" aria-selected="true"><span class="scope-label">Carols by Candlelight</span><span class="scope-check">${scopeCheck}</span><span class="scope-meta">24 Dec 2026</span></div>
                  <div class="scope-value" role="option" aria-selected="false"><span class="scope-label">Harvest Thanksgiving</span><span class="scope-check" aria-hidden="true"></span><span class="scope-meta">29 Nov 2026</span></div>
                  <div class="scope-value" role="option" aria-selected="false"><span class="scope-label">Communion Week 2026</span><span class="scope-check" aria-hidden="true"></span><span class="scope-meta">6 Dec 2026</span></div>
                  <div class="scope-value" role="option" aria-selected="false"><span class="scope-label">Youth Night</span><span class="scope-check" aria-hidden="true"></span><span class="scope-meta">3 Dec 2026</span></div>
                  <div class="scope-value" role="option" aria-selected="false"><span class="scope-label">Men’s Fellowship</span><span class="scope-check" aria-hidden="true"></span><span class="scope-meta">5 Dec 2026</span></div>
                  <div class="scope-value" role="option" aria-selected="false"><span class="scope-label">Advent Retreat</span><span class="scope-check" aria-hidden="true"></span><span class="scope-meta">12 Dec 2026</span></div>
                </div>
              </div>
            </div>
            <p class="scope-tag"><b>Tag cannot be authored yet:</b> a tag target needs the tag catalogue, which is its own round with its own migration gate; until it lands the other five types work (FR-89, AC-95). The row is removed from the page, not here - the list keeps its ×.</p>
          </div>
          <div class="scope-foot"><button class="btn">Cancel</button><button class="btn primary">Add to include</button></div>
        </div>
      </div>`;

/* The dialog's own values, from `templates-styles.ts` (scopeDialogSurface 660px, scopePanes 250px
   with 172px shaded type pane, brand-tinted chosen value) and Fluent's Option metrics (32px row,
   6/8 padding, 4px radius, 14/20 text). Fluent's dialog surface is 24px padding with 12px gaps and
   no dividers; the buttons are 32px, 14px semibold. Scoped to `.scope-*` so no other state moves. */
const targetDialogCss = `
      .scope-dialog { width: 660px; padding: 24px; gap: 12px; }
      /* The page's .overlay .dialog rule (640px) outranks a single class, so the built surface's
         660px is stated at the same specificity rather than silently lost to it. */
      .overlay .scope-dialog { width: 660px; }
      .scope-title { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 8px; }
      .scope-title h2 { margin: 0; font-size: 20px; line-height: 28px; font-weight: 600; }
      .scope-body { display: flex; flex-direction: column; gap: 12px; }
      .scope-intro, .scope-tag { margin: 0; color: var(--ink-2); }
      .scope-panes { display: flex; align-items: stretch; height: 250px; border: 1px solid var(--line); border-radius: 6px; overflow: hidden; }
      .scope-types { width: 172px; flex: none; padding: 4px; background: #fafafa; border-right: 1px solid var(--line); }
      .scope-type { padding: 6px 8px; border-radius: 4px; line-height: 20px; }
      .scope-type.sel { background: #ebebeb; }
      .scope-type.off { color: #bdbdbd; cursor: default; }
      .scope-type-note { display: block; margin-top: 2px; color: var(--muted); font-size: 12px; line-height: 16px; }
      .scope-values { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
      .scope-value-head { margin: 0; padding: 6px 8px; color: var(--ink-2); line-height: 20px; }
      .scope-list { padding: 4px; display: flex; flex-direction: column; }
      .scope-value { display: flex; align-items: center; gap: 4px; padding: 6px 8px; border-radius: 4px; line-height: 20px; }
      .scope-value.sel { background: #eff6fc; }
      .scope-label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .scope-check { flex: none; display: inline-flex; visibility: hidden; }
      .scope-value.sel .scope-check { visibility: visible; }
      .scope-meta { flex: none; margin-left: 8px; color: var(--muted); font-size: 12px; }
      .scope-foot { display: flex; justify-content: flex-end; gap: 12px; }
      .scope-foot .btn { height: 32px; min-width: 96px; justify-content: center; font-size: 14px; font-weight: 600; }
`;

/* The five editor states re-cut on 2026-12-11 draw the built schedule table's fourth cell. Scoped
   to them so the states still carrying the 2026-12-07 drawing (39b, 39d, 45, 46) keep their
   three-column grid and their grip byte for byte - an HTML rename would void a signed pair. */
const builtEditorCss = `
      .slot-grid.asbuilt .slot-head, .slot-grid.asbuilt .slot-main { grid-template-columns: 112px 222px minmax(0, 1fr) 54px; }
      .slot-grid.asbuilt .slot-head .acts { text-align: right; }
      .slot-grid.asbuilt .row-marker { flex: none; min-width: 14px; color: var(--muted); font-size: 11.5px; font-variant-numeric: tabular-nums; }
      .slot-grid.asbuilt .row-actions { display: flex; align-items: flex-start; justify-content: flex-end; }
      .slot-grid.asbuilt .row-actions .icon-btn { width: 26px; height: 26px; }
      /* The email body's own title is a heading node, and the editor offers H2 and H3 only. */
      .rt-body h3 { margin: 0 0 6px; font-size: 15px; font-weight: 600; }
      /* The chip the editor draws over a typed atom: presentational, the stored text keeps {{name}}. */
      .var-chip { padding: 0 2px; border-radius: 3px; background: var(--brand-soft); color: var(--brand); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
`;

/* The template-revision-description round (2026-12-16): the published revision's reason and the
   summary compiled at publish, drawn on the Revisions rail and in the publish confirmation. Scoped
   to the two states that pass this string, so the rest of the 39 family keeps its bytes. */
const revisionReasonCss = `
      /* The published row's clamped reason: one line of the officer's own words, ellipsised, inside
         the head row's card so the two read as one block. */
      .rev.head { flex-wrap: wrap; }
      .rev-why { flex: 0 0 100%; margin: 2px 0 0; color: var(--ink-2); font-size: 11.5px; line-height: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      /* The expanded summary: a head line, then one group per section of the compiled list. */
      .rev-sum { margin-top: 9px; padding-top: 9px; border-top: 1px solid var(--hair); }
      .rev-sum .sum-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
      .rev-sum .sum-head b { font-size: 11.5px; }
      .rev-sum .sum-head span { color: var(--muted); font-size: 10.5px; }
      .rev-sum .grp { margin-top: 8px; }
      .rev-sum .grp .cap { color: var(--muted); font-size: 10.5px; font-weight: 600; line-height: 13px; }
      .rev-sum .grp p { margin: 1px 0 0; font-size: 11.5px; line-height: 15px; }
      .rev-sum .why { margin: 0; color: var(--ink-2); font-size: 11.5px; line-height: 15px; }
      /* The publish confirmation's compiled list: a section caption beside its officer-word lines. */
      .pub-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 2px 0 8px; }
      .pub-head b { font-size: 12.5px; }
      .pub-head span { color: var(--muted); font-size: 11px; }
      .pub-grid { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 6px 14px; }
      .pub-grid .cap { color: var(--muted); font-size: 11.5px; line-height: 18px; }
      .pub-grid .line { font-size: 12.5px; line-height: 18px; }
`;

/* The U1b-2 batch-1 recuts (39, 39c, 39d, 40) keep the rail's two disclosures with one drawn open.
   Since the owner's 2026-12-16 layout direction every editor state draws Matching events in the rail
   as its first panel, so `matchingInline` is passed by no state and its branch is kept only for a
   future inline drawing. The 2026-12-12 correction drops the Flier section the
   same cut drew - fliers are plan-owned, so the template page carries none - and its rules go with
   it. Scoped to the states that pass this string, so 39b/42/46/47/48 - which share the editor
   generator - keep their exact bytes. */
const editorU1bCss = `
      .match-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 24px; margin-top: 8px; }
      .match-grid .match { border-top: 0; padding: 4px 0; }
      .rev.head { margin: 0 -8px; padding: 8px; border-top-color: transparent; border-radius: 6px; background: var(--field); }
      .rev.head b { font-weight: 700; }
      .rev.head .who { color: var(--ink-2); }
      .rev .serving { color: var(--muted); font-size: 11px; }
      .rail-disc .expander svg.up { transform: rotate(180deg); }
      /* mock.css's .row is the operator page's stacked row; the rail's in-force row is one line
         (name at the left, its in-force line at the right) and only shows when a disclosure opens. */
      .rail-disc .frozen-group .row { flex-direction: row; }
`;

/* The 2026-12-16 revisions-tab recut (39, 39f only), amended the same day by the owner's inner-tabs
   Q1: the "Schedule & Contents" wrapper panel is gone - heading and card both - so the strip is the
   page-level one mock 28 draws (`.plan-tabs`: the same declarations copied here, because that sheet
   belongs to the plan family) and each pane sits directly on the page under it, as a section beside
   Details and Applies to. Each pane opens with its own head row (Q3a) so the slot count and Add a
   slot sit beside the rows they describe. The Revisions grid is the plan page's ledger table (68,
   `.grid-table dense`) on the editor's four columns; its Reason column is the last one and must read
   left, so the shared right-aligned last cell is overridden here, not in the shared stylesheet.
   Every rule is a new class or a scoped override, and the string is passed only by the two states
   this round re-cuts, so a state that keeps the earlier cut keeps its bytes. */
const editorTabsCss = `
      /* The page-level strip: 28's drawing, its three tabs carrying their counts. */
      .editor-tabs { display: flex; gap: 2px; margin: 0; border-bottom: 1px solid var(--line); }
      .editor-tabs button { border: 0; background: none; padding: 8px 12px; font: inherit; font-size: 13px; color: var(--muted); cursor: pointer; border-bottom: 2px solid transparent; }
      .editor-tabs button[aria-selected='true'] { color: var(--ink); border-bottom-color: var(--brand); font-weight: 600; }
      .editor-tabs button .n { margin-left: 6px; font-size: 12px; font-weight: 400; color: var(--muted); font-variant-numeric: tabular-nums; }
      .editor-tabs button[aria-selected='true'] .n { color: var(--ink-2); }
      /* The Revisions grid: four columns, the head revision bold on its instant, the superseded rows
         date-only. Reason is the last column and reads left; its cell stacks the officer's reason over
         the compiled description and hosts the hover card. */
      .rev-tbl.dense th:last-child, .rev-tbl.dense td:last-child { text-align: left; padding-right: 8px; }
      .rev-tbl td { vertical-align: top; }
      .rev-tbl td.reason { position: relative; }
      .rev-tbl tr.head-row td { font-weight: 600; }
      .rev-tbl tr.head-row td .badge { font-weight: 400; }
      .rev-tbl .serving { color: var(--muted); font-size: 11px; font-weight: 400; }
      .rev-tbl .cell-stack { gap: 2px; }
      /* The officer's reason: one clamped line, never wrapped (Q4). */
      .rev-reason-clamp { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 400; }
      /* The compiled description: the summary clipped to one line, with the hover's own affordance -
         a dotted underline, not a Tooltip and not an expanded row (Q4 as amended). */
      .rev-desc { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); font-size: 11px; font-weight: 400; text-decoration: underline dotted; text-underline-offset: 2px; }
      /* Room for the card under the pane's last line, and no clip on the card that holds the grid: the
         built HoverCard portals out of the panel, and lifting this one card's clip is the drawing's
         equivalent, so the grid's overlay is drawn whole while every other panel keeps its edge. */
      #pane-revs > .panel { overflow: visible; }
      #pane-revs { padding-bottom: 18px; }
      /* The hover card, drawn open on the head row: the summary the publish confirmation compiles and
         39c's expanded rail draws, grouped by section, in a Fluent HoverCard's shape - a raised card on
         the large radius - anchored under the description it belongs to. */
      .rev-pop { position: absolute; top: calc(100% - 4px); right: 8px; width: 452px; z-index: 6; padding: 10px 12px 11px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14); }
      .rev-pop .sum-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
      .rev-pop .sum-head b { font-size: 11.5px; }
      .rev-pop .sum-head span { color: var(--muted); font-size: 10.5px; }
      .rev-pop .grp { margin-top: 6px; }
      .rev-pop .grp .cap { color: var(--muted); font-size: 10.5px; font-weight: 600; line-height: 13px; }
      .rev-pop .grp p { margin: 1px 0 0; font-size: 11.5px; line-height: 14.5px; }
      .rev-pop .grp .why { color: var(--ink-2); }
`;

/* The create page as the build draws it (45, U1b-2 batch 1): one column of three sections with no
   rail and no tab strip - the record, its Applies to and the Schedule & content section carrying
   only the folded note, because slots and matching events hang off the saved revision (the flier
   does not: it is plan-owned, FR-22/N-9). The note box is the built `styles.note` (dashed, field fill), not mock.css's `.note`. */
const createU1bCss = `
      .editor-single { display: flex; flex-direction: column; gap: 14px; max-width: 960px; }
      .save-note { display: flex; flex-direction: column; gap: 4px; padding: 14px; border: 1px dashed var(--line); border-radius: 6px; background: var(--field); color: var(--ink-2); font-size: 12.5px; }
      .save-note .t { font-weight: 600; color: var(--ink); }
      .save-note p { margin: 0; }
`;

/* The schedule panel's footnote, as the built panel reads it (`SchedulePanel.tsx`): the rows are a
   table, the line opens the wizard, Edit opens the message and timing, and there is no drag. The
   drawn version this replaces described the 2026-12-07 matrix and its placeholders. */
const builtScheduleNote =
  'Every row is one slot: the kind, the offset in words against its anchor, the instant it resolves for the first matching event, and one labelled line per channel the slot carries. A channel with no body and no inheritance is omitted. Every line opens that channel’s editor in the wizard, and the row’s <b>Edit</b> opens the slot’s message and timing. A later slot of a kind <b>inherits the first</b> slot’s message; <b>Own message</b> copies all four channels - Email, SMS, WhatsApp and Inbox - and the slot then stands alone (FR-70). A slot can be removed only while it is the last of its kind: removing an earlier one would renumber the later slots and strand the messages they own, so remove the later rows first. Slots stay in schedule order - there is no drag and no reorder.';

const templateEditor = ({
  includeRows: include = [['Weekday', 'Sunday']],
  tab = 'slots',
  built = false,
  matchingInline = false,
  railOpen = false,
  published = false,
  revisionsInTabs = false,
  triggerContent = false,
} = {}) => {
  const includeRows = include;
  /* `revisionsInTabs` is the 2026-12-16 revisions-tab recut (39, 39f): the revisions leave the rail's
     disclosure for a third tab, so the section head holds the heading alone, each pane opens with its
     own head row (the slot count and Add a slot beside the rows they describe, Q3a), and the rail
     keeps Matching events and In force only. The states that pass no such option (39b, 39d, 39e, 40,
     46, 47, 48, 69) keep their tabs, head markup and rail, and therefore their bytes. */
  const slotsTab = revisionsInTabs ? tab === 'slots' : tab !== 'vars';
  const varsTab = tab === 'vars';
  const triggersTab = triggerContent && tab === 'triggers';
  const revsTab = revisionsInTabs && tab === 'revs';
  const exceptRows = [['Event', 'The Carol Service']];
  const includeCount = includeRows.length === 0 ? '0 rows · global' : `${includeRows.length} include`;
  const applies = [
    ...includeRows.map((row) => ['include', ...row]),
    ...exceptRows.map((row) => ['except', ...row]),
  ];
  const variables = variablesTab(triggerContent);

  /* The rail's revision rows: the recut rail (U1b-2 batch 1) makes r8 the bold head, marks r7 as
     serving and draws every date date-only. The states that keep the earlier cut (39b, 42, 46, 47,
     48) pass no recut option, so they keep their rows and their bytes. `published` is the moment
     after Publish (round template-revision-description, 2026-12-16): r8 is the ready revision and
     serves, r7 is superseded, and the published row carries the officer's reason beneath its date -
     the one revision that has one, because the field is null before this round's publishes. */
  const revisionRows = published
    ? `            <div class="rev head"><span><b>r8</b> <span class="badge current">ready</span> <span class="serving">serving</span></span><span class="who">1 Dec · 14:05</span>
              <div class="rev-why">“Adds a reminder two days out so the message lands earlier, and narrows the template…”</div></div>
            <div class="rev"><span>r7 <span class="badge superseded">superseded</span></span><span class="who">26 Nov 2026</span></div>
            <div class="rev"><span>r6 <span class="badge superseded">superseded</span></span><span class="who">12 Nov 2026</span></div>
            <div class="rev"><span>r5 <span class="badge superseded">superseded</span></span><span class="who">3 Nov 2026</span></div>`
    : matchingInline
    ? `            <div class="rev head"><span><b>r8</b> <span class="badge warn">draft</span></span><span class="who">1 Dec · 10:40</span></div>
            <div class="rev"><span><b>r7</b> <span class="badge current">ready</span> <span class="serving">serving</span></span><span class="who">26 Nov 2026</span></div>
            <div class="rev"><span>r6 <span class="badge superseded">superseded</span></span><span class="who">12 Nov 2026</span></div>
            <div class="rev"><span>r5 <span class="badge superseded">superseded</span></span><span class="who">3 Nov 2026</span></div>`
    : `            <div class="rev"><span><b>r8</b> <span class="badge warn">draft</span></span><span class="who">1 Dec · 10:40</span></div>
            <div class="rev"><span><b>r7</b> <span class="badge current">ready</span></span><span class="who">26 Nov · AM</span></div>
            <div class="rev"><span>r6 <span class="badge superseded">superseded</span></span><span class="who">12 Nov · AM</span></div>
            <div class="rev"><span>r5 <span class="badge superseded">superseded</span></span><span class="who">3 Nov · KT</span></div>`;

  /* The save footnote the rail's Revisions disclosure used to end on (Q6): it moves to the foot of
     whichever tab pane is showing, so no pane loses the note the disclosure carried. */
  const saveFootnote = `          <p class="note" style="margin:8px 0 0">A save writes a draft <b>beside</b> the ready revision, which keeps serving until the draft is published. A template holds at most one draft: a second save before <b>Publish</b> overwrites ${
    published ? 'the draft' : 'r8'
  } in place at the same revision number. Every save carries the revision’s <span class="mono">If-Match</span> - a stale token answers <code>409 template_revision_stale</code>, an absent one <code>422 if_match_required</code> (FR-87).</p>`;

  /* The Revisions tab's grid (Q4 as amended): the plan page's ledger table (68) on the editor's four
     columns, newest first, the head revision bold on its instant and every superseded one date-only.
     Only a revision published under this round's rule carries a reason and a compiled description -
     the field is null before that publish - so the superseded rows read an em dash, the way 68 draws
     an absent Cancelled instant. The description is the publishSummary clipped to one line, and the
     hover is drawn open on the head row: the summary grouped by section and the full reason, the same
     block 39c's expanded rail draws. There is no expanded row and no Tooltip (Q4). */
  const revisionGrid = published
    ? `          <table class="grid-table dense rev-tbl" aria-label="The template’s revisions, newest first">
            <colgroup><col style="width: 9%" /><col style="width: 18%" /><col style="width: 17%" /><col style="width: 56%" /></colgroup>
            <thead><tr><th>Revision</th><th>State</th><th>Date</th><th>Reason</th></tr></thead>
            <tbody>
              <tr class="head-row"><td class="mono">r8</td><td><span class="badge current">ready</span> <span class="serving">serving</span></td><td class="nw">1 Dec · 14:05</td><td class="reason">
                <span class="cell-stack">
                  <span class="rev-reason-clamp">“Adds a reminder two days out so the message lands earlier, and narrows the template…”</span>
                  <span class="rev-desc">Schedule — Reminder, 2 days before each occurrence added · Messages — 1-day reminder now follows the new slot…</span>
                </span>
                <div class="rev-pop">
                  <div class="sum-head"><b>What changed since r7</b><span>frozen with r8</span></div>
                  <div class="grp"><div class="cap">Applies to</div><p>Weekday Sunday — added</p></div>
                  <div class="grp"><div class="cap">Schedule</div><p>Reminder, 2 days before each occurrence — added</p><p>Reminder messages now owned by the 2-day slot</p></div>
                  <div class="grp"><div class="cap">Messages</div><p>Reminder, 1 day before each occurrence — message changed through the first Reminder</p></div>
                  <div class="grp"><div class="cap">Why this revision?</div><p class="why">“Adds a reminder two days out so the message lands earlier, and narrows the template to weekday Sundays; the one-day reminder now follows the new slot.”</p></div>
                </div>
              </td></tr>
              <tr><td class="mono">r7</td><td><span class="badge superseded">superseded</span></td><td class="nw">26 Nov 2026</td><td class="reason">—</td></tr>
              <tr><td class="mono">r6</td><td><span class="badge superseded">superseded</span></td><td class="nw">12 Nov 2026</td><td class="reason">—</td></tr>
              <tr><td class="mono">r5</td><td><span class="badge superseded">superseded</span></td><td class="nw">3 Nov 2026</td><td class="reason">—</td></tr>
            </tbody>
          </table>`
    : `          <table class="grid-table dense rev-tbl" aria-label="The template’s revisions, newest first">
            <colgroup><col style="width: 9%" /><col style="width: 18%" /><col style="width: 17%" /><col style="width: 56%" /></colgroup>
            <thead><tr><th>Revision</th><th>State</th><th>Date</th><th>Reason</th></tr></thead>
            <tbody>
              <tr class="head-row"><td class="mono">r8</td><td><span class="badge warn">draft</span></td><td class="nw">1 Dec · 10:40</td><td class="reason">—</td></tr>
              <tr><td class="mono">r7</td><td><span class="badge current">ready</span> <span class="serving">serving</span></td><td class="nw">26 Nov 2026</td><td class="reason">—</td></tr>
              <tr><td class="mono">r6</td><td><span class="badge superseded">superseded</span></td><td class="nw">12 Nov 2026</td><td class="reason">—</td></tr>
              <tr><td class="mono">r5</td><td><span class="badge superseded">superseded</span></td><td class="nw">3 Nov 2026</td><td class="reason">—</td></tr>
            </tbody>
          </table>`;

  return `${head(
    'Sunday announcement',
    `Template · revision 8 · ${published ? 'ready' : 'draft'} · 4 slots · 3 kinds`,
    `<button class="btn ghost">Archive</button>
          <button class="btn">Preview</button>
          <button class="btn">Save draft</button>${published ? '' : '\n          <button class="btn primary">Publish r8</button>'}`,
    '<button class="link">← Notification templates</button> · template',
  )}
      <div class="plan-line">
        ${
          published
            ? `<span class="badge current">r8 · ready</span>
        <span class="who">r7 · <b>superseded</b> — r8 is what new revisions use</span>`
            : `<span class="badge warn">r8 · draft</span>
        <span class="who">r7 · <b>ready</b> is serving until r8 is published</span>`
        }
        <span class="who">4 plans frozen: 3 at r7, 1 still at r6</span>
      </div>
      <div class="editor-grid">
        <div class="col">
${panel(
  'Details',
  'the record and revision 8',
  `          <div class="form-grid">
            <div class="field span"><label>Name</label><div class="input">Sunday announcement</div></div>
            <div class="field span"><label>Description</label><div class="input">The weekly Sunday invite, in every channel the church uses.</div></div>
          </div>
          <div class="divider" role="separator"></div>
          <div class="sub-head" style="margin-top:12px"><h3>Applies to</h3>
            <div class="applies-verbs"><span class="chan-count">${includeCount} · ${exceptRows.length} except</span><button class="btn small">Add include</button><button class="btn small">Add except</button></div>
          </div>
          <div class="app-list" aria-label="Applies to, one row per target">
${appItems(applies)}
          </div>
          <p class="note" style="margin-top:10px">The name is unique across the library - a duplicate answers <code>409 template_name_in_use</code>. <b>Applies to</b> selects which events this revision is offered for; it never filters a recipient, because a plan’s recipients are the event’s own audience (FR-65, FR-86). The one list marks every row <b>Include</b> or <b>Except</b> and removes it in place; <b>Add include</b> and <b>Add except</b> each open the one dialog that picks the type first and then its value. The six target types are Event, Period, Audience, Venue type, Weekday and Tag; <b>Tag cannot be authored yet</b> - the tag catalogue lands in its own round, and the other five work (FR-88, FR-89, AC-95). No include row means <b>global</b>.</p>${
            matchingInline
              ? `
          <div class="divider" role="separator"></div>
          <div class="sub-head" style="margin-top:12px"><h3>Matching events</h3>
            <span class="chan-count">6 · read-only</span>
          </div>
          <div class="match-grid" aria-label="Matching events, derived from Applies to">
${matchingRows
  .map(
    ([name, status, next]) =>
      `            <div class="match"><span class="nm">${name}</span><span class="mt"><span class="badge${status === 'Active' ? ' ok' : ''}">${status}</span>${next}</span></div>`,
  )
  .join('\n')}
          </div>
          <p class="note" style="margin-top:10px">Derived from the <b>Applies to</b> at read time - no table, no refresh job. Read-only: matching is the scope, never a plan in force - 6 events match and 4 hold a frozen revision, and offering needs both the scope and a <b>ready</b> revision (FR-66, FR-76, FR-87).</p>`
              : ''
          }`,
  '',
  `<h2>Details</h2><span class="meta">the record and revision 8</span>`,
)}
${revisionsInTabs
  ? `      <div class="plan-tabs editor-tabs" role="tablist" aria-label="Schedule, content and revisions">
        <button role="tab" aria-selected="${String(slotsTab)}" aria-controls="pane-schedule" id="tab-schedule">Schedule<span class="n">${editorSlots.length}</span></button>
        <button role="tab" aria-selected="${String(varsTab)}" aria-controls="pane-vars" id="tab-vars">Content Variables<span class="n">${variables.count}</span></button>
        ${triggerContent ? `<button role="tab" aria-selected="${String(triggersTab)}" aria-controls="pane-triggers" id="tab-triggers">Triggers<span class="n">3</span></button>` : ''}
        <button role="tab" aria-selected="${String(revsTab)}" aria-controls="pane-revs" id="tab-revs">Revisions<span class="n">4</span></button>
      </div>
      <div class="panel-pane" id="pane-schedule" role="tabpanel" aria-labelledby="tab-schedule"${slotsTab ? '' : ' hidden'}>
${panel(
  '',
  '',
  `${slotMatrix(editorSlots, built)}
        <p class="note" style="margin-top:10px">${built ? builtScheduleNote : 'Every row above the hairline is one slot: the kind, the offset written in words against its anchor and the instant it resolves for Sunday Service - so <b>each occurrence</b> and <b>the event</b> read differently (FR-70, AC-96) - then one labelled line per channel the slot carries. A channel with no body and no inheritance is omitted, so three empty channels take no width; the whole line opens that channel\'s editor, so nothing expands in place, and <b>Inherits</b> means the slot sends the first slot of its kind\'s content (FR-68, FR-70, FR-76). The <b>Inbox</b> is the last line wherever the slot carries SMS, reading <b>from SMS</b> or <b>own · n screens</b>, because it inherits the slot\'s SMS body unless customised; a slot with no SMS body reads <b>no SMS body</b> (FR-70, FR-84). The church’s standard shape is a <b>preset</b> in <span class="mono">notification_defaults.slots</span>: create copies its five slots and the officer edits them, so there is no pattern record, no provenance and no re-take (FR-31, FR-56). <b>Change</b> is not a slot and has no row in the schedule: the revision carries its body, and the plan offers it as a trigger with what changed and a reason (FR-70, FR-95).'}</p>
${saveFootnote}`,
  '',
  '<span class="meta">4 of 20 slots · 3 kinds · 1 inherits</span><div class="right"><button class="btn small">Add a slot</button></div>',
)}
      </div>
      <div class="panel-pane" id="pane-vars" role="tabpanel" aria-labelledby="tab-vars"${varsTab ? '' : ' hidden'}>
${panel(
  '',
  '',
  `        <p class="body-tag">Sixteen body names, filtered by the kinds this revision carries - a variable is typed into the body as <span class="mono">{{name}}</span>, and nothing here inserts it.</p>
${variables.html}
        <div class="pager"><span class="pager-line">Showing 1–${variables.count} of ${variables.count} · 20 per page</span><span class="pager-verbs"><button class="btn small" disabled aria-disabled="true">Previous</button><button class="btn small" disabled aria-disabled="true">Next</button></span></div>
        <p class="note" style="margin:10px 0 0">A reference, not a control: the body keeps the <span class="mono">{{atoms}}</span> typed into it and nothing inserts one for you, so a name that is not on this list is refused <code>422 unknown_variable</code> at save (FR-88). <span class="mono">reminderNumber</span> and <span class="mono">reminderCount</span> resolve on a reminder body only; <span class="mono">{{flierUrl}}</span> is available to email’s plain-text alternative only and is not one of the sixteen; <span class="mono">image</span> left the node set - the flier is the image. The member atoms resolve per recipient at fan-out; every other atom is frozen into the document at send (FR-78, N-12).${triggerContent ? ' <span class="mono">mediaUrl</span> is the one trigger atom whose form follows the channel: absolute <span class="mono">https://</span> in email and SMS, host and path in the inbox and the USSD body.' : ''}</p>
${saveFootnote}`,
  '',
  '<span class="meta">16 names · 2 groups</span>',
)}
      </div>
${triggerContent ? `      <div class="panel-pane" id="pane-triggers" role="tabpanel" aria-labelledby="tab-triggers"${triggersTab ? '' : ' hidden'}>
${panel(
  '',
  '',
  triggerBlock(),
  '',
  '<span class="meta">3 trigger kinds · no schedule</span>',
)}
      </div>` : ''}
      <div class="panel-pane" id="pane-revs" role="tabpanel" aria-labelledby="tab-revs"${revsTab ? '' : ' hidden'}>
${panel(
  '',
  '',
  `${revisionGrid}
${saveFootnote}`,
  '',
  '<span class="meta">4 revisions · newest first</span><div class="right"><span class="meta">frozen by 4 plans</span></div>',
)}
      </div>`
  : panel(
  'Schedule & content',
  '4 of 20 slots · 3 kinds · 1 inherits',
  `          <div class="panel-tabs" role="tablist" aria-label="Schedule and content">
            <button class="panel-tab${slotsTab ? ' on' : ''}" role="tab" aria-selected="${slotsTab}" aria-controls="pane-slots" id="tab-slots">Slots<span class="n">${editorSlots.length}</span></button>
            <button class="panel-tab${slotsTab ? '' : ' on'}" role="tab" aria-selected="${!slotsTab}" aria-controls="pane-vars" id="tab-vars">Variables<span class="n">${variables.count}</span></button>
          </div>
          <div class="panel-pane" id="pane-slots" role="tabpanel" aria-labelledby="tab-slots"${slotsTab ? '' : ' hidden'}>
${slotMatrix(editorSlots, built)}
          <p class="note" style="margin-top:10px">${built ? builtScheduleNote : 'Every row above the hairline is one slot: the kind, the offset written in words against its anchor and the instant it resolves for Sunday Service - so <b>each occurrence</b> and <b>the event</b> read differently (FR-70, AC-96) - then one labelled line per channel the slot carries. A channel with no body and no inheritance is omitted, so three empty channels take no width; the whole line opens that channel\'s editor, so nothing expands in place, and <b>Inherits</b> means the slot sends the first slot of its kind\'s content (FR-68, FR-70, FR-76). The <b>Inbox</b> is the last line wherever the slot carries SMS, reading <b>from SMS</b> or <b>own · n screens</b>, because it inherits the slot\'s SMS body unless customised; a slot with no SMS body reads <b>no SMS body</b> (FR-70, FR-84). The church’s standard shape is a <b>preset</b> in <span class="mono">notification_defaults.slots</span>: create copies its five slots and the officer edits them, so there is no pattern record, no provenance and no re-take (FR-31, FR-56). <b>Change</b> is not a slot and has no row in the schedule: the revision carries its body, and the plan offers it as a trigger with what changed and a reason (FR-70, FR-95).'}</p>
          </div>
          <div class="panel-pane" id="pane-vars" role="tabpanel" aria-labelledby="tab-vars"${slotsTab ? ' hidden' : ''}>
            <p class="body-tag">Sixteen body names, filtered by the kinds this revision carries - a variable is typed into the body as <span class="mono">{{name}}</span>, and nothing here inserts it.</p>
${variables.html}
            <p class="note" style="margin:10px 0 0">A reference, not a control: the body keeps the <span class="mono">{{atoms}}</span> typed into it and nothing inserts one for you, so a name that is not on this list is refused <code>422 unknown_variable</code> at save (FR-88). <span class="mono">reminderNumber</span> and <span class="mono">reminderCount</span> resolve on a reminder body only; <span class="mono">{{flierUrl}}</span> is available to email’s plain-text alternative only and is not one of the sixteen; <span class="mono">image</span> left the node set - the flier is the image. The member atoms resolve per recipient at fan-out; every other atom is frozen into the document at send (FR-78, N-12).</p>
          </div>`,
  '',
  '<h2>Schedule & content</h2><span class="meta">4 of 20 slots · 3 kinds · 1 inherits</span><div class="right"><button class="btn small">Add a slot</button></div>',
)}
        </div>
        <div class="rail">
${matchingInline
  ? ''
  : `${panel(
      'Matching events',
      '6 · read-only',
      `${matchPreview(matchingRows)}
          <p class="note" style="margin:8px 0 0">Derived from the <b>Applies to</b> at read time - no table, no refresh job. <b>Matching is not in force</b>: 6 events match and 4 hold a frozen revision, and offering needs both the scope and a <b>ready</b> revision (FR-66, FR-76, FR-87).</p>`,
    )}
`}${revisionsInTabs ? '' : railDisclosure(
  'Revisions',
  `4 · r8 ${published ? 'ready' : 'draft'}`,
  `          <div class="rev-list">
${revisionRows}
          </div>${
            published
              ? `
          <div class="rev-sum">
            <div class="sum-head"><b>What changed since r7</b><span>frozen with r8</span></div>
            <div class="grp"><div class="cap">Applies to</div><p>Weekday Sunday — added</p></div>
            <div class="grp"><div class="cap">Schedule</div><p>Reminder, 2 days before each occurrence — added</p><p>Reminder messages now owned by the 2-day slot</p></div>
            <div class="grp"><div class="cap">Messages</div><p>Reminder, 1 day before each occurrence — message changed through the first Reminder</p></div>
            <div class="grp"><div class="cap">Why this revision?</div><p class="why">“Adds a reminder two days out so the message lands earlier, and narrows the template to weekday Sundays; the one-day reminder now follows the new slot.”</p></div>
          </div>`
              : ''
          }
          <p class="note" style="margin:8px 0 0">A save writes a draft <b>beside</b> the ready revision, which keeps serving until the draft is published. A template holds at most one draft: a second save before <b>Publish</b> overwrites ${
            published ? 'the draft' : 'r8'
          } in place at the same revision number. Every save carries the revision’s <span class="mono">If-Match</span> - a stale token answers <code>409 template_revision_stale</code>, an absent one <code>422 if_match_required</code> (FR-87).</p>`,
  'the 4 revisions',
  railOpen,
)}
${railDisclosure(
  'In force',
  '4 plans · 3 at r7',
  `          <div class="frozen-group">
            <div class="cap"><b>Frozen at r7</b><span>3 events</span></div>
            <div class="row"><button class="link">Sunday Service</button><span class="when">active · in force 18 Nov 2026</span></div>
            <div class="row"><button class="link">Youth Night</button><span class="when">active · in force 21 Nov 2026</span></div>
            <div class="row"><button class="link">Advent Retreat</button><span class="when">active · in force 24 Nov 2026</span></div>
          </div>
          <div class="frozen-group">
            <div class="cap"><b>Frozen at r6</b><span>1 event</span></div>
            <div class="row"><button class="link">Communion Week 2026</button><span class="when">active · in force 3 Nov 2026</span></div>
          </div>
          <p class="note" style="margin:8px 0 0">Grouped by the <b>ready</b> revision each plan froze, newest first. A plan keeps the ready revision it froze even ${
            published ? 'after r8 is published' : 'while r8 is a draft'
          }; <b>Revise</b> is what adopts r8 — its schedule differs from the frozen one, so Re-freeze does not apply — and it is offered on the plan status page. A template in force on no event reads <b>In force on no event</b>.</p>`,
  'the 4 plans in force',
  railOpen,
)}
        </div>
      </div>`;
};

/* The publish confirmation (FR-87 as amended 2026-12-15/16; the round's grill): what publishing does
   to the plans already in force, the list the server compiles at publish grouped by the three
   sections, and the officer's required reason. The reason is trimmed 1-500 and refused 422
   reason_required when blank, so the primary is drawn disabled on the empty field; the summary and
   the reason are frozen on the revision and read back on its Revisions row. Opened from a saved
   head, so no dirty mark is drawn behind it. */
const publishDialog = () => `      <div class="overlay page">
        <div class="dialog" style="width: 600px">
          <div class="dialog-head"><h2>Publish r8?</h2><button class="dialog-close" aria-label="Close">×</button></div>
          <div class="dialog-body">
            <p class="sub">Sunday announcement · r8 supersedes r7</p>
            <div class="msgbar"><span><b>Publishing affects new revisions and re-freezes.</b><br />4 plans keep their frozen revision until re-frozen or revised: 3 at r7, 1 at r6.</span></div>
            <div class="pub-head"><b>What changed since r7</b></div>
            <div class="pub-grid">
              <span class="cap">Applies to</span><span class="line">Weekday Sunday — added</span>
              <span class="cap">Schedule</span><span class="line">Reminder, 2 days before each occurrence — added</span>
              <span class="cap"></span><span class="line">Reminder messages now owned by the 2-day slot</span>
              <span class="cap">Messages</span><span class="line">Reminder, 1 day before each occurrence — message changed through the first Reminder</span>
            </div>
            <div class="field" style="margin-top:16px"><label for="why">Why this revision? — required</label>
              <textarea class="input ta" id="why" rows="3" placeholder="Why r8 is being published"></textarea>
              <div class="field-note"><span class="note">Stored with r8 and read back on its history row.</span><span class="counter">0/500</span></div>
            </div>
          </div>
          <div class="dialog-foot"><button class="btn">Cancel</button><button class="btn primary" disabled aria-disabled="true">Publish</button></div>
        </div>
      </div>`;

/* --------------------------------------------------------------------------------------------
 * 45 - the template create state as the build draws it (U1b-2 batch 1). The record and its
 * Applies to, then one **Schedule & content** section that carries only the folded note: slots and
 * matching events hang off the saved revision, so there is nothing to add before its first save. (Fliers
 * are plan-owned, FR-22/N-9, so the note names none.) No rail, no tab strip and no preset rows - those
 * arrive with the saved record.
 * ------------------------------------------------------------------------------------------ */
const templateCreate = () => `${head(
  'New template',
  'create · revision 1 is written as a draft · nothing is offered until Publish',
  `<button class="btn primary">Save draft</button>`,
  '<button class="link">← Notification templates</button> · new template',
)}
      <div class="editor-single">
${panel(
  'Details',
  'the record',
  `          <div class="form-grid">
            <div class="field span"><label>Name</label><div class="input">Convention announcement</div></div>
            <div class="field span"><label>Description</label><div class="input">Convention week run-up, every channel.</div></div>
          </div>`,
)}
${panel(
  'Applies to',
  '',
  `          <p class="app-empty">Global: no include row, so this template applies to every event. It never filters the event’s own audience.</p>`,
  '',
  `<h2>Applies to</h2><div class="right"><span class="chan-count">0 rows · global</span><button class="btn small">Add include</button><button class="btn small">Add except</button></div>`,
)}
${panel(
  'Schedule & content',
  'nothing to add before the first save',
  `          <div class="save-note">
            <span class="t">Save the draft first</span>
            <p>Slots and matching events hang off the saved revision, so there is nothing to add before its first save. Saving opens the record here, where its slots, their offsets and their content live (FR-76).</p>
          </div>`,
)}
      </div>`;

/* --------------------------------------------------------------------------------------------
 * The slot dialog - the full view a channel line opens. Since Grill 3 Q8(i) it is a **three-step
 * wizard on the reason editor's rail**: Message (the slot's inherit-or-own choice), Content (the four
 * channel tabs, landing on the channel whose line was clicked) and Preview (the slot's sample render
 * on AC-105's fixed labelled sample). Email, SMS and WhatsApp choose between the slot's own body and
 * the first slot of its kind; the inbox chooses between that slot's SMS body and its own USSD copy
 * (FR-70, FR-76; owner 2026-12-02). Nothing is edited inline on the page. The Message and Preview
 * panes are drawn in the markup; the captures land on Content because that is where the clicked
 * channel is (FR-76).
 * ------------------------------------------------------------------------------------------ */
const slotDialog = ({ row = 2, channel = 'whatsapp', mode = 'inherits', built = false } = {}) => {
  const slot = editorSlots[row];
  const inbox = channel === 'inbox';
  const inherits = mode === 'inherits';
  const ownerIndex = editorSlots.findIndex((candidate) => candidate.kind === slot.kind);
  const tabs = dialogTabs
    .map(
      (name) =>
        `              <button class="chip${name === channel ? ' active' : ''}">${channelLabel[name]}</button>`,
    )
    .join('\n');
  const body =
    channel === 'whatsapp'
      ? whatsappForm({ readonly: inherits })
      : channel === 'sms'
        ? smsForm(SMS_REMINDER)
        : channel === 'email'
          ? emailForm({
              subject: 'Reminder: {{eventName}} on {{eventDate}}',
              plain: 'You are reminded of Sunday Service on 6 Dec 2026 at 09:00, Main Hall.',
            })
          : built
            ? `            <div class="field"><label>Source · the slot’s SMS body</label><div class="sms-body">${SMS_REMINDER}</div>
              <p class="note" style="margin:0">The inbox reads the SMS body until you customise it.</p>
            </div>
            <p class="seg">${inboxScreens(SMS_REMINDER)} screen${inboxScreens(SMS_REMINDER) === 1 ? '' : 's'} · the inbox renders this body as a paginated USSD screen and writes the member’s readable copy.</p>
            <div class="palette"><button class="btn small" disabled aria-disabled="true">Customise</button></div>`
            : `            <div class="sub-head"><h3>Source · the slot’s SMS body</h3><span class="chan-count">${SMS_REMINDER.length} characters · ${inboxScreens(SMS_REMINDER)} of ${USSD_SCREEN_CAP} screens</span></div>
            <div class="sms-body">${SMS_REMINDER}</div>
            <p class="note" style="margin-top:8px">Read-only: the inbox renders this body as a paginated USSD screen and writes the member’s readable copy, so it needs no separate authoring unless it is customised. The counter is the screen count at ${USSD_CHARS_PER_SCREEN} characters per screen, capped at ${USSD_SCREEN_CAP}; the SMS dialog keeps its own characters and segments count. No signature or footer is injected (FR-57, FR-70, FR-84).</p>`;
  const cap = inbox
    ? 'the inbox is always a channel and inherits this slot’s SMS body'
    : `the first ${slot.kind} slot owns this kind’s content`;
  const choice = inbox
    ? ['Inherits SMS', 'Own inbox message']
    : [`Inherits the first ${slot.kind}`, 'Own message'];
  const note = inbox
    ? inherits
      ? 'The inbox sends this slot’s SMS body, read as a paginated USSD screen. <b>Own inbox message</b> copies the SMS text into a USSD body you can shorten, and the two then stand apart; Email, SMS and WhatsApp keep this slot’s own or inherited bodies.'
      : 'Own inbox message copies the SMS text into a USSD body for this slot; editing it leaves the SMS message unchanged, and Email, SMS and WhatsApp are unaffected.'
    : inherits
      ? `This slot carries no body of its own, so Email, SMS, WhatsApp and Inbox all send slot ${ownerIndex + 1}’s content and the body is read-only here. <b>Own message</b> gives this slot its own copy.`
      : `Own message applies to Email, SMS, WhatsApp and Inbox for this slot: it copies slot ${ownerIndex + 1}’s text, then stands alone, so editing it here never changes slot ${ownerIndex + 1}. The copy is written with the draft.`;

  return `      <div class="overlay page">
        <div class="dialog" style="width: 900px">
          <div class="dialog-head"><h2>${slot.kind} · slot ${row + 1}</h2><button class="dialog-close" aria-label="Close">×</button></div>
          <div class="wizard-body">
            <nav class="v-stepper" aria-label="Form steps">
              <div class="v-step done"><div class="bubble">${tick}</div><div class="v-label"><b>Message</b><span>${inherits ? (inbox ? 'inherits SMS' : `inherits slot ${ownerIndex + 1}`) : 'own message'}</span></div></div>
              <div class="v-connector" aria-hidden="true"></div>
              <div class="v-step current" aria-current="step"><div class="bubble">2</div><div class="v-label"><b>Content</b><span>four channels · ${channelLabel[channel]}</span></div></div>
              <div class="v-connector" aria-hidden="true"></div>
              <div class="v-step"><div class="bubble">3</div><div class="v-label"><b>Preview</b><span>the sample render</span></div></div>
            </nav>
            <div class="wizard-pane">
              <p class="dialog-context">${slot.when} · resolves to ${slot.resolves} for Sunday Service · opened from the ${channelLabel[channel]} line</p>
              <div class="ch-tabs">
${tabs}
              </div>
${body}
              <div class="step-pane" id="step-message" hidden>
                <div class="msg-choice">
                  <div class="cap2"><b>Message</b><span>${cap}</span></div>
                  <div class="choice-row">
                    <span class="radio${inherits ? ' on' : ''}"><span class="radio-mark"></span>${choice[0]}</span>
                    <span class="radio${inherits ? '' : ' on'}"><span class="radio-mark"></span>${choice[1]}</span>
                    <button class="btn small"${inherits ? ' disabled aria-disabled="true"' : ''}>Revert to inherited</button>
                  </div>
                  <p class="note">${note}</p>
                </div>
                <p class="note" style="margin:8px 0 0">The choice is the slot’s, not the channel’s: Email, SMS, WhatsApp and Inbox all follow it, and <b>Next</b> carries the four channel tabs to the bodies it decides (FR-70, FR-76).</p>
              </div>
              <div class="step-pane" id="step-preview" hidden>
                <div class="sample-head"><span class="lbl">Sample</span><span>Sunday Service · Sun 29 Nov 2026 · 09:00–11:00 · Auditorium</span><span class="who">writes nothing</span></div>
                <div class="sample-grid">
                  <div class="sample-cell"><div class="lbl">Email</div><div class="txt">You are reminded of Sunday Service on Sunday 29 November at 09:00, Auditorium.<span class="rec">Sample recipient</span></div></div>
                  <div class="sample-cell"><div class="lbl">SMS</div><div class="txt">${SMS_REMINDER}<span class="rec">Sample recipient · ${SMS_REMINDER.length} characters · ${smsSegments(SMS_REMINDER)} segment</span></div></div>
                  <div class="sample-cell"><div class="lbl">WhatsApp</div><div class="txt">service_reminder_v1 · Sunday Service · 2 · Grace Chapel<span class="rec">Sample recipient · approved template, parameters filled</span></div></div>
                  <div class="sample-cell"><div class="lbl">Inbox</div><div class="txt">${SMS_REMINDER}<span class="rec">Sample recipient · ${inboxScreens(SMS_REMINDER)} of ${USSD_SCREEN_CAP} screens at ${USSD_CHARS_PER_SCREEN} characters</span></div></div>
                </div>
                <p class="note" style="margin:8px 0 0">The slot’s sample render for the channels it carries, on a fixed labelled sample: it writes nothing, calls no provider and carries no member’s data (FR-78, AC-105).</p>
              </div>
            </div>
          </div>
          <div class="dialog-foot"><button class="btn">Cancel</button>${built ? '<button class="btn">Previous</button><button class="btn primary">Save</button>' : '<span class="spacer"></span><button class="btn" disabled aria-disabled="true">Previous</button><button class="btn primary">Next</button>'}</div>
        </div>
      </div>`;
};

/* --------------------------------------------------------------------------------------------
 * 39b - the Add-a-slot wizard, landed on its first step (owner 2026-12-04). The kind is chosen
 * with the slot and fixed once it is added; the anchor says whether the offset runs against the
 * whole event or against every occurrence; the five presets are the first choice, each named in
 * words and shown against Sunday Service, which is what the schedule row will read (FR-70, AC-96).
 * A later slot of a kind inherits the first one's content and may still own its own copy, so the
 * caption says so before Content offers the choice (FR-70). The rail, the bubbles and the foot are
 * the slot dialog's - a second stepper is drift.
 * ------------------------------------------------------------------------------------------ */
const addSlotDialog = () => `      <div class="overlay page">
        <div class="dialog" style="width: 900px">
          <div class="dialog-head"><h2>Add a slot</h2><button class="dialog-close" aria-label="Close">x</button></div>
          <div class="wizard-body">
            <nav class="v-stepper" aria-label="Form steps">
              <div class="v-step current" aria-current="step"><div class="bubble">1</div><div class="v-label"><b>Message</b><span>the kind and its offset</span></div></div>
              <div class="v-connector" aria-hidden="true"></div>
              <div class="v-step"><div class="bubble">2</div><div class="v-label"><b>Content</b><span>four channels</span></div></div>
              <div class="v-connector" aria-hidden="true"></div>
              <div class="v-step"><div class="bubble">3</div><div class="v-label"><b>Preview</b><span>the sample render</span></div></div>
            </nav>
            <div class="wizard-pane">
              <p class="dialog-context">A new slot on the Sunday announcement draft - its offset decides when it sends against its anchor, and the five presets are the first choice before anything is adjusted (FR-70, FR-76).</p>
              <div class="form-grid">
                <div class="field span"><label>Kind</label><div class="input" style="max-width:220px">Reminder</div></div>
                <div class="field span"><label>Anchor</label>
                  <div class="choice-row" style="margin-top:2px">
                    <span class="radio"><span class="radio-mark"></span>The event - once</span>
                    <span class="radio on"><span class="radio-mark"></span>Each occurrence - every time</span>
                  </div>
                </div>
              </div>
              <p class="note">The kind is picked with the slot and fixed once it is added - another kind is another slot. This is a later <b>Reminder</b> slot, so it inherits the first Reminder’s content unless you give it its own; <b>Content</b> offers that copy, and a copy stands alone (FR-70).</p>
              <div class="sub-head" style="margin:14px 0 6px"><h3>Start from a preset</h3><span class="chan-count">five common offsets - the chosen one is written below</span></div>
              <div class="preset-list">
                <div class="preset-row"><span class="radio-mark"></span><span class="words">At the event’s start</span><span class="res">once - 29 Nov 2026, 09:00</span></div>
                <div class="preset-row on"><span class="radio-mark"></span><span class="words"><b>1 hour</b> before each occurrence</span><span class="res">next Sun 6 Dec 2026, 08:00</span></div>
                <div class="preset-row"><span class="radio-mark"></span><span class="words"><b>1 day</b> before each occurrence</span><span class="res">next Sat 5 Dec 2026, 09:00</span></div>
                <div class="preset-row"><span class="radio-mark"></span><span class="words"><b>1 week</b> before each occurrence</span><span class="res">next Sun 29 Nov 2026, 09:00</span></div>
                <div class="preset-row"><span class="radio-mark"></span><span class="words"><b>30 minutes</b> after each occurrence</span><span class="res">next Sun 6 Dec 2026, 11:30</span></div>
              </div>
              <div class="sub-head" style="margin:14px 0 6px"><h3>Offset</h3><span class="chan-count">minutes, hours, days or weeks, within 14 days</span></div>
              <div class="offset-row">
                <span class="input num">1</span>
                <span class="input">hour ${chev}</span>
                <span class="input">before ${chev}</span>
                <span class="offset-words"><span class="off"><b>1 hour</b> before each occurrence</span><span class="res">resolves Sun 6 Dec 2026, 08:00 for Sunday Service</span></span>
              </div>
              <p class="note" style="margin-top:8px">A preset writes the anchor and both fields; the sentence is what the schedule row and every preview then read, so <b>the event</b> and <b>each occurrence</b> never read the same (AC-96). At the 20-slot cap and the 14-day bound these controls disable rather than let the save be refused (FR-70).</p>
            </div>
          </div>
          <div class="dialog-foot"><button class="btn">Cancel</button><span class="spacer"></span><button class="btn" disabled aria-disabled="true">Previous</button><button class="btn primary">Next</button></div>
        </div>
      </div>`;

/* --------------------------------------------------------------------------------------------
 * 42 - the Add target dialog over the template editor: the type is chosen first and then its value,
 * because the six types do not share one list. The Include rows behind it are what the same dialog
 * writes - one row per constraint, type first - and Tag is drawn disabled with its reason because
 * the tag catalogue has not landed (FR-88, FR-89, AC-95).
 * ------------------------------------------------------------------------------------------ */

/*
 * The set, with each state's shell. Notifications is the top-level section and its sidebar carries
 * the six pages (Plans added 2026-12-07); the plan page is an **Events route** (FR-49, AC-71, AC-92,
 * owner 2026-12-02), so 28, 31 and 44 draw the Events section, its **Events** item active, the event
 * as their breadcrumb and no Notifications sub-nav. 49 still draws the superseded
 * notifications-section backdrop. 30 and 32 are retired: their content lives in 44 (the Revise
 * confirmation) and 13 (the card).
 */

/* --------------------------------------------------------------------------------------------
 * The signed plan page and the change-notice composer (owner 2026-12-07).
 *
 * The 2026-12-03 AC-92 cut is retired: the owner restored the page the signatures carry — the four
 * per-channel cards with their switches, the Kind-and-slot row, the Instances / Deliveries / Change
 * notices tab strip, the Status column and the Event/Plan rail — and the three-step composer that
 * opens over the plain page for 31. `planInForceSuperseded` keeps 49's older backdrop; the two
 * bodies and their CSS are lifted verbatim from the signed 55 / 59 / 31 drawings so 28 and 31
 * re-render byte-identically.
 * ------------------------------------------------------------------------------------------ */
const signedPlanCss = `
      .mock-page { padding: 20px 26px 28px; }
      .mock-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 12px; }
      .mock-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .mock-title { margin: 3px 0 0; font-size: 28px; line-height: 36px; font-weight: 600; }
      .mock-meta { margin: 4px 0 0; color: var(--muted); font-size: 13px; }
      .mock-crumb { margin-bottom: 1px; font-size: 12.5px; color: var(--muted); }
      /* The plan page's second head line: the frozen-template link and the ownership line (FR-49). */
      .mock-head-note { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 6px; font-size: 12.5px; color: var(--muted); }
      .head-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .lock-banner { display: flex; align-items: center; gap: 10px; margin: 0 0 14px; padding: 9px 12px; border: 1px solid var(--control-line); border-radius: 6px; background: var(--field); font-size: 12.5px; color: var(--muted); }
      .lock-banner b { color: inherit; font-weight: 600; }
      .lock-banner .spacer { flex: 1; }
      /* A Fluent MessageBar: the re-freeze report, and the neutral "nothing to do" line. */
      .msgbar { display: flex; align-items: flex-start; gap: 10px; margin: 0 0 14px; padding: 9px 12px; border: 1px solid #b6d7f0; border-radius: 6px; background: #eff6fc; color: #0b4a7a; font-size: 12.5px; line-height: 18px; }
      .msgbar b { font-weight: 600; }
      .msgbar .spacer { flex: 1; }
      .plan-line { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 0 0 14px; }
      .plan-line .who { color: var(--muted); font-size: 12.5px; }
      .count { font-variant-numeric: tabular-nums; }
      .nw { white-space: nowrap; }
      /* The member overview's stat card, verbatim: 2px brand top border on a soft tint. */
      .tcards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
      .tcard { min-height: 91px; border: 1px solid var(--line); border-top: 2px solid var(--brand); border-radius: 8px; background: var(--brand-soft); padding: 10px 12px; }
      .tcard .label { font-size: 11px; color: var(--muted); }
      .tcard .value { margin-top: 4px; font-size: 20px; font-weight: 400; line-height: 24px; color: var(--ink); font-variant-numeric: tabular-nums; }
      .tcard .sub { margin-top: 1px; font-size: 10.5px; line-height: 13px; color: var(--muted); }
      .tcard.sent { border-top-color: #0f6cbd; background: #eff6fc; }
      .tcard.queued { border-top-color: #986f0b; background: #fdf6e7; }
      .tcard.failures { border-top-color: #c43501; background: #fdf3ef; }
      .tcard.failures .value { color: #c43501; }
      .tcard.skipped { border-top-color: #5c6a77; background: #f3f6f9; }
      .member-link { display: flex; flex-direction: column; gap: 1px; background: none; border: 0; padding: 0; text-align: left; font: inherit; color: inherit; cursor: pointer; }
      .member-link b { font-weight: 600; }
      .member-link small { color: var(--muted); font-size: 11px; }
      .link { color: var(--brand); cursor: pointer; }
      .member { display: flex; flex-direction: column; gap: 1px; }
      .member b { font-weight: 600; }
      .member small { color: var(--muted); font-size: 11px; }
      .auth-choices { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 6px; }
      .acc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px 14px; font-size: 12.5px; }
      .acc-grid span { display: flex; justify-content: space-between; gap: 6px; }
      .acc-grid b { font-weight: 600; }
      .filters .search { width: 172px; }
      .sub-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 16px 0 8px; }
      .sub-head h3 { margin: 0; font-size: 14px; font-weight: 600; }
      .slot-kind { display: inline-flex; align-items: center; gap: 6px; }
      .chan-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 14px; }
      .chan-grid.three { grid-template-columns: 1fr 1fr 1fr; }
      .chan-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
      .chan-count { color: var(--muted); font-size: 12px; }
      .stat-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 10px; }
      .stat .n { font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; line-height: 28px; }
      .stat .l { color: var(--muted); font-size: 11.5px; }
      .stat.failed .n { color: #c43501; }
      .filters { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; margin: 0 0 2px; padding: 0 0 10px; border-bottom: 1px solid var(--line); }
      .filters .chip { padding: 3px 9px; font-size: 11.5px; white-space: nowrap; }
      .filters .select-mini { white-space: nowrap; }
      .filters .search { width: 176px; flex: none; white-space: nowrap; overflow: hidden; }
      /* The Deliveries grid carries nine columns and an action inside the rail's neighbour, so it
         sets one size down from the shared table rhythm and pins its column widths. */
      .grid-table.dense { table-layout: fixed; }
      .grid-table.dense th, .grid-table.dense td { padding: 6px 8px; font-size: 11.5px; }
      .grid-table.dense th:last-child, .grid-table.dense td:last-child { text-align: right; padding-right: 10px; }
      .grid-table.dense td .btn.small { height: 24px; font-size: 11px; padding: 0 6px; }
      /* The destination is one token: never let it run into Created (owner 2026-12-02). */
      .grid-table.dense td.mono { white-space: nowrap; }
      .panel-head .right { display: flex; align-items: center; gap: 8px; margin-left: auto; }
      .cell-stack { display: flex; flex-direction: column; gap: 1px; }
      .cell-stack small { color: var(--muted); font-size: 10.5px; }
      .mail-body { border: 1px solid var(--control-line); border-radius: 6px; padding: 12px; background: var(--surface); }
      .mail-body h4 { margin: 0 0 6px; font-size: 15px; font-weight: 600; }
      .mail-body p { margin: 0 0 8px; font-size: 12.5px; line-height: 19px; }
      .mail-body .sig { margin: 0; color: var(--muted); font-size: 12px; }
      .wa { border: 1px solid var(--control-line); border-radius: 8px; padding: 10px; background: var(--field); }
      .wa .bubble { background: var(--surface); border-radius: 8px; padding: 8px 10px; font-size: 12.5px; line-height: 18px; }
      .wa .hdr { display: block; border-radius: 6px; border: 1px dashed var(--control-line); padding: 18px 10px; text-align: center; color: var(--muted); font-size: 11.5px; margin-bottom: 8px; }
      .params { margin: 8px 0 0; padding: 0; list-style: none; display: grid; gap: 3px; }
      .params li { font-size: 12px; color: var(--muted); }
      .params b { color: inherit; font-weight: 600; }
      .screen-lines { border: 1px solid var(--control-line); border-radius: 6px; background: #101112; color: #e8eaed; padding: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; line-height: 19px; white-space: pre-wrap; }
      .sms-body { border: 1px solid var(--control-line); border-radius: 6px; background: var(--field); padding: 9px 11px; font-size: 12px; line-height: 18px; }
      .seg { margin: 6px 0 0; color: var(--muted); font-size: 11.5px; font-variant-numeric: tabular-nums; }
      .excluded { display: flex; gap: 18px; flex-wrap: wrap; }
      .excluded .item { min-width: 96px; }
      .excluded .n { font-size: 20px; font-weight: 600; font-variant-numeric: tabular-nums; }
      .excluded .l { color: var(--muted); font-size: 11.5px; }
      .defer { width: 100%; border-collapse: collapse; font-size: 12.5px; }
      .defer th { text-align: left; font-weight: 600; font-size: 12px; color: var(--muted); padding: 0 0 6px; }
      .defer td { padding: 5px 0; border-top: 1px solid var(--control-line); }
      .defer td.num { text-align: right; font-variant-numeric: tabular-nums; }
      .ack { margin-top: 14px; }
      .ack .field label { font-weight: 600; }
      .ack .hint { color: var(--muted); font-size: 11.5px; margin-top: 4px; }
      .overlay { position: fixed; inset: 0; z-index: 100; background: rgba(20, 22, 24, 0.42); display: flex; align-items: center; justify-content: center; padding: 24px; }
      .overlay .dialog { width: 640px; max-width: 100%; }
      /* A full-page capture paints past the viewport, so a fixed overlay leaves the lower
         half of a long page undimmed. This variant anchors to the page instead. */
      .overlay.page { position: absolute; align-items: flex-start; padding-top: 96px; }
      .overlay.drawer-open { position: absolute; padding: 0; align-items: stretch; justify-content: flex-end; }
      .drawer { width: 700px; max-width: 100%; background: var(--surface); border-left: 1px solid var(--line); box-shadow: -14px 0 36px rgba(0,0,0,.18); display: flex; flex-direction: column; }
      .drawer-head { padding: 16px 18px 12px; border-bottom: 1px solid var(--line); }
      .drawer-head h2 { margin: 0; font-size: 18px; font-weight: 600; }
      .drawer-head .sub { margin-top: 3px; font-size: 12px; color: var(--muted); }
      .drawer-body { padding: 14px 18px; display: flex; flex-direction: column; gap: 12px; }
      .msg { border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; }
      .msg-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
      .msg-top b { font-size: 13px; }
      .msg-meta { margin-top: 2px; font-size: 11px; color: var(--muted); display: flex; align-items: center; gap: 8px; }
      .msg-body { margin: 8px 0 0; padding: 9px 10px; border-left: 2px solid var(--brand); background: var(--brand-soft); font-size: 12.5px; line-height: 1.5; }
      .msg .grid-table { margin-top: 8px; }
      .msg .grid-table th { font-size: 10.5px; }
      .checklist { display: flex; flex-direction: column; gap: 6px; margin: 10px 0 0; }
      .check { display: flex; gap: 8px; align-items: flex-start; font-size: 12.5px; line-height: 1.45; }
      .check .tick { color: #107c10; font-weight: 700; flex: none; }
      .warning { display: flex; gap: 8px; margin-top: 12px; padding: 9px 11px; border-radius: 6px; border: 1px solid #f0c8b4; background: #fdf3ef; color: #6b2a12; font-size: 12px; }
      /* The library ---------------------------------------------------------------------------- */
      .new-wrap { position: relative; }
      .new-menu { position: absolute; right: 0; top: 36px; z-index: 30; width: 246px; padding: 6px; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 12px 30px rgba(0,0,0,.16); }
      .new-menu button { display: block; width: 100%; padding: 7px 9px; border: 0; border-radius: 4px; background: transparent; font: inherit; font-size: 13px; text-align: left; color: var(--ink); }
      .new-menu .sub { display: block; margin-top: 1px; font-size: 11px; color: var(--muted); }
      .editor-grid { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 14px; align-items: start; }
      .rail { display: flex; flex-direction: column; gap: 14px; }
      .kind-chips { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .kind-chips .chip { border: 1px solid var(--line); background: var(--surface); }
      .kind-chips .chip.active { background: var(--field); border-color: var(--control-line); font-weight: 600; }
      .rt-toolbar { display: flex; align-items: center; gap: 2px; flex-wrap: wrap; padding: 5px 6px; border: 1px solid var(--control-line); border-bottom: 0; border-radius: 6px 6px 0 0; background: var(--field); }
      .rt-btn { min-width: 26px; height: 26px; display: inline-grid; place-items: center; padding: 0 5px; border: 0; border-radius: 4px; background: transparent; font: inherit; font-size: 12px; color: var(--ink-2); }
      .rt-btn.on { background: var(--surface); box-shadow: 0 0 0 1px var(--control-line); }
      .rt-sep { width: 1px; height: 18px; margin: 0 3px; background: var(--control-line); }
      .rt-body { min-height: 150px; padding: 12px 14px; border: 1px solid var(--control-line); border-radius: 0 0 6px 6px; background: var(--surface); font-size: 13px; line-height: 20px; }
      .rt-body h4 { margin: 0 0 6px; font-size: 15px; font-weight: 600; }
      .rt-body p { margin: 0 0 8px; }
      .plaintext { margin: 8px 0 0; padding: 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; line-height: 17px; white-space: pre-wrap; }
      .var-group { margin-top: 10px; }
      .var-group:first-child { margin-top: 0; }
      .var-group .cap { margin-bottom: 5px; font-size: 11px; color: var(--muted); }
      .palette { display: flex; flex-wrap: wrap; gap: 6px; }
      .var { padding: 2px 8px; border: 1px solid var(--line); border-radius: 999px; background: var(--field); font-size: 11.5px; color: var(--ink-2); }
      .rev-list { display: flex; flex-direction: column; }
      .rev { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 7px 0; border-top: 1px solid var(--hair); font-size: 12px; }
      .rev:first-child { border-top: 0; padding-top: 0; }
      .rev b { font-weight: 600; }
      .rev .who { color: var(--muted); font-size: 11px; white-space: nowrap; }
      .scope-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; }
      .thumb { width: 62px; height: 62px; flex: none; display: grid; place-items: center; border: 1px dashed var(--control-line); border-radius: 6px; background: var(--field); color: var(--muted); font-size: 10px; line-height: 12px; text-align: center; }
      .param-row { display: flex; align-items: center; gap: 10px; padding: 6px 0; border-top: 1px solid var(--hair); font-size: 12.5px; }
      .param-row:first-child { border-top: 0; }
      .param-row .grip { color: var(--muted); font-size: 12px; }
      .param-row .idx { width: 26px; color: var(--muted); font-variant-numeric: tabular-nums; }
      /* The preview's per-slot blocks ------------------------------------------------------------ */
      .pv { margin-bottom: 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); overflow: hidden; }
      .pv-head { display: flex; align-items: center; gap: 10px; padding: 7px 12px; border-bottom: 1px solid var(--line); background: var(--canvas); font-size: 12.5px; }
      .pv-head .pos { font-weight: 600; }
      .pv-head .when { margin-left: auto; color: var(--muted); font-size: 11.5px; }
      .pv-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }
      .pv-cell { min-height: 116px; padding: 10px 12px; border-left: 1px solid var(--hair); }
      .pv-cell:first-child { border-left: 0; }
      .pv-cell .lbl { margin-bottom: 6px; font-size: 11px; font-weight: 600; color: var(--muted); }
      .pv-cell .pv-text { font-size: 11.5px; line-height: 17px; color: var(--ink-2); }
      /* A link inside a cell or a crumb: no button chrome, the brand's colour. */
      button.link, .cell-link { background: none; border: 0; padding: 0; font: inherit; color: var(--brand); cursor: pointer; text-align: left; }
      .btn[disabled] { opacity: .48; cursor: default; }
      .plan-live { margin: -6px 0 14px; color: var(--muted); font-size: 12.5px; line-height: 18px; }
      .plan-live b { color: var(--ink-2); font-weight: 600; }
      /* A channel's effective number: what will actually send, under the count it resolves. */
      .stat .eff { margin-top: 2px; font-size: 11px; line-height: 14px; color: var(--ink-2); }
      .stat .eff b { font-weight: 600; }
      /* The Add control dialog's axis choice: three options, then that axis's own value (FR-90). */
      .axis-list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
      .axis-opt { display: flex; flex-direction: column; gap: 3px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); font: inherit; font-size: 12.5px; text-align: left; color: var(--ink); cursor: pointer; }
      .axis-opt b { font-weight: 600; }
      .axis-opt small { font-size: 10.5px; line-height: 14px; color: var(--muted); font-weight: 400; }
      .axis-opt.active { border-color: var(--brand); background: var(--brand-soft); }
      .body-tag { margin: 0 0 6px; font-size: 11px; color: var(--muted); }
      .chan-bodies { margin: 8px 0 0; }
      /* The picker's grouped rows: a group caption, then its records. */
      .grid-table tr.group th { padding: 9px 8px 5px; border-top: 1px solid var(--line); border-bottom: 0; background: var(--canvas); text-align: left; font-size: 11px; font-weight: 600; color: var(--muted); text-transform: none; }
      .grid-table tr.group:first-child th { border-top: 0; }
      .dialog .grid-table th, .dialog .grid-table td { padding: 5px 6px; font-size: 11.5px; }
      /* ------------------------------------------------------------------------------------------
         The template-first model. Additions only: a rule that already exists above is composed,
         never restyled, so a carried state keeps its bytes.
         ------------------------------------------------------------------------------------------ */
      .kpi-value.attention { color: #c43501; }
      /* The status line's identity: the plan revision, its frozen template and the instant it
         went in force, on one row above the numbers. */
      .status-id { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 0 0 4px; }
      .status-id .big { font-size: 15px; font-weight: 600; }
      .status-id .who { color: var(--muted); font-size: 12.5px; }
      /* A numbered step in the not-revised state's reason list. */
      .reasons { margin: 10px 0 0; padding: 0 0 0 18px; font-size: 12.5px; line-height: 19px; color: var(--ink-2); }
      .reasons li { margin-bottom: 4px; }
      /* Kinds above channels: the matrix of what the revision carries. */
      .matrix { width: 100%; border-collapse: collapse; font-size: 12.5px; }
      .matrix th { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--line); font-size: 11.5px; color: var(--muted); font-weight: 500; }
      .matrix td { padding: 6px 8px; border-bottom: 1px solid var(--hair); }
      .matrix tr:last-child td { border-bottom: 0; }
      .matrix td.mid, .matrix th.mid { text-align: center; }
      .matrix .yes { color: var(--ink); }
      .matrix .off { color: var(--muted); }
      .matrix tr.selected td { background: var(--brand-soft); }
      /* A scope chip row inside the editor's details. */
      .detail-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; }
      .detail-line b { font-weight: 600; }
      /* The editor's kind block: the chosen kind's channels, then that channel's form. */
      .kind-block { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--hair); }
      .kind-block:first-child { margin-top: 0; padding-top: 0; border-top: 0; }
      .kind-block > .cap { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
      .kind-block > .cap b { font-size: 13px; }
      .ch-tabs { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; margin-bottom: 10px; }
      .ch-tabs .chip { border: 1px solid var(--line); background: var(--surface); }
      .ch-tabs .chip.active { background: var(--field); border-color: var(--control-line); font-weight: 600; }
      .ch-tabs .chip .off { color: var(--muted); font-weight: 400; }
      /* The In force rail: grouped by the frozen revision the plan holds. */
      .frozen-group { padding: 7px 0; border-top: 1px solid var(--hair); }
      .frozen-group:first-child { border-top: 0; padding-top: 0; }
      .frozen-group .cap { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; font-size: 11.5px; color: var(--muted); }
      .frozen-group .cap b { color: var(--ink); font-size: 12px; font-weight: 600; }
      .frozen-group .row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 3px 0; font-size: 12px; }
      .frozen-group .row .when { color: var(--muted); font-size: 11px; white-space: nowrap; }
      .frozen-group .row .badge { font-size: 10.5px; }
      /* The change-notice dialog's per-channel bodies. */
      .notice-chan { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--hair); }
      .notice-chan:first-child { margin-top: 0; padding-top: 0; border-top: 0; }
      .notice-chan > .cap { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 6px; font-size: 12px; color: var(--muted); }
      .notice-chan > .cap b { color: var(--ink); font-size: 12.5px; font-weight: 600; }
      /* Applies to: a Divider above the block, then one compact row of capsule pills. Each pill is
         one object in two segments - the Include or Except word in a filled left segment, then the
         type and value - with the close control inside the right end, and the two verbs together
         beside the list (owner 2026-12-02; FR-88, FR-89, AC-95). The pills wrap; there is no
         shadow beyond the surface's own. */
      .divider { height: 1px; margin: 14px 0 0; background: var(--line); }
      .applies-verbs { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .app-list { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
      .app-pill { display: inline-flex; align-items: stretch; min-height: 28px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); overflow: hidden; }
      .app-pill .seg { display: inline-flex; align-items: center; padding: 0 10px; border-right: 1px solid var(--line); background: var(--field); color: var(--muted); font-size: 11px; font-weight: 600; white-space: nowrap; }
      .app-pill.include .seg { border-right-color: color-mix(in srgb, var(--brand) 24%, var(--surface)); background: var(--brand-soft); color: var(--brand); }
      .app-pill .txt { display: inline-flex; align-items: center; gap: 6px; padding: 0 2px 0 11px; font-size: 12.5px; white-space: nowrap; }
      .app-pill .txt .type { color: var(--muted); font-size: 11.5px; }
      .app-pill .txt .dot { color: var(--muted); font-size: 11px; }
      .app-pill .txt .val { color: var(--ink); }
      .app-pill .rm { display: inline-grid; place-items: center; width: 26px; align-self: stretch; margin: 0; padding: 0; border: 0; background: none; color: var(--muted); font: inherit; font-size: 15px; line-height: 1; cursor: pointer; }
      .app-pill .rm:hover { color: var(--ink); }
      .app-empty { margin: 4px 0 0; font-size: 12.5px; color: var(--muted); }
      /* The retry selection: a Fluent checkbox column, drawn at the row's start. Only a retryable
         failed row carries one; a terminal row has no checkbox and no retry (FR-53). */
      .sel-cell { width: 30px; padding-right: 2px !important; }
      .cbox { display: inline-grid; place-items: center; width: 16px; height: 16px; border: 1px solid var(--control-line); border-radius: 4px; background: var(--surface); color: transparent; vertical-align: middle; }
      .cbox.on { border-color: var(--brand-bg); background: var(--brand-bg); color: #fff; }
      /* Schedule & content: one row per slot, drawn as three columns - the kind, the schedule with
         its resolved instant, then every channel the slot carries as its own labelled line. A
         channel that carries nothing is omitted, so three empty channels no longer hold three blank
         columns; the inbox is the last line wherever the slot carries SMS (FR-76, owner
         2026-12-02). The line is the link and opens the dialog on that channel. */
      .slot-grid { display: flex; flex-direction: column; }
      .slot-head, .slot-main { display: grid; grid-template-columns: 116px 224px minmax(0, 1fr); gap: 14px; }
      .slot-head { padding: 0 0 5px; border-bottom: 1px solid var(--line); font-size: 12px; color: var(--ink-2); }
      .slot-row { padding: 10px 0; border-bottom: 1px solid var(--hair); }
      .slot-row:last-child { border-bottom: 0; padding-bottom: 2px; }
      .slot-main { align-items: start; }
      /* The kind keeps its own column; the grip sits beside it. */
      .slot-kind { display: flex; align-items: flex-start; gap: 8px; font-size: 12.5px; font-weight: 600; line-height: 17px; }
      .slot-kind .grip { flex: none; color: var(--muted); font-size: 12px; line-height: 1; }
      /* The schedule: the offset in words is what the officer scans, so it keeps its weight and the
         resolved instant sits muted beneath it as a consequence (owner, 2026-12-02; AC-96). */
      .slot-when .off { font-size: 13.5px; line-height: 19px; font-weight: 600; color: var(--ink-2); }
      .slot-when .off b { font-weight: 700; color: var(--ink); }
      .slot-when .res { margin-top: 2px; font-size: 12px; line-height: 16px; color: var(--muted); }
      /* The content column: one line per channel, a fixed right-aligned label gutter then the
         snippet or the inheritance, the whole line the link. */
      .slot-content { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
      .slot-line { display: grid; grid-template-columns: 68px minmax(0, 1fr); gap: 10px; align-items: baseline; width: 100%; padding: 0; border: 0; background: none; font: inherit; font-size: 11.5px; line-height: 15px; text-align: left; color: var(--brand); cursor: pointer; }
      .slot-line .lbl { text-align: right; color: var(--muted); font-size: 11px; font-weight: 600; }
      .slot-line .val { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .slot-line .val.inh { display: inline; color: var(--muted); text-decoration: underline dotted; text-underline-offset: 2px; }
      .slot-line .val.none { color: var(--muted); }
      .slot-needs { font-size: 11.5px; line-height: 15px; font-weight: 600; color: #c43501; }
      .cell { min-width: 0; font-size: 11.5px; line-height: 15px; }
      .snip { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; width: 100%; padding: 0; border: 0; background: none; font: inherit; line-height: inherit; text-align: left; color: var(--brand); cursor: pointer; }
      .inh { display: block; padding: 0; border: 0; background: none; font: inherit; line-height: inherit; text-align: left; color: var(--muted); text-decoration: underline dotted; text-underline-offset: 2px; cursor: pointer; }
      .inh .src { display: block; margin-top: 1px; font-size: 10.5px; text-decoration: none; }
      .inh.inline { display: inline; font-size: 11.5px; }
      .none { color: var(--muted); }
      /* The slot dialog: the Inherits / Own choice sits above the channel tabs because it decides
         whose content the editor is editing (FR-70, owner 2026-12-02). */
      .msg-choice { padding: 9px 11px; border: 1px solid var(--control-line); border-radius: 6px; background: var(--field); }
      .msg-choice .cap2 { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; font-size: 11.5px; color: var(--muted); }
      .msg-choice .cap2 b { color: var(--ink-2); font-weight: 600; font-size: 12px; }
      .choice-row { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-top: 5px; }
      .msg-choice .note { margin: 6px 0 0; }
      .radio { display: inline-flex; align-items: center; gap: 7px; font-size: 12.5px; line-height: 20px; color: var(--ink); }
      .radio-mark { width: 16px; height: 16px; flex-shrink: 0; display: inline-grid; place-items: center; border: 1px solid var(--control-line); border-radius: 50%; background: var(--surface); }
      .radio.on .radio-mark { border-color: var(--brand); }
      .radio.on .radio-mark::after { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--brand); }
      .dialog .gapless { margin: 0; }
      .caption-line { margin-top: 6px; font-size: 12.5px; color: var(--ink-2); }
      /* The Add target dialog: the type column first, then that type's own value list. */
      .dialog .picker-body { border: 1px solid var(--control-line); border-radius: 6px; overflow: hidden; }
      .dialog .type-list { padding: 7px; }
      .dialog .value-list { min-height: 216px; }
      .picker-body { display: grid; grid-template-columns: 176px minmax(0, 1fr); }
      .type-list { border-right: 1px solid var(--line); padding: 6px; display: flex; flex-direction: column; gap: 1px; }
      .type-opt { display: block; width: 100%; padding: 6px 8px; border: 0; border-radius: 4px; background: transparent; font: inherit; font-size: 12.5px; text-align: left; color: var(--ink); }
      .type-opt.active { background: var(--field); font-weight: 600; }
      .type-opt:disabled { color: var(--muted); }
      .type-opt small { display: block; margin-top: 1px; font-size: 10.5px; line-height: 13px; color: var(--muted); font-weight: 400; }
      .value-list { padding: 8px 10px; }
      .value-list .cap2 { margin-bottom: 4px; font-size: 11px; color: var(--muted); }
      .value-opt { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 6px 6px; border-radius: 4px; font-size: 12.5px; }
      .value-opt:hover { background: var(--field); }
      .value-opt .count { color: var(--muted); font-size: 11px; white-space: nowrap; }
      .value-opt.selected { background: var(--brand-soft); font-weight: 600; }
      .value-opt .pick { color: var(--brand); }
      /* The matching-events preview: a read-only list in the rail, beside the form, never a step. */
      .aside-cap { margin: 0 0 4px; font-size: 10.5px; color: var(--muted); }
      .match-list { display: flex; flex-direction: column; }
      .match { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 5px 0; border-top: 1px solid var(--hair); font-size: 12px; }
      .match:first-child { border-top: 0; padding-top: 0; }
      .match .nm { color: var(--ink); }
      .match .mt { display: flex; align-items: baseline; gap: 6px; color: var(--muted); font-size: 11px; white-space: nowrap; }
      /* A slot's offset in words, with the instant it resolves beneath (FR-70, AC-96). */
      .slot-words b { font-weight: 600; }
      .slot-words small { display: block; margin-top: 1px; color: var(--muted); font-size: 11px; }
      /* ------------------------------------------------------------------------------------------
         The 2026-12-03 amendment: the plan page's rail, the Deliveries status select and the
         template editor's slot-less change body (FR-32, FR-70, FR-95, AC-50, AC-92).
         ------------------------------------------------------------------------------------------ */
      /* The plan page's two columns: the plan line, the controls, the instances and the deliveries on
         the left; the KPI counts, the per-channel recipients and the one-line history on the right
         (AC-92). There is no Frozen-pair panel: those facts are on the plan line. */
      .plan-grid { display: grid; grid-template-columns: minmax(0, 1fr) 330px; gap: 14px; align-items: start; }
      .plan-grid > .col { min-width: 0; }
      .plan-grid .panel { margin-bottom: 14px; }
      .rail-kpis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; }
      .rail-kpis .kpi { min-height: 86px; padding: 9px 10px; }
      .rail-kpis .kpi-value { font-size: 22px; }
      .rail .stat-row { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .rail .stat .n { font-size: 18px; line-height: 24px; }
      /* History is a one-line disclosure in the rail - "3 earlier revisions" - not a third state
         and not a panel (N-12, AC-92). */
      .history-line { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 13px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); font-size: 12.5px; }
      .history-line .hl-title { font-weight: 600; }
      .history-line .hl-note { margin-left: 8px; color: var(--muted); font-size: 11.5px; }
      /* The Deliveries status control is a select, not a chip row: its derived Retryable failures
         option carries the count in its own label (FR-32, AC-50). */
      .dd { position: relative; }
      .dd-trigger { height: 28px; display: inline-flex; align-items: center; gap: 8px; padding: 0 8px 0 10px; border: 1px solid var(--control-line); border-radius: 4px; background: var(--surface); font: inherit; font-size: 12px; color: var(--ink); white-space: nowrap; cursor: pointer; }
      .dd-trigger .chev { color: var(--muted); }
      .dd-list { position: absolute; z-index: 30; top: 33px; left: 0; min-width: 210px; padding: 4px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); box-shadow: 0 10px 24px rgba(0,0,0,.18); }
      .dd-opt { padding: 5px 8px; border-radius: 4px; font-size: 12.5px; color: var(--ink); white-space: nowrap; }
      .dd-opt.sel { background: var(--field); font-weight: 600; }
      /* The template editor's change body: the revision's own content, drawn beside the slot list and
         never as a slot (FR-70, FR-95). */
      .change-sep { display: flex; align-items: center; gap: 10px; margin: 14px 0 6px; font-size: 11px; font-weight: 600; color: var(--muted); }
      .change-sep::after { content: ""; flex: 1; height: 1px; background: var(--line); }
      .change-grid { padding: 4px 0 2px; }
      .change-grid .slot-kind { color: var(--ink-2); }
      /* The preview dialog: a summary line, then its twelve compact blocks. */
      .pv-summary { display: flex; flex-wrap: wrap; gap: 3px 14px; padding: 7px 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); font-size: 11.5px; color: var(--ink-2); }
      .pv-summary b { font-weight: 600; color: var(--ink); }
      .pv.compact { margin-bottom: 7px; }
      .pv.compact .pv-cell { min-height: 0; padding: 6px 9px; }
      .pv.compact .pv-head { padding: 5px 10px; }

      /* Send controls as channel cards, the tab strip, and numeric alignment for the instance grid. */
      .chan-cards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
      .chan-card { border: 1px solid var(--line); border-top: 2px solid var(--brand); border-radius: 8px; background: var(--surface); padding: 10px 12px; }
      .chan-card.off { border-top-color: #5c6a77; background: var(--field); }
      .chan-card h3 { margin: 0; font-size: 12.5px; font-weight: 600; display: flex; align-items: center; gap: 6px; }
      .chan-card .n { margin-top: 4px; font-size: 20px; line-height: 24px; font-variant-numeric: tabular-nums; }
      .chan-card .l { font-size: 11px; color: var(--muted); line-height: 14px; }
      .chan-card .row { margin-top: 8px; }
      .chan-card .row .link-btn { width: auto; }
      .plan-tabs { display: flex; gap: 2px; margin: 0 0 12px; border-bottom: 1px solid var(--line); }
      .plan-tabs button { border: 0; background: none; padding: 8px 12px; font: inherit; font-size: 13px; color: var(--muted); cursor: pointer; border-bottom: 2px solid transparent; }
      .plan-tabs button[aria-selected='true'] { color: var(--ink); border-bottom-color: var(--brand); font-weight: 600; }
      .grid-table th.num, .grid-table td.num { text-align: right; font-variant-numeric: tabular-nums; }
      .grid-table td .link-btn { white-space: nowrap; }
    
      /* The member grid's status chip, and the action cell's right edge. */
      .grid-status { display: inline-flex; align-items: center; height: 18px; padding: 0 7px; border-radius: 999px; background: var(--field); color: var(--ink-2); font-size: 11px; }
      .grid-status.cancelled { color: var(--muted); }
      .grid-table td.action { text-align: right; }
      .grid-table td.action .link { white-space: nowrap; }
    
      /* Send controls sit on the page, not inside a panel; the kind axis has its own strip. */
      .send-head { display: flex; align-items: center; gap: 10px; margin: 2px 0 8px; }
      .send-head h2 { margin: 0; font-size: 14px; font-weight: 600; }
      .send-head .spacer { flex: 1; }
    
      /* The members grid's row actions: a bare 26 px kebab at the row's right edge, and its popup. */
      .row-kebab { width: 26px; height: 26px; border: 0; border-radius: 4px; background: transparent; color: var(--muted); }
      .grid-table td.action { position: relative; text-align: right; padding-left: 0; }
      .row-menu { position: absolute; right: 0; top: 32px; z-index: 5; min-width: 188px; padding: 4px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); box-shadow: 0 8px 20px rgba(0, 0, 0, 0.18); text-align: left; }
      .row-menu button { display: block; width: 100%; padding: 7px 10px; border: 0; border-radius: 4px; background: none; font: inherit; font-size: 12.5px; color: var(--ink); text-align: left; cursor: pointer; }
      .row-menu button:hover { background: var(--field); }
    
      /* The kind and slot controls: one list, one Add, beside the channel cards. */
      .ctrl-row { display: flex; align-items: center; gap: 10px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--line); font-size: 12.5px; color: var(--muted); }
      .ctrl-row .spacer { flex: 1; }
    
      /* The channel cards carry a switch: on sends, off is a suppression with its own note. */
      .switch-row { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
      .switch-row .switch-label { font-size: 11.5px; color: var(--muted); }
    
      /* The plan-cancel confirmation, drawn over the plan page (FR-18, AC-92). */
      .dialog-scrim { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.4); z-index: 40; }
      .dialog { position: fixed; z-index: 41; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 520px; max-width: calc(100vw - 32px); background: var(--surface); border-radius: 8px; box-shadow: 0 25px 50px rgba(0, 0, 0, 0.25); padding: 20px 24px 16px; }
      .dialog h2 { margin: 0 0 6px; font-size: 20px; line-height: 26px; font-weight: 600; }
      .dialog .sub { margin: 0 0 12px; font-size: 12.5px; color: var(--muted); }
      .dialog label { display: block; margin: 10px 0 4px; font-size: 12.5px; font-weight: 600; }
      .dialog textarea { width: 100%; min-height: 74px; resize: vertical; border: 1px solid var(--control-line); border-radius: 4px; padding: 8px 10px; font: inherit; font-size: 12.5px; background: var(--field); color: var(--ink); }
      .dialog .hint { margin: 4px 0 0; font-size: 11.5px; color: var(--muted); }
      .dialog .count { margin: 12px 0 0; padding: 9px 11px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); font-size: 12.5px; color: var(--ink-2); }
      .dialog .count b { font-weight: 600; color: var(--ink); }
      .dialog .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }
      .dialog .actions .btn.primary { background: var(--brand); border-color: var(--brand); color: #fff; }
    ` + `

      .rail-prompt { position: relative; }
      .date-note { text-decoration: underline dotted; text-underline-offset: 2px; }
      .date-chev { position: absolute; left: 293px; top: 0.5px; margin: 0; line-height: 0; }
      .rail-date-menu { position: absolute; left: 76px; top: 22px; z-index: 6; display: flex; align-items: center; height: 34px; width: 232px; padding: 0 8px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18); font-size: 12.5px; line-height: 16px; white-space: nowrap; }
      .rail-date-menu .dot { position: relative; left: -0.1px; margin: 0 6px; color: var(--muted); }
`;

const signedPlainCss = `
      .mock-page { padding: 20px 26px 28px; }
      .mock-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 12px; }
      .mock-title-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      .mock-title { margin: 3px 0 0; font-size: 28px; line-height: 36px; font-weight: 600; }
      .mock-meta { margin: 4px 0 0; color: var(--muted); font-size: 13px; }
      .mock-crumb { margin-bottom: 1px; font-size: 12.5px; color: var(--muted); }
      /* The plan page's second head line: the frozen-template link and the ownership line (FR-49). */
      .mock-head-note { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: 6px; font-size: 12.5px; color: var(--muted); }
      .head-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .lock-banner { display: flex; align-items: center; gap: 10px; margin: 0 0 14px; padding: 9px 12px; border: 1px solid var(--control-line); border-radius: 6px; background: var(--field); font-size: 12.5px; color: var(--muted); }
      .lock-banner b { color: inherit; font-weight: 600; }
      .lock-banner .spacer { flex: 1; }
      /* A Fluent MessageBar: the re-freeze report, and the neutral "nothing to do" line. */
      .msgbar { display: flex; align-items: flex-start; gap: 10px; margin: 0 0 14px; padding: 9px 12px; border: 1px solid #b6d7f0; border-radius: 6px; background: #eff6fc; color: #0b4a7a; font-size: 12.5px; line-height: 18px; }
      .msgbar b { font-weight: 600; }
      .msgbar .spacer { flex: 1; }
      .foot-hint { color: var(--muted); font-size: 11.5px; }
      .plan-line { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 0 0 14px; }
      .plan-line .who { color: var(--muted); font-size: 12.5px; }
      .count { font-variant-numeric: tabular-nums; }
      .nw { white-space: nowrap; }
      /* The member overview's stat card, verbatim: 2px brand top border on a soft tint. */
      .tcards { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; margin-bottom: 14px; }
      .tcard { min-height: 91px; border: 1px solid var(--line); border-top: 2px solid var(--brand); border-radius: 8px; background: var(--brand-soft); padding: 10px 12px; }
      .tcard .label { font-size: 11px; color: var(--muted); }
      .tcard .value { margin-top: 4px; font-size: 20px; font-weight: 400; line-height: 24px; color: var(--ink); font-variant-numeric: tabular-nums; }
      .tcard .sub { margin-top: 1px; font-size: 10.5px; line-height: 13px; color: var(--muted); }
      .tcard.sent { border-top-color: #0f6cbd; background: #eff6fc; }
      .tcard.queued { border-top-color: #986f0b; background: #fdf6e7; }
      .tcard.failures { border-top-color: #c43501; background: #fdf3ef; }
      .tcard.failures .value { color: #c43501; }
      .tcard.skipped { border-top-color: #5c6a77; background: #f3f6f9; }
      .member-link { display: flex; flex-direction: column; gap: 1px; background: none; border: 0; padding: 0; text-align: left; font: inherit; color: inherit; cursor: pointer; }
      .member-link b { font-weight: 600; }
      .member-link small { color: var(--muted); font-size: 11px; }
      .link { color: var(--brand); cursor: pointer; }
      .member { display: flex; flex-direction: column; gap: 1px; }
      .member b { font-weight: 600; }
      .member small { color: var(--muted); font-size: 11px; }
      .auth-choices { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 6px; }
      .acc-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px 14px; font-size: 12.5px; }
      .acc-grid span { display: flex; justify-content: space-between; gap: 6px; }
      .acc-grid b { font-weight: 600; }
      .filters .search { width: 172px; }
      .sub-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 16px 0 8px; }
      .sub-head h3 { margin: 0; font-size: 14px; font-weight: 600; }
      .slot-kind { display: inline-flex; align-items: center; gap: 6px; }
      .chan-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 14px; }
      .chan-grid.three { grid-template-columns: 1fr 1fr 1fr; }
      .chan-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
      .chan-count { color: var(--muted); font-size: 12px; }
      .stat-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 10px; }
      .stat .n { font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; line-height: 28px; }
      .stat .l { color: var(--muted); font-size: 11.5px; }
      .stat.failed .n { color: #c43501; }
      .filters { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; margin: 0 0 2px; padding: 0 0 10px; border-bottom: 1px solid var(--line); }
      .filters .chip { padding: 3px 9px; font-size: 11.5px; white-space: nowrap; }
      .filters .select-mini { white-space: nowrap; }
      .filters .search { width: 176px; flex: none; white-space: nowrap; overflow: hidden; }
      /* The Deliveries grid carries nine columns and an action inside the rail's neighbour, so it
         sets one size down from the shared table rhythm and pins its column widths. */
      .grid-table.dense { table-layout: fixed; }
      .grid-table.dense th, .grid-table.dense td { padding: 6px 8px; font-size: 11.5px; }
      .grid-table.dense th:last-child, .grid-table.dense td:last-child { text-align: right; padding-right: 10px; }
      .grid-table.dense td .btn.small { height: 24px; font-size: 11px; padding: 0 6px; }
      /* The destination is one token: never let it run into Created (owner 2026-12-02). */
      .grid-table.dense td.mono { white-space: nowrap; }
      .panel-head .right { display: flex; align-items: center; gap: 8px; margin-left: auto; }
      .cell-stack { display: flex; flex-direction: column; gap: 1px; }
      .cell-stack small { color: var(--muted); font-size: 10.5px; }
      /* The embedded plan's status chip and row action, copied from the plan page base (AC-92). */
      .grid-status { display: inline-flex; align-items: center; height: 18px; padding: 0 7px; border-radius: 999px; background: var(--field); color: var(--ink-2); font-size: 11px; }
      .grid-status.cancelled { color: var(--muted); }
      .grid-table td.action { position: relative; text-align: right; padding-left: 0; }
      .grid-table td.action .link { white-space: nowrap; }
      .row-kebab { width: 26px; height: 26px; border: 0; border-radius: 4px; background: transparent; color: var(--muted); }
      .row-menu { position: absolute; right: 0; top: 32px; z-index: 5; min-width: 188px; padding: 4px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); box-shadow: 0 8px 20px rgba(0, 0, 0, 0.18); text-align: left; }
      .row-menu button { display: block; width: 100%; padding: 7px 10px; border: 0; border-radius: 4px; background: none; font: inherit; font-size: 12.5px; color: var(--ink); text-align: left; cursor: pointer; }
      .row-menu button:hover { background: var(--field); }
      .mail-body { border: 1px solid var(--control-line); border-radius: 6px; padding: 12px; background: var(--surface); }
      .mail-body h4 { margin: 0 0 6px; font-size: 15px; font-weight: 600; }
      .mail-body p { margin: 0 0 8px; font-size: 12.5px; line-height: 19px; }
      .mail-body .sig { margin: 0; color: var(--muted); font-size: 12px; }
      .wa { border: 1px solid var(--control-line); border-radius: 8px; padding: 10px; background: var(--field); }
      .wa .bubble { background: var(--surface); border-radius: 8px; padding: 8px 10px; font-size: 12.5px; line-height: 18px; }
      .wa .hdr { display: block; border-radius: 6px; border: 1px dashed var(--control-line); padding: 18px 10px; text-align: center; color: var(--muted); font-size: 11.5px; margin-bottom: 8px; }
      .params { margin: 8px 0 0; padding: 0; list-style: none; display: grid; gap: 3px; }
      .params li { font-size: 12px; color: var(--muted); }
      .params b { color: inherit; font-weight: 600; }
      .screen-lines { border: 1px solid var(--control-line); border-radius: 6px; background: #101112; color: #e8eaed; padding: 12px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; line-height: 19px; white-space: pre-wrap; }
      .sms-body { border: 1px solid var(--control-line); border-radius: 6px; background: var(--field); padding: 9px 11px; font-size: 12px; line-height: 18px; }
      .seg { margin: 6px 0 0; color: var(--muted); font-size: 11.5px; font-variant-numeric: tabular-nums; }
      .excluded { display: flex; gap: 18px; flex-wrap: wrap; }
      .excluded .item { min-width: 96px; }
      .excluded .n { font-size: 20px; font-weight: 600; font-variant-numeric: tabular-nums; }
      .excluded .l { color: var(--muted); font-size: 11.5px; }
      .defer { width: 100%; border-collapse: collapse; font-size: 12.5px; }
      .defer th { text-align: left; font-weight: 600; font-size: 12px; color: var(--muted); padding: 0 0 6px; }
      .defer td { padding: 5px 0; border-top: 1px solid var(--control-line); }
      .defer td.num { text-align: right; font-variant-numeric: tabular-nums; }
      .ack { margin-top: 14px; }
      .ack .field label { font-weight: 600; }
      .ack .hint { color: var(--muted); font-size: 11.5px; margin-top: 4px; }
      .overlay { position: fixed; inset: 0; z-index: 100; background: rgba(20, 22, 24, 0.42); display: flex; align-items: center; justify-content: center; padding: 24px; }
      .overlay .dialog { width: 640px; max-width: 100%; }
      /* A full-page capture paints past the viewport, so a fixed overlay leaves the lower
         half of a long page undimmed. This variant anchors to the page instead. */
      .overlay.page { position: absolute; align-items: flex-start; padding-top: 96px; }
      .overlay.drawer-open { position: absolute; padding: 0; align-items: stretch; justify-content: flex-end; }
      .drawer { width: 700px; max-width: 100%; background: var(--surface); border-left: 1px solid var(--line); box-shadow: -14px 0 36px rgba(0,0,0,.18); display: flex; flex-direction: column; }
      .drawer-head { padding: 16px 18px 12px; border-bottom: 1px solid var(--line); }
      .drawer-head h2 { margin: 0; font-size: 18px; font-weight: 600; }
      .drawer-head .sub { margin-top: 3px; font-size: 12px; color: var(--muted); }
      .drawer-body { padding: 14px 18px; display: flex; flex-direction: column; gap: 12px; }
      .msg { border: 1px solid var(--line); border-radius: 8px; padding: 10px 12px; }
      .msg-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
      .msg-top b { font-size: 13px; }
      .msg-meta { margin-top: 2px; font-size: 11px; color: var(--muted); display: flex; align-items: center; gap: 8px; }
      .msg-body { margin: 8px 0 0; padding: 9px 10px; border-left: 2px solid var(--brand); background: var(--brand-soft); font-size: 12.5px; line-height: 1.5; }
      .msg .grid-table { margin-top: 8px; }
      .msg .grid-table th { font-size: 10.5px; }
      .checklist { display: flex; flex-direction: column; gap: 6px; margin: 10px 0 0; }
      .check { display: flex; gap: 8px; align-items: flex-start; font-size: 12.5px; line-height: 1.45; }
      .check .tick { color: #107c10; font-weight: 700; flex: none; }
      .warning { display: flex; gap: 8px; margin-top: 12px; padding: 9px 11px; border-radius: 6px; border: 1px solid #f0c8b4; background: #fdf3ef; color: #6b2a12; font-size: 12px; }
      /* The library ---------------------------------------------------------------------------- */
      .new-wrap { position: relative; }
      .new-menu { position: absolute; right: 0; top: 36px; z-index: 30; width: 246px; padding: 6px; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 12px 30px rgba(0,0,0,.16); }
      .new-menu button { display: block; width: 100%; padding: 7px 9px; border: 0; border-radius: 4px; background: transparent; font: inherit; font-size: 13px; text-align: left; color: var(--ink); }
      .new-menu .sub { display: block; margin-top: 1px; font-size: 11px; color: var(--muted); }
      .editor-grid { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 14px; align-items: start; }
      .rail { display: flex; flex-direction: column; gap: 14px; }
      .kind-chips { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
      .kind-chips .chip { border: 1px solid var(--line); background: var(--surface); }
      .kind-chips .chip.active { background: var(--field); border-color: var(--control-line); font-weight: 600; }
      .rt-toolbar { display: flex; align-items: center; gap: 2px; flex-wrap: wrap; padding: 5px 6px; border: 1px solid var(--control-line); border-bottom: 0; border-radius: 6px 6px 0 0; background: var(--field); }
      .rt-btn { min-width: 26px; height: 26px; display: inline-grid; place-items: center; padding: 0 5px; border: 0; border-radius: 4px; background: transparent; font: inherit; font-size: 12px; color: var(--ink-2); }
      .rt-btn.on { background: var(--surface); box-shadow: 0 0 0 1px var(--control-line); }
      .rt-sep { width: 1px; height: 18px; margin: 0 3px; background: var(--control-line); }
      .rt-body { min-height: 150px; padding: 12px 14px; border: 1px solid var(--control-line); border-radius: 0 0 6px 6px; background: var(--surface); font-size: 13px; line-height: 20px; }
      .rt-body h4 { margin: 0 0 6px; font-size: 15px; font-weight: 600; }
      .rt-body p { margin: 0 0 8px; }
      .plaintext { margin: 8px 0 0; padding: 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; line-height: 17px; white-space: pre-wrap; }
      .var-group { margin-top: 10px; }
      .var-group:first-child { margin-top: 0; }
      .var-group .cap { margin-bottom: 5px; font-size: 11px; color: var(--muted); }
      .palette { display: flex; flex-wrap: wrap; gap: 6px; }
      .var { padding: 2px 8px; border: 1px solid var(--line); border-radius: 999px; background: var(--field); font-size: 11.5px; color: var(--ink-2); }
      .rev-list { display: flex; flex-direction: column; }
      .rev { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 7px 0; border-top: 1px solid var(--hair); font-size: 12px; }
      .rev:first-child { border-top: 0; padding-top: 0; }
      .rev b { font-weight: 600; }
      .rev .who { color: var(--muted); font-size: 11px; white-space: nowrap; }
      .scope-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; }
      .thumb { width: 62px; height: 62px; flex: none; display: grid; place-items: center; border: 1px dashed var(--control-line); border-radius: 6px; background: var(--field); color: var(--muted); font-size: 10px; line-height: 12px; text-align: center; }
      .param-row { display: flex; align-items: center; gap: 10px; padding: 6px 0; border-top: 1px solid var(--hair); font-size: 12.5px; }
      .param-row:first-child { border-top: 0; }
      .param-row .grip { color: var(--muted); font-size: 12px; }
      .param-row .idx { width: 26px; color: var(--muted); font-variant-numeric: tabular-nums; }
      /* The preview's per-slot blocks ------------------------------------------------------------ */
      .pv { margin-bottom: 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); overflow: hidden; }
      .pv-head { display: flex; align-items: center; gap: 10px; padding: 7px 12px; border-bottom: 1px solid var(--line); background: var(--canvas); font-size: 12.5px; }
      .pv-head .pos { font-weight: 600; }
      .pv-head .when { margin-left: auto; color: var(--muted); font-size: 11.5px; }
      .pv-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }
      .pv-cell { min-height: 116px; padding: 10px 12px; border-left: 1px solid var(--hair); }
      .pv-cell:first-child { border-left: 0; }
      .pv-cell .lbl { margin-bottom: 6px; font-size: 11px; font-weight: 600; color: var(--muted); }
      .pv-cell .pv-text { font-size: 11.5px; line-height: 17px; color: var(--ink-2); }
      /* A link inside a cell or a crumb: no button chrome, the brand's colour. */
      button.link, .cell-link { background: none; border: 0; padding: 0; font: inherit; color: var(--brand); cursor: pointer; text-align: left; }
      .btn[disabled] { opacity: .48; cursor: default; }
      .plan-live { margin: -6px 0 14px; color: var(--muted); font-size: 12.5px; line-height: 18px; }
      .plan-live b { color: var(--ink-2); font-weight: 600; }
      /* The send controls: one live control per row with its note, author and instant, and the one
         verb that adds another (FR-90, FR-91, FR-93). */
      .sup-list { display: flex; flex-direction: column; }
      .sup-row { display: grid; grid-template-columns: 132px minmax(0, 1fr) 200px 72px; gap: 12px; align-items: center; padding: 7px 0; border-top: 1px solid var(--hair); font-size: 12.5px; }
      .sup-row:first-child { border-top: 0; padding-top: 0; }
      .sup-row .sup-ax { display: flex; align-items: center; gap: 8px; font-weight: 600; }
      .sup-row .sup-note { color: var(--ink-2); }
      .sup-row .sup-who { color: var(--muted); font-size: 11.5px; white-space: nowrap; }
      /* A channel's effective number: what will actually send, under the count it resolves. */
      .stat .eff { margin-top: 2px; font-size: 11px; line-height: 14px; color: var(--ink-2); }
      .stat .eff b { font-weight: 600; }
      /* The Add control dialog's axis choice: three options, then that axis's own value (FR-90). */
      .axis-list { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
      .axis-opt { display: flex; flex-direction: column; gap: 3px; padding: 8px 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); font: inherit; font-size: 12.5px; text-align: left; color: var(--ink); cursor: pointer; }
      .axis-opt b { font-weight: 600; }
      .axis-opt small { font-size: 10.5px; line-height: 14px; color: var(--muted); font-weight: 400; }
      .axis-opt.active { border-color: var(--brand); background: var(--brand-soft); }
      .body-tag { margin: 0 0 6px; font-size: 11px; color: var(--muted); }
      .chan-bodies { margin: 8px 0 0; }
      /* The picker's grouped rows: a group caption, then its records. */
      .grid-table tr.group th { padding: 9px 8px 5px; border-top: 1px solid var(--line); border-bottom: 0; background: var(--canvas); text-align: left; font-size: 11px; font-weight: 600; color: var(--muted); text-transform: none; }
      .grid-table tr.group:first-child th { border-top: 0; }
      .dialog .grid-table th, .dialog .grid-table td { padding: 5px 6px; font-size: 11.5px; }
      /* ------------------------------------------------------------------------------------------
         The template-first model. Additions only: a rule that already exists above is composed,
         never restyled, so a carried state keeps its bytes.
         ------------------------------------------------------------------------------------------ */
      .kpi-value.attention { color: #c43501; }
      /* The status line's identity: the plan revision, its frozen template and the instant it
         went in force, on one row above the numbers. */
      .status-id { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 0 0 4px; }
      .status-id .big { font-size: 15px; font-weight: 600; }
      .status-id .who { color: var(--muted); font-size: 12.5px; }
      /* A numbered step in the not-revised state's reason list. */
      .reasons { margin: 10px 0 0; padding: 0 0 0 18px; font-size: 12.5px; line-height: 19px; color: var(--ink-2); }
      .reasons li { margin-bottom: 4px; }
      /* Kinds above channels: the matrix of what the revision carries. */
      .matrix { width: 100%; border-collapse: collapse; font-size: 12.5px; }
      .matrix th { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--line); font-size: 11.5px; color: var(--muted); font-weight: 500; }
      .matrix td { padding: 6px 8px; border-bottom: 1px solid var(--hair); }
      .matrix tr:last-child td { border-bottom: 0; }
      .matrix td.mid, .matrix th.mid { text-align: center; }
      .matrix .yes { color: var(--ink); }
      .matrix .off { color: var(--muted); }
      .matrix tr.selected td { background: var(--brand-soft); }
      /* A scope chip row inside the editor's details. */
      .detail-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; }
      .detail-line b { font-weight: 600; }
      /* The editor's kind block: the chosen kind's channels, then that channel's form. */
      .kind-block { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--hair); }
      .kind-block:first-child { margin-top: 0; padding-top: 0; border-top: 0; }
      .kind-block > .cap { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
      .kind-block > .cap b { font-size: 13px; }
      .ch-tabs { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; margin-bottom: 10px; }
      .ch-tabs .chip { border: 1px solid var(--line); background: var(--surface); }
      .ch-tabs .chip.active { background: var(--field); border-color: var(--control-line); font-weight: 600; }
      .ch-tabs .chip .off { color: var(--muted); font-weight: 400; }
      /* The In force rail: grouped by the frozen revision the plan holds. */
      .frozen-group { padding: 7px 0; border-top: 1px solid var(--hair); }
      .frozen-group:first-child { border-top: 0; padding-top: 0; }
      .frozen-group .cap { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; font-size: 11.5px; color: var(--muted); }
      .frozen-group .cap b { color: var(--ink); font-size: 12px; font-weight: 600; }
      .frozen-group .row { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 3px 0; font-size: 12px; }
      .frozen-group .row .when { color: var(--muted); font-size: 11px; white-space: nowrap; }
      .frozen-group .row .badge { font-size: 10.5px; }
      /* The change-notice dialog's per-channel bodies. */
      .notice-chan { margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--hair); }
      .notice-chan:first-child { margin-top: 0; padding-top: 0; border-top: 0; }
      .notice-chan > .cap { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 6px; font-size: 12px; color: var(--muted); }
      .notice-chan > .cap b { color: var(--ink); font-size: 12.5px; font-weight: 600; }
      /* Applies to: a Divider above the block, then one compact row of capsule pills. Each pill is
         one object in two segments - the Include or Except word in a filled left segment, then the
         type and value - with the close control inside the right end, and the two verbs together
         beside the list (owner 2026-12-02; FR-88, FR-89, AC-95). The pills wrap; there is no
         shadow beyond the surface's own. */
      .divider { height: 1px; margin: 14px 0 0; background: var(--line); }
      .applies-verbs { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .app-list { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
      .app-pill { display: inline-flex; align-items: stretch; min-height: 28px; border: 1px solid var(--line); border-radius: 999px; background: var(--surface); overflow: hidden; }
      .app-pill .seg { display: inline-flex; align-items: center; padding: 0 10px; border-right: 1px solid var(--line); background: var(--field); color: var(--muted); font-size: 11px; font-weight: 600; white-space: nowrap; }
      .app-pill.include .seg { border-right-color: color-mix(in srgb, var(--brand) 24%, var(--surface)); background: var(--brand-soft); color: var(--brand); }
      .app-pill .txt { display: inline-flex; align-items: center; gap: 6px; padding: 0 2px 0 11px; font-size: 12.5px; white-space: nowrap; }
      .app-pill .txt .type { color: var(--muted); font-size: 11.5px; }
      .app-pill .txt .dot { color: var(--muted); font-size: 11px; }
      .app-pill .txt .val { color: var(--ink); }
      .app-pill .rm { display: inline-grid; place-items: center; width: 26px; align-self: stretch; margin: 0; padding: 0; border: 0; background: none; color: var(--muted); font: inherit; font-size: 15px; line-height: 1; cursor: pointer; }
      .app-pill .rm:hover { color: var(--ink); }
      .app-empty { margin: 4px 0 0; font-size: 12.5px; color: var(--muted); }
      /* The retry selection: a Fluent checkbox column, drawn at the row's start. Only a retryable
         failed row carries one; a terminal row has no checkbox and no retry (FR-53). */
      .sel-cell { width: 30px; padding-right: 2px !important; }
      .cbox { display: inline-grid; place-items: center; width: 16px; height: 16px; border: 1px solid var(--control-line); border-radius: 4px; background: var(--surface); color: transparent; vertical-align: middle; }
      .cbox.on { border-color: var(--brand-bg); background: var(--brand-bg); color: #fff; }
      /* Schedule & content: one row per slot, drawn as three columns - the kind, the schedule with
         its resolved instant, then every channel the slot carries as its own labelled line. A
         channel that carries nothing is omitted, so three empty channels no longer hold three blank
         columns; the inbox is the last line wherever the slot carries SMS (FR-76, owner
         2026-12-02). The line is the link and opens the dialog on that channel. */
      .slot-grid { display: flex; flex-direction: column; }
      .slot-head, .slot-main { display: grid; grid-template-columns: 116px 224px minmax(0, 1fr); gap: 14px; }
      .slot-head { padding: 0 0 5px; border-bottom: 1px solid var(--line); font-size: 12px; color: var(--ink-2); }
      .slot-row { padding: 10px 0; border-bottom: 1px solid var(--hair); }
      .slot-row:last-child { border-bottom: 0; padding-bottom: 2px; }
      .slot-main { align-items: start; }
      /* The kind keeps its own column; the grip sits beside it. */
      .slot-kind { display: flex; align-items: flex-start; gap: 8px; font-size: 12.5px; font-weight: 600; line-height: 17px; }
      .slot-kind .grip { flex: none; color: var(--muted); font-size: 12px; line-height: 1; }
      /* The schedule: the offset in words is what the officer scans, so it keeps its weight and the
         resolved instant sits muted beneath it as a consequence (owner, 2026-12-02; AC-96). */
      .slot-when .off { font-size: 13.5px; line-height: 19px; font-weight: 600; color: var(--ink-2); }
      .slot-when .off b { font-weight: 700; color: var(--ink); }
      .slot-when .res { margin-top: 2px; font-size: 12px; line-height: 16px; color: var(--muted); }
      /* The content column: one line per channel, a fixed right-aligned label gutter then the
         snippet or the inheritance, the whole line the link. */
      .slot-content { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
      .slot-line { display: grid; grid-template-columns: 68px minmax(0, 1fr); gap: 10px; align-items: baseline; width: 100%; padding: 0; border: 0; background: none; font: inherit; font-size: 11.5px; line-height: 15px; text-align: left; color: var(--brand); cursor: pointer; }
      .slot-line .lbl { text-align: right; color: var(--muted); font-size: 11px; font-weight: 600; }
      .slot-line .val { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .slot-line .val.inh { display: inline; color: var(--muted); text-decoration: underline dotted; text-underline-offset: 2px; }
      .slot-line .val.none { color: var(--muted); }
      .slot-needs { font-size: 11.5px; line-height: 15px; font-weight: 600; color: #c43501; }
      .cell { min-width: 0; font-size: 11.5px; line-height: 15px; }
      .snip { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; width: 100%; padding: 0; border: 0; background: none; font: inherit; line-height: inherit; text-align: left; color: var(--brand); cursor: pointer; }
      .inh { display: block; padding: 0; border: 0; background: none; font: inherit; line-height: inherit; text-align: left; color: var(--muted); text-decoration: underline dotted; text-underline-offset: 2px; cursor: pointer; }
      .inh .src { display: block; margin-top: 1px; font-size: 10.5px; text-decoration: none; }
      .inh.inline { display: inline; font-size: 11.5px; }
      .none { color: var(--muted); }
      /* The slot dialog: the Inherits / Own choice sits above the channel tabs because it decides
         whose content the editor is editing (FR-70, owner 2026-12-02). */
      .msg-choice { padding: 9px 11px; border: 1px solid var(--control-line); border-radius: 6px; background: var(--field); }
      .msg-choice .cap2 { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; font-size: 11.5px; color: var(--muted); }
      .msg-choice .cap2 b { color: var(--ink-2); font-weight: 600; font-size: 12px; }
      .choice-row { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; margin-top: 5px; }
      .msg-choice .note { margin: 6px 0 0; }
      .radio { display: inline-flex; align-items: center; gap: 7px; font-size: 12.5px; line-height: 20px; color: var(--ink); }
      .radio-mark { width: 16px; height: 16px; flex-shrink: 0; display: inline-grid; place-items: center; border: 1px solid var(--control-line); border-radius: 50%; background: var(--surface); }
      .radio.on .radio-mark { border-color: var(--brand); }
      .radio.on .radio-mark::after { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--brand); }
      .dialog .gapless { margin: 0; }
      .caption-line { margin-top: 6px; font-size: 12.5px; color: var(--ink-2); }
      /* The Add target dialog: the type column first, then that type's own value list. */
      .dialog .picker-body { border: 1px solid var(--control-line); border-radius: 6px; overflow: hidden; }
      .dialog .type-list { padding: 7px; }
      .dialog .value-list { min-height: 216px; }
      .picker-body { display: grid; grid-template-columns: 176px minmax(0, 1fr); }
      .type-list { border-right: 1px solid var(--line); padding: 6px; display: flex; flex-direction: column; gap: 1px; }
      .type-opt { display: block; width: 100%; padding: 6px 8px; border: 0; border-radius: 4px; background: transparent; font: inherit; font-size: 12.5px; text-align: left; color: var(--ink); }
      .type-opt.active { background: var(--field); font-weight: 600; }
      .type-opt:disabled { color: var(--muted); }
      .type-opt small { display: block; margin-top: 1px; font-size: 10.5px; line-height: 13px; color: var(--muted); font-weight: 400; }
      .value-list { padding: 8px 10px; }
      .value-list .cap2 { margin-bottom: 4px; font-size: 11px; color: var(--muted); }
      .value-opt { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; padding: 6px 6px; border-radius: 4px; font-size: 12.5px; }
      .value-opt:hover { background: var(--field); }
      .value-opt .count { color: var(--muted); font-size: 11px; white-space: nowrap; }
      .value-opt.selected { background: var(--brand-soft); font-weight: 600; }
      .value-opt .pick { color: var(--brand); }
      /* The matching-events preview: a read-only list in the rail, beside the form, never a step. */
      .aside-cap { margin: 0 0 4px; font-size: 10.5px; color: var(--muted); }
      .match-list { display: flex; flex-direction: column; }
      .match { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 5px 0; border-top: 1px solid var(--hair); font-size: 12px; }
      .match:first-child { border-top: 0; padding-top: 0; }
      .match .nm { color: var(--ink); }
      .match .mt { display: flex; align-items: baseline; gap: 6px; color: var(--muted); font-size: 11px; white-space: nowrap; }
      /* A slot's offset in words, with the instant it resolves beneath (FR-70, AC-96). */
      .slot-words b { font-weight: 600; }
      .slot-words small { display: block; margin-top: 1px; color: var(--muted); font-size: 11px; }
      /* ------------------------------------------------------------------------------------------
         The 2026-12-03 amendment: the plan page's rail, the Deliveries status select and the
         template editor's slot-less change body (FR-32, FR-70, FR-95, AC-50, AC-92).
         ------------------------------------------------------------------------------------------ */
      /* The plan page's two columns: the plan line, the controls, the instances and the deliveries on
         the left; the KPI counts, the per-channel recipients and the one-line history on the right
         (AC-92). There is no Frozen-pair panel: those facts are on the plan line. */
      .plan-grid { display: grid; grid-template-columns: minmax(0, 1fr) 330px; gap: 14px; align-items: start; }
      .plan-grid > .col { min-width: 0; }
      .plan-grid .panel { margin-bottom: 14px; }
      .rail-kpis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; }
      .rail-kpis .kpi { min-height: 86px; padding: 9px 10px; }
      .rail-kpis .kpi-value { font-size: 22px; }
      .rail .stat-row { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .rail .stat .n { font-size: 18px; line-height: 24px; }
      /* History is a one-line disclosure in the rail - "3 earlier revisions" - not a third state
         and not a panel (N-12, AC-92). */
      .history-line { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 9px 13px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); font-size: 12.5px; }
      .history-line .hl-title { font-weight: 600; }
      .history-line .hl-note { margin-left: 8px; color: var(--muted); font-size: 11.5px; }
      /* The Deliveries status control is a select, not a chip row: its derived Retryable failures
         option carries the count in its own label (FR-32, AC-50). */
      .dd { position: relative; }
      .dd-trigger { height: 28px; display: inline-flex; align-items: center; gap: 8px; padding: 0 8px 0 10px; border: 1px solid var(--control-line); border-radius: 4px; background: var(--surface); font: inherit; font-size: 12px; color: var(--ink); white-space: nowrap; cursor: pointer; }
      .dd-trigger .chev { color: var(--muted); }
      .dd-list { position: absolute; z-index: 30; top: 33px; left: 0; min-width: 210px; padding: 4px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); box-shadow: 0 10px 24px rgba(0,0,0,.18); }
      .dd-opt { padding: 5px 8px; border-radius: 4px; font-size: 12.5px; color: var(--ink); white-space: nowrap; }
      .dd-opt.sel { background: var(--field); font-weight: 600; }
      /* The template editor's change body: the revision's own content, drawn beside the slot list and
         never as a slot (FR-70, FR-95). */
      .change-sep { display: flex; align-items: center; gap: 10px; margin: 14px 0 6px; font-size: 11px; font-weight: 600; color: var(--muted); }
      .change-sep::after { content: ""; flex: 1; height: 1px; background: var(--line); }
      .change-grid { padding: 4px 0 2px; }
      .change-grid .slot-kind { color: var(--ink-2); }
      /* The preview dialog: a summary line, then its twelve compact blocks. */
      .pv-summary { display: flex; flex-wrap: wrap; gap: 3px 14px; padding: 7px 10px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); font-size: 11.5px; color: var(--ink-2); }
      .pv-summary b { font-weight: 600; color: var(--ink); }
      .pv.compact { margin-bottom: 7px; }
      .pv.compact .pv-cell { min-height: 0; padding: 6px 9px; }
      .pv.compact .pv-head { padding: 5px 10px; }

      /* The repo's wizard: the member form's stepper, reused (Fluent v9 ships no Wizard). */
      .stepper { display: flex; align-items: flex-start; margin: 12px 0 14px; padding: 0 24px; }
      .step { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 76px; }
      .bubble { display: grid; place-items: center; width: 24px; height: 24px; border: 1px solid var(--control-line); border-radius: 999px; background: var(--surface); color: var(--muted); font-size: 11px; font-weight: 600; }
      .step.done .bubble { border-color: var(--brand); background: var(--brand); color: #fff; }
      .step.current .bubble { border: 2px solid var(--brand); color: var(--brand); }
      .step-label { color: var(--muted); font-size: 12.5px; line-height: 16px; text-align: center; }
      .step.done .step-label { color: var(--ink-2); }
      .step.current .step-label { color: var(--ink); font-weight: 600; }
      .connector { flex: 1 1 24px; height: 1px; margin-top: 12px; background: var(--line); }

      .review-grid { display: grid; gap: 6px; border: 1px solid var(--line); border-radius: 6px; background: var(--field); padding: 10px 12px; font-size: 12.5px; color: var(--ink-2); }
      .review-grid b { color: var(--ink); display: inline-block; min-width: 74px; }
      .review-grid .off { color: var(--muted); }

          
      /* A dialog wizard opens a left rail with a vertical stepper (owner,
         2026-12-04); a page wizard keeps the horizontal stepper beneath the
         breadcrumb. Both reuse the member form's bubble, label and connector. */
      .wizard-body { display: grid; grid-template-columns: 188px 1fr; }
      /* The date summary spans the rail and the pane, and holds on every step
         (owner, 2026-12-04): it is the fact that decides whether a notice is
         needed, so it must not scroll away or belong to one step. */
      .dialog-summary { padding: 10px 20px; border-bottom: 1px solid var(--line); background: var(--field); }
      .dialog-summary .dialog-context { margin: 0; }
      .v-stepper { border-right: 1px solid var(--line); padding: 14px 12px; display: flex; flex-direction: column; }
      .v-step { display: flex; align-items: flex-start; gap: 10px; padding: 8px 8px; border-radius: 6px; }
      .v-step.current { background: var(--field); }
      .bubble { display: grid; place-items: center; width: 24px; height: 24px; border: 1px solid var(--control-line); border-radius: 999px; background: var(--surface); color: var(--muted); font-size: 11px; font-weight: 600; flex: 0 0 auto; }
      .v-step.done .bubble { border-color: var(--brand); background: var(--brand); color: #fff; }
      .v-step.current .bubble { border: 2px solid var(--brand); color: var(--brand); }
      .v-label { display: flex; flex-direction: column; gap: 2px; padding-top: 3px; }
      .v-label b { font-size: 12.5px; line-height: 16px; color: var(--muted); font-weight: 400; }
      .v-step.current .v-label b { color: var(--ink); font-weight: 600; }
      .v-step.done .v-label b { color: var(--ink-2); }
      .v-label span { color: var(--muted); font-size: 11px; line-height: 15px; }
      .v-connector { width: 1px; height: 16px; margin-left: 20px; background: var(--line); }
      .wizard-pane { padding: 4px 20px 4px 18px; min-height: 340px; }
    `;

const signedPlanStripBody = `<div class="mock-head">
        <div>
          <div class="mock-crumb"><button class="link">Events</button> / <button class="link">Sunday Service</button></div><div class="mock-title-row"><h1 class="mock-title">Sunday Service</h1><span class="badge ok">In force</span></div>
          <p class="mock-meta">Notifications plan · weekly on Sunday, 09:00-11:00 · Auditorium</p>
          <div class="mock-head-note"><span>This is the notifications plan; the event owns the plan and the template owns the words.</span></div>
        </div>
        <div class="head-controls"><button class="btn ghost">Cancel plan</button></div>
      </div>
      
      <div class="plan-grid">
        <div class="col">
      <div class="send-head">
          <h2>Send controls</h2>
          <span class="meta">1 live · applies to work not yet sent</span>
          <span class="spacer"></span>
        </div>
        <div class="chan-cards">
            <div class="chan-card">
              <h3>Email</h3>
              <div class="switch-row"><span class="switch on" role="switch" aria-checked="true" aria-label="Send email"></span><span class="switch-label">Sending</span></div>
              <div class="n count">97</div><div class="l">recipients</div>
            </div>
            <div class="chan-card">
              <h3>WhatsApp</h3>
              <div class="switch-row"><span class="switch on" role="switch" aria-checked="true" aria-label="Send WhatsApp"></span><span class="switch-label">Sending</span></div>
              <div class="n count">54</div><div class="l">recipients</div>
            </div>
            <div class="chan-card off">
              <h3>SMS</h3>
              <div class="switch-row"><span class="switch" role="switch" aria-checked="false" aria-label="Send SMS"></span><span class="switch-label">Suppressed</span></div>
              <div class="n count">128</div><div class="l">resolve · 0 will send</div>
              <div class="row"><span class="l">"SMS budget this month" · A. Mensah, 2 Dec 2026, 14:02</span></div>
            </div>
            <div class="chan-card">
              <h3>Inbox <span class="badge">not a channel</span></h3>
              <div class="n count">128</div><div class="l">copies always written</div>
              <div class="row"><span class="l">inherits the SMS body · never suppressed on its own</span></div>
            </div>
          </div>
        <p class="note" style="margin-top:10px">A <b>channel</b> control is on its card and skips that channel's deliveries while the inbox copy is still written. A <b>kind</b> or <b>slot</b> control stops the instance and its inbox row.</p>
        <div class="ctrl-row">
          <span class="l">Kind and slot controls</span>
          <span class="l">None live.</span>
          <span class="spacer"></span>
          <button class="btn small">Add control</button>
        </div>
        

      <div class="plan-tabs" role="tablist" aria-label="Instances and deliveries">
        <button role="tab" aria-selected="true" data-view="instances">Instances 7</button>
        <button role="tab" aria-selected="false" data-view="deliveries">Deliveries 837</button>
        <button role="tab" aria-selected="false" data-view="notices">Change notices 0</button>
      </div>

      <section class="panel" id="instances">
        <div class="panel-head">
          <h2>Instances</h2>
          <span class="meta">7 active · 3 kinds · 4 occurrences</span>
        </div>
        <div class="panel-body">
          <table class="grid-table" style="table-layout:fixed" aria-label="Plan instances">
            <colgroup><col style="width: 11%" /><col style="width: 27%" /><col style="width: 11%" /><col style="width: 14%" /><col style="width: 8%" /><col style="width: 8%" /><col style="width: 8%" /><col style="width: 7%" /><col style="width: 6%" /></colgroup>
            <thead><tr><th>Kind</th><th>Occurrence</th><th>Status</th><th>Resolved</th><th class="num">Deliveries</th><th class="num">Sent</th><th class="num">Skipped</th><th class="num">Failed</th><th><span class="sr-only">Action</span></th></tr></thead>
            <tbody>
              <tr><td>announce</td><td>- · at revise</td><td><span class="grid-status">Sent</span></td><td class="mono nw">18 Nov 14:00</td><td class="num">279</td><td class="num">271</td><td class="num">4</td><td class="num">4</td><td class="action"><button class="row-kebab" aria-label="More actions for announce, at revise"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button><div class="row-menu" role="menu"><button role="menuitem">Retry the 4 failed</button><button role="menuitem">View instance</button></div></td></tr>
              <tr><td>reminder</td><td>29 Nov 2026</td><td><span class="grid-status">Sent</span></td><td class="mono nw">28 Nov 09:00</td><td class="num">279</td><td class="num">273</td><td class="num">5</td><td class="num">1</td><td class="action"><button class="row-kebab" aria-label="More actions for reminder, 29 Nov 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
              <tr><td>starts</td><td>29 Nov 2026</td><td><span class="grid-status">Sent</span></td><td class="mono nw">29 Nov 08:30</td><td class="num">279</td><td class="num">268</td><td class="num">10</td><td class="num">1</td><td class="action"><button class="row-kebab" aria-label="More actions for starts, 29 Nov 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
              <tr><td>reminder</td><td>6 Dec 2026</td><td><span class="grid-status">Scheduled</span></td><td class="mono nw">5 Dec 09:00</td><td class="num">151</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="action"><button class="row-kebab" aria-label="More actions for reminder, 6 Dec 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
              <tr><td>starts</td><td>6 Dec 2026</td><td><span class="grid-status">Scheduled</span></td><td class="mono nw">6 Dec 08:30</td><td class="num">151</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="action"><button class="row-kebab" aria-label="More actions for starts, 6 Dec 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
              <tr><td>reminder</td><td><div class="cell-stack" style="align-items:flex-start"><span>13 Dec 2026</span><small>cancelled · occurrence_cancelled</small><small>roofing work</small></div></td><td><span class="grid-status cancelled">Cancelled</span></td><td class="mono nw">-</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="action"><button class="row-kebab" aria-label="More actions for reminder, 13 Dec 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button><div class="row-menu" role="menu"><button role="menuitem">Send a change notice</button><button role="menuitem">Suppress reminders</button></div></td></tr>
              <tr><td>starts</td><td><div class="cell-stack" style="align-items:flex-start"><span>13 Dec 2026</span><small>cancelled · occurrence_cancelled</small><small>roofing work</small></div></td><td><span class="grid-status cancelled">Cancelled</span></td><td class="mono nw">-</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="action"><button class="row-kebab" aria-label="More actions for starts, 13 Dec 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
              <tr><td>reminder</td><td>20 Dec 2026</td><td><span class="grid-status">Scheduled</span></td><td class="mono nw">19 Dec 09:00</td><td class="num">151</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="action"><button class="row-kebab" aria-label="More actions for reminder, 20 Dec 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
              <tr><td>starts</td><td>20 Dec 2026</td><td><span class="grid-status">Scheduled</span></td><td class="mono nw">20 Dec 08:30</td><td class="num">151</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="action"><button class="row-kebab" aria-label="More actions for starts, 20 Dec 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
            </tbody>
          </table>
          <p class="note" style="margin-top:10px">Each of the three fired instances wrote <b>128 inbox messages</b> beside its 279 deliveries, because every slot carries an SMS body and the inbox inherits it (FR-70, FR-84). Each pending instance writes <b>151 deliveries</b> - email 97 and WhatsApp 54 - and still 128 inbox rows, because SMS is off and the inbox row is written all the same (FR-91). The inbox is the member's readable copy, not one of the deliveries.</p>
        </div>
        <div class="panel-foot">The instance is the unit the fan-out turns into inbox messages, and its deliveries follow. A cancelled occurrence produces no instance; an occurrence generated after the revision went in force still materialises, inside the 366 cap and the 90-day horizon (FR-5). A <b>kind</b> control stops every instance of that kind on every date; a <b>slot</b> control stops one position inside the kind, on every date; either cancels its pending instances before fan-out and writes no inbox row, so those rows leave this table (FR-91). To stop <b>one date</b>, cancel the occurrence instead.</div>
      </section>
            

      <section class="panel" id="deliveries" hidden>
        <div class="panel-head">
          <h2>Deliveries</h2>
          <div class="right"><span class="meta">8 of 837 in view · 0 retryable · SMS off</span><button class="link">Open in Deliveries</button></div>
        </div>
        <div class="panel-body">
          <table class="grid-table dense" aria-label="This plan's deliveries">
            <colgroup><col style="width: 14%" /><col style="width: 9%" /><col style="width: 8%" /><col style="width: 16%" /><col style="width: 7%" /><col style="width: 17%" /><col style="width: 10%" /><col style="width: 10%" /><col style="width: 9%" /></colgroup>
            <thead><tr><th>Member</th><th>Kind</th><th>Channel</th><th>Status</th><th>Attempts</th><th>Destination</th><th>Created</th><th>Sent</th><th><span class="sr-only">Action</span></th></tr></thead>
            <tbody>
              <tr><td><button class="member-link"><b>Adaeze Okonkwo</b><small>M-0431</small></button></td><td>reminder</td><td>SMS</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge bad">failed</span><small>transport_unavailable · retry refused</small></div></td><td class="num">2</td><td class="mono">+234•••••0188</td><td class="nw">28 Nov 09:00</td><td class="nw">—</td><td></td></tr>
              <tr><td><button class="member-link"><b>Emeka Balogun</b><small>M-0577</small></button></td><td>announce</td><td>Email</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge bad">failed</span><small>provider rejected · terminal</small></div></td><td class="num">1</td><td class="mono">b•••@example.org</td><td class="nw">18 Nov 14:00</td><td class="nw">—</td><td></td></tr>
              <tr><td><button class="member-link"><b>Ngozi Adeyemi</b><small>M-0718</small></button></td><td>starts</td><td>SMS</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge bad">failed</span><small>transport_unavailable · retry refused</small></div></td><td class="num">3</td><td class="mono">+234•••••0417</td><td class="nw">29 Nov 08:30</td><td class="nw">—</td><td></td></tr>
              <tr><td><button class="member-link"><b>Tunde Fashola</b><small>M-0803</small></button></td><td>reminder</td><td>SMS</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge bad">failed</span><small>transport_unavailable · retry refused</small></div></td><td class="num">2</td><td class="mono">+234•••••0330</td><td class="nw">28 Nov 09:00</td><td class="nw">—</td><td></td></tr>
              <tr><td><button class="member-link"><b>Halima Yusuf</b><small>M-0602</small></button></td><td>starts</td><td>SMS</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge bad">failed</span><small>transport_unavailable · retry refused</small></div></td><td class="num">4</td><td class="mono">+234•••••0311</td><td class="nw">29 Nov 08:30</td><td class="nw">—</td><td></td></tr>
              <tr><td><button class="member-link"><b>Yaw Darko</b><small>M-1006</small></button></td><td>starts</td><td>SMS</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge bad">failed</span><small>transport_unavailable · retry refused</small></div></td><td class="num">2</td><td class="mono">+234•••••0203</td><td class="nw">29 Nov 08:30</td><td class="nw">—</td><td></td></tr>
              <tr><td><button class="member-link"><b>Ama Mensah</b><small>M-1001</small></button></td><td>announce</td><td>Email</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge ok">sent</span></div></td><td class="num">1</td><td class="mono">a•••@example.org</td><td class="nw">18 Nov 14:00</td><td class="nw">18 Nov 14:01</td><td></td></tr>
              <tr><td><button class="member-link"><b>Kofi Appiah</b><small>M-1008</small></button></td><td>starts</td><td>SMS</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge ok">sent</span></div></td><td class="num">1</td><td class="mono">+234•••••0142</td><td class="nw">29 Nov 08:30</td><td class="nw">29 Nov 08:31</td><td></td></tr>
            </tbody>
          </table>
        </div>
        <div class="panel-foot">8 of 837 rows in view: all six failures and two sent rows. A retry re-checks the member’s live blocks, mutes and controls, so it can end skipped - and while SMS is off every SMS retry or replay is refused <span class="mono">delivery_not_retryable</span>, which is why the five SMS verbs are disabled (FR-92). The email failure is provider rejected, which is terminal. Replay is one delivery at a time and is refused for a \`change\` notice. Destinations are masked.</div>
      </section>

      <section class="panel" id="notices" hidden>
        <div class="panel-head">
          <h2>Change notices</h2>
          <span class="meta">append-only · none sent</span>
        </div>
        <div class="panel-body">
          <p class="note" style="margin:0">A notice is authored for <b>one date</b>: pick a reason template, write one sentence, and every channel sends the same body with this event's values (FR-19, FR-83). It is append-only and never moves a slot. The door is the cancelled row's <b>Send a change notice</b>, so the composer always knows which date it is for; the rail line names the dates still unnamed.</p>
          <table class="grid-table" style="margin-top:10px" aria-label="Change notices sent">
            <colgroup><col style="width: 13%" /><col style="width: 31%" /><col style="width: 16%" /><col style="width: 10%" /><col style="width: 10%" /><col style="width: 10%" /><col style="width: 10%" /></colgroup>
            <thead><tr><th>Date</th><th>Reason</th><th>Sent</th><th class="num">Inbox</th><th class="num">Email</th><th class="num">SMS</th><th class="num">WhatsApp</th></tr></thead>
            <tbody>
              <tr><td colspan="7"><span class="note">No change notices yet. A notice appears here when one is sent for a cancelled date, with the reason it used and the count each channel reached.</span></td></tr>
            </tbody>
          </table>
        </div>
        <div class="panel-foot">A notice is never edited or deleted after it sends; a failed delivery is retried, a replay refused.</div>
      </section>
        </div>
        <aside class="rail" aria-label="The plan at a glance">
      <section class="panel">
        <div class="panel-head">
          <h2>Event</h2>
          <span class="meta">active · weekly</span>
        </div>
        <div class="panel-body">
          <div class="acc-grid" style="grid-template-columns:1fr">
            <span><b>Cycle</b> weekly on Sunday</span>
            <span><b>Next occurrence</b> 6 Dec 2026, 09:00-11:00</span>
            <span><b>Venue</b> Auditorium</span>
            <span><b>Audience</b> Everyone · 150 members</span>
            <span><b>Status</b> Active</span>
          </div>
        </div>
        <div class="panel-foot"><button class="link">Open the event</button></div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <h2>Plan</h2>
          <span class="meta">the sending revision</span>
        </div>
        <div class="panel-body">
          <div class="plan-line" style="margin:0">
        <span class="who">In force since <b>18 Nov 2026, 14:00</b></span>
        <span class="who">frozen <button class="link">Sunday announcement · r7</button></span>
        <span class="who">plan revision <b>r4</b></span>
        <span class="who">next send <b>5 Dec 2026, 09:00</b></span><span class="who"><b>6 failed</b> · 5 refused while SMS is off</span>
        <span class="who">SMS off for this event</span>
      </div>
          <div style="margin-top:10px"><p class="plan-live"><b>Sunday announcement has a newer ready revision - r8</b>, published 1 Dec 2026, 14:05. <button class="link">Revise</button> adopts it: r8 changes the schedule, so it writes plan revision r5 and rematerialises the future instances; sent history is untouched.</p></div>
        </div>
      </section>
      <p class="rail-prompt">
        <b>1 cancelled date</b> · no notice sent · <span class="date-note">13 Dec 2026</span><button class="expander date-chev" aria-expanded="true" aria-label="Hide the 1 cancelled date"><svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2.6 4.3 3.4 3.5 3.4-3.5" /></svg></button>
        <span class="rail-date-menu"><span style="position:relative;left:-0.05px;font-weight:500">13 Dec 2026</span><span class="dot">·</span><span class="link" style="position:relative;left:-0.1px">Send a change notice</span></span>
      </p>
      
      <div class="history-line">
        <div><span class="hl-title">History</span><span class="hl-note">3 earlier revisions · nothing deleted</span></div>
        <button class="expander" aria-expanded="false" aria-label="Show the 3 earlier revisions">
          <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="m2.6 4.3 3.4 3.5 3.4-3.5" /></svg>
        </button>
      </div>
        </aside>
      </div>`;

const signedPlanPlainBody = `<div class="mock-head">
        <div>
          <div class="mock-crumb"><button class="link">Events</button> / <button class="link">Sunday Service</button></div><div class="mock-title-row"><h1 class="mock-title">Notifications plan</h1></div>
          <p class="mock-meta">Sunday Service · weekly on Sunday, 09:00–11:00 · Auditorium</p>
          <div class="mock-head-note"><button class="link">From template: Sunday announcement, r7</button> · <span>The event owns the plan; the template owns the words.</span></div>
        </div>
        <div class="head-controls"><button class="btn ghost">Cancel plan</button></div>
      </div>
      <div class="plan-line">
        <span class="badge ok">In force</span>
        <span class="who">since <b>18 Nov 2026, 14:00</b></span>
        <span class="who">frozen <b>Sunday announcement · r7</b></span>
        <span class="who">plan revision <b>r4</b></span>
        <span class="who">next send <b>5 Dec 2026, 09:00</b></span>
        <span class="who">SMS off for this event</span>
      </div>
      <div class="plan-grid">
        <div class="col">
      <p class="plan-live"><b>Sunday announcement has a newer ready revision - r8</b>, published 1 Dec 2026, 14:05. <button class="link">Revise</button> adopts it: r8 changes the schedule, so it writes plan revision r5 and rematerialises the future instances; sent history is untouched.</p>
      <section class="panel">
        <div class="panel-head">
          <h2>Send controls</h2>
          <span class="meta">1 live · applies to work not yet sent</span>
          <div class="right"><button class="btn small">Add suppression</button></div>
        </div>
        <div class="panel-body">
          <div class="sup-list">
            <div class="sup-row">
              <span class="sup-ax">SMS <span class="badge">off</span></span>
              <span class="sup-note">“SMS budget this month”</span>
              <span class="sup-who">A. Mensah · 2 Dec 2026, 14:02</span>
              <button class="btn small">Revoke</button>
            </div>
          </div>
          <p class="note" style="margin-top:10px">Live: a control is read at fan-out and at delivery, so the counts below can fall without a revision. It is revoked, never deleted, and it carries who added it and when. A <b>kind</b> or <b>slot</b> control stops the instance <b>and its inbox row</b>; a <b>channel</b> control skips only that channel’s deliveries, so the inbox still receives the SMS body (FR-90, FR-91).</p>
        </div>
      </section>
      <section class="panel">
        <div class="panel-head">
          <h2>Change notice</h2>
          <span class="meta">from the frozen revision · not a slot · 128 recipients</span>
        </div>
        <div class="panel-body">
          <p class="note" style="margin:0">A notice is authored <b>per date</b>: pick a reason template, write one sentence, and every channel sends the same body with this event's values. It is <b>append-only</b>, appears in this section's history, and never moves a slot (FR-19, FR-83). SMS is off for this event, so its deliveries are skipped and the inbox still receives the body.</p>
        </div>
        <div class="panel-foot"><button class="btn small">Send a change notice</button></div>
      </section>
      <section class="panel">
        <div class="panel-head">
          <h2>Instances</h2>
          <span class="meta">7 active · 3 kinds · 4 occurrences</span>
        </div>
        <div class="panel-body">
          <table class="grid-table" style="table-layout:fixed" aria-label="Plan instances">
            <colgroup><col style="width: 11%" /><col style="width: 27%" /><col style="width: 11%" /><col style="width: 14%" /><col style="width: 8%" /><col style="width: 8%" /><col style="width: 8%" /><col style="width: 7%" /><col style="width: 6%" /></colgroup>
            <thead><tr><th>Kind</th><th>Occurrence</th><th>Status</th><th>Resolved</th><th class="num">Deliveries</th><th class="num">Sent</th><th class="num">Skipped</th><th class="num">Failed</th><th><span class="sr-only">Action</span></th></tr></thead>
            <tbody>
              <tr><td>announce</td><td>- · at revise</td><td><span class="grid-status">Sent</span></td><td class="mono nw">18 Nov 14:00</td><td class="num">279</td><td class="num">271</td><td class="num">4</td><td class="num">4</td><td class="action"><button class="row-kebab" aria-label="More actions for announce, at revise"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button><div class="row-menu" role="menu"><button role="menuitem">Retry the 4 failed</button><button role="menuitem">View instance</button></div></td></tr>
              <tr><td>reminder</td><td>29 Nov 2026</td><td><span class="grid-status">Sent</span></td><td class="mono nw">28 Nov 09:00</td><td class="num">279</td><td class="num">273</td><td class="num">5</td><td class="num">1</td><td class="action"><button class="row-kebab" aria-label="More actions for reminder, 29 Nov 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
              <tr><td>starts</td><td>29 Nov 2026</td><td><span class="grid-status">Sent</span></td><td class="mono nw">29 Nov 08:30</td><td class="num">279</td><td class="num">268</td><td class="num">10</td><td class="num">1</td><td class="action"><button class="row-kebab" aria-label="More actions for starts, 29 Nov 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
              <tr><td>reminder</td><td>6 Dec 2026</td><td><span class="grid-status">Scheduled</span></td><td class="mono nw">5 Dec 09:00</td><td class="num">151</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="action"><button class="row-kebab" aria-label="More actions for reminder, 6 Dec 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
              <tr><td>starts</td><td>6 Dec 2026</td><td><span class="grid-status">Scheduled</span></td><td class="mono nw">6 Dec 08:30</td><td class="num">151</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="action"><button class="row-kebab" aria-label="More actions for starts, 6 Dec 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
              <tr><td>reminder</td><td><div class="cell-stack" style="align-items:flex-start"><span>13 Dec 2026</span><small>cancelled · occurrence_cancelled</small><small>roofing work</small></div></td><td><span class="grid-status cancelled">Cancelled</span></td><td class="mono nw">-</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="action"><button class="row-kebab" aria-label="More actions for reminder, 13 Dec 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button><div class="row-menu" role="menu"><button role="menuitem">Send a change notice</button><button role="menuitem">Suppress reminders</button></div></td></tr>
              <tr><td>starts</td><td><div class="cell-stack" style="align-items:flex-start"><span>13 Dec 2026</span><small>cancelled · occurrence_cancelled</small><small>roofing work</small></div></td><td><span class="grid-status cancelled">Cancelled</span></td><td class="mono nw">-</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="action"><button class="row-kebab" aria-label="More actions for starts, 13 Dec 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
              <tr><td>reminder</td><td>20 Dec 2026</td><td><span class="grid-status">Scheduled</span></td><td class="mono nw">19 Dec 09:00</td><td class="num">151</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="action"><button class="row-kebab" aria-label="More actions for reminder, 20 Dec 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
              <tr><td>starts</td><td>20 Dec 2026</td><td><span class="grid-status">Scheduled</span></td><td class="mono nw">20 Dec 08:30</td><td class="num">151</td><td class="num">-</td><td class="num">-</td><td class="num">-</td><td class="action"><button class="row-kebab" aria-label="More actions for starts, 20 Dec 2026"><svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="3.4" cy="8" r="1.15" /><circle cx="8" cy="8" r="1.15" /><circle cx="12.6" cy="8" r="1.15" /></svg></button></td></tr>
            </tbody>
          </table>
          <p class="note" style="margin-top:10px">Each of the three fired instances wrote <b>128 inbox messages</b> beside its 279 deliveries, because every slot carries an SMS body and the inbox inherits it (FR-70, FR-84). Each pending instance writes <b>151 deliveries</b> - email 97 and WhatsApp 54 - and still 128 inbox rows, because SMS is off and the inbox row is written all the same (FR-91). The inbox is the member’s readable copy, not one of the deliveries.</p>
        </div>
        <div class="panel-foot">The instance is the unit the fan-out turns into inbox messages, and its deliveries follow. A cancelled occurrence produces no instance; an occurrence generated after the revision went in force still materialises, inside the 366 cap and the 90-day horizon (FR-5). A kind or slot control cancels a pending instance before fan-out and writes no inbox row, so its rows would leave this table (FR-91).</div>
      </section>
      <section class="panel">
        <div class="panel-head">
          <h2>Deliveries</h2>
          <div class="right"><span class="meta">8 of 837 in view · 0 retryable · SMS off</span><button class="btn small" disabled aria-disabled="true">Retry all failed</button></div>
        </div>
        <div class="panel-body">
          <table class="grid-table dense" aria-label="This plan's deliveries">
            <colgroup><col style="width: 14%" /><col style="width: 9%" /><col style="width: 8%" /><col style="width: 16%" /><col style="width: 7%" /><col style="width: 17%" /><col style="width: 10%" /><col style="width: 10%" /><col style="width: 9%" /></colgroup>
            <thead><tr><th>Member</th><th>Kind</th><th>Channel</th><th>Status</th><th>Attempts</th><th>Destination</th><th>Created</th><th>Sent</th><th><span class="sr-only">Action</span></th></tr></thead>
            <tbody>
              <tr><td><button class="member-link"><b>Adaeze Okonkwo</b><small>M-0431</small></button></td><td>reminder</td><td>SMS</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge bad">failed</span><small>transport_unavailable · retry refused</small></div></td><td class="num">2</td><td class="mono">+234•••••0188</td><td class="nw">28 Nov 09:00</td><td class="nw">—</td><td><button class="btn small" disabled aria-disabled="true">Retry</button></td></tr>
              <tr><td><button class="member-link"><b>Emeka Balogun</b><small>M-0577</small></button></td><td>announce</td><td>Email</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge bad">failed</span><small>provider rejected · terminal</small></div></td><td class="num">1</td><td class="mono">b•••@example.org</td><td class="nw">18 Nov 14:00</td><td class="nw">—</td><td></td></tr>
              <tr><td><button class="member-link"><b>Ngozi Adeyemi</b><small>M-0718</small></button></td><td>starts</td><td>SMS</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge bad">failed</span><small>transport_unavailable · retry refused</small></div></td><td class="num">3</td><td class="mono">+234•••••0417</td><td class="nw">29 Nov 08:30</td><td class="nw">—</td><td><button class="btn small" disabled aria-disabled="true">Retry</button></td></tr>
              <tr><td><button class="member-link"><b>Tunde Fashola</b><small>M-0803</small></button></td><td>reminder</td><td>SMS</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge bad">failed</span><small>transport_unavailable · retry refused</small></div></td><td class="num">2</td><td class="mono">+234•••••0330</td><td class="nw">28 Nov 09:00</td><td class="nw">—</td><td><button class="btn small" disabled aria-disabled="true">Retry</button></td></tr>
              <tr><td><button class="member-link"><b>Halima Yusuf</b><small>M-0602</small></button></td><td>starts</td><td>SMS</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge bad">failed</span><small>transport_unavailable · retry refused</small></div></td><td class="num">4</td><td class="mono">+234•••••0311</td><td class="nw">29 Nov 08:30</td><td class="nw">—</td><td><button class="btn small" disabled aria-disabled="true">Retry</button></td></tr>
              <tr><td><button class="member-link"><b>Yaw Darko</b><small>M-1006</small></button></td><td>starts</td><td>SMS</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge bad">failed</span><small>transport_unavailable · retry refused</small></div></td><td class="num">2</td><td class="mono">+234•••••0203</td><td class="nw">29 Nov 08:30</td><td class="nw">—</td><td><button class="btn small" disabled aria-disabled="true">Retry</button></td></tr>
              <tr><td><button class="member-link"><b>Ama Mensah</b><small>M-1001</small></button></td><td>announce</td><td>Email</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge ok">sent</span></div></td><td class="num">1</td><td class="mono">a•••@example.org</td><td class="nw">18 Nov 14:00</td><td class="nw">18 Nov 14:01</td><td><button class="btn small">Replay</button></td></tr>
              <tr><td><button class="member-link"><b>Kofi Appiah</b><small>M-1008</small></button></td><td>starts</td><td>SMS</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge ok">sent</span></div></td><td class="num">1</td><td class="mono">+234•••••0142</td><td class="nw">29 Nov 08:30</td><td class="nw">29 Nov 08:31</td><td><button class="btn small" disabled aria-disabled="true">Replay</button></td></tr>
            </tbody>
          </table>
        </div>
        <div class="panel-foot">8 of 837 rows in view: all six failures and two sent rows. A retry re-checks the member’s live blocks, mutes and controls, so it can end skipped - and while SMS is off every SMS retry or replay is refused <span class="mono">delivery_not_retryable</span>, which is why the five SMS verbs are disabled (FR-92). The email failure is provider rejected, which is terminal. Replay is one delivery at a time and is refused for a \`change\` notice. Destinations are masked.</div>
      </section>
        </div>
        <aside class="rail" aria-label="The plan at a glance">
      >
      
      <div class="history-line">
        <div><span class="hl-title">History</span><span class="hl-note">3 earlier revisions · nothing deleted</span></div>
        <button class="expander" aria-expanded="false" aria-label="Show the 3 earlier revisions">
          <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="m2.6 4.3 3.4 3.5 3.4-3.5" /></svg>
        </button>
      </div>
        </aside>
      </div>`;

/* 28 draws the strip page; 31 opens the composer over the plain page. The flag is the only
   difference the caller makes; both bodies are the signed drawings. */
const planInForce = ({ variant = 'strip' } = {}) =>
  variant === 'plain' ? signedPlanPlainBody : signedPlanStripBody;

/* 31 - the composer's Why step: the reason template, the reason, and the register's note read-only.
   It is the first of three steps; the pane and the dialog foot carry the step verbs. */
const changeNoticeOverlay = `<div class="overlay page" style="padding-top:36px">
        <div class="dialog" style="width: 720px">
          <div class="dialog-head"><h2>Send a change notice - Sunday Service</h2><button class="dialog-close" aria-label="Close">x</button></div>
          <div class="dialog-summary">
            <p class="dialog-context">Sun 13 Dec 2026, 09:00-11:30 - Auditorium - <b>already sent: announce</b> - <b>stopped: reminder, starts</b> - SMS off for this event</p>
          </div>
          <div class="wizard-body">
          <nav class="v-stepper" aria-label="Form steps">
<div class="v-step current" aria-current="step"><div class="bubble">1</div><div class="v-label"><b>Why</b><span>what changed</span></div></div>
            <div class="v-connector" aria-hidden="true"></div>
<div class="v-step "><div class="bubble">2</div><div class="v-label"><b>Content</b><span>what each channel sends</span></div></div>
            <div class="v-connector" aria-hidden="true"></div>
<div class="v-step "><div class="bubble">3</div><div class="v-label"><b>Review and send</b><span>counts, timing, send</span></div></div>
          </nav>
            <div class="wizard-pane">
            <div class="field">
              <label for="reason-template">Reason template</label>
              <select id="reason-template" style="width:100%;height:32px;border:1px solid var(--control-line);border-radius:4px;padding:0 8px;background:var(--field);font:inherit;font-size:12.5px">
                <option>Cancellation - weather (roofing work)</option>
                <option>Cancellation - venue unavailable</option>
                <option>Cancellation - leader unavailable</option>
                <option>Public holiday</option>
                <option>From scratch</option>
              </select>
            </div>

            <div class="field">
              <label for="reason-text">Reason for the change</label>
              <textarea class="input" id="reason-text" rows="2" style="height:auto;padding:7px">Roofing work is still under way, so the auditorium is not ready.</textarea>
              <p class="note" style="margin-top:4px">Fills <span class="mono">{{reason}}</span> - the only free text the assisted path asks for.</p>
            </div>

            <div class="lock-banner" style="margin:0"><span><b>The register's note</b> - not sent: "Roofing work is still under way, so the auditorium is not ready for a 09:00 start."</span></div>
            </div>
          </div>
          <div class="dialog-foot">
            <button class="btn">Close</button><span class="spacer"></span><button class="btn" disabled>Previous</button><button class="btn primary">Next</button>
          </div>
        </div>
      </div>`;

/* 28's Instances / Deliveries / Change notices strip is a drawn tablist; the script keeps the pages
   switchable without changing the initial render (Instances is selected). */
const planTabsScript = `<script>
  document.querySelectorAll('.plan-tabs button').forEach(function (button) {
    button.addEventListener('click', function () {
      document.querySelectorAll('.plan-tabs button').forEach(function (b) {
        b.setAttribute('aria-selected', String(b === button));
      });
      document.getElementById('instances').hidden = button.dataset.view !== 'instances';
      document.getElementById('deliveries').hidden = button.dataset.view !== 'deliveries';
      document.getElementById('notices').hidden = button.dataset.view !== 'notices';
    });
  });
</script>`;

/*
 * 28, re-cut for the Plans amendment (2026-12-12): the in-force plan page with the deferred
 * surfaces removed - no Send controls section, no tab strip, no Deliveries content, no composer or
 * notice verb anywhere. What remains is the status page: the plan line, an Instances section (the
 * in-force revision, cancelled rows kept with their reason, no retry verb this round), and the rail
 * - Event, Plan (the sending revision and Re-freeze inline), the cancelled-date count line with no
 * verb, and History.
 */
const builtInstanceRows = [
  ['announce', '— · at revise', 'Sent', '18 Nov 14:00', '279', '271', '4', '4'],
  ['reminder', '29 Nov 2026', 'Sent', '28 Nov 09:00', '279', '273', '5', '1'],
  ['starts', '29 Nov 2026', 'Sent', '29 Nov 08:30', '279', '268', '10', '1'],
  ['reminder', '6 Dec 2026', 'Scheduled', '5 Dec 09:00', '151', '—', '—', '—'],
  ['starts', '6 Dec 2026', 'Scheduled', '6 Dec 08:30', '151', '—', '—', '—'],
  ['reminder', { date: '13 Dec 2026', reason: 'roofing work' }, 'Cancelled', '—', '—', '—', '—', '—'],
  ['starts', { date: '13 Dec 2026', reason: 'roofing work' }, 'Cancelled', '—', '—', '—', '—', '—'],
  ['reminder', '20 Dec 2026', 'Scheduled', '19 Dec 09:00', '151', '—', '—', '—'],
  ['starts', '20 Dec 2026', 'Scheduled', '20 Dec 08:30', '151', '—', '—', '—'],
];

const builtInstancesSection = () => `      <section class="panel" id="instances">
        <div class="panel-head">
          <h2>Instances</h2>
          <span class="meta">7 active · 3 kinds · 4 occurrences</span>
        </div>
        <div class="panel-body">
          <table class="grid-table" style="table-layout:fixed" aria-label="Plan instances">
            <colgroup><col style="width: 12%" /><col style="width: 30%" /><col style="width: 12%" /><col style="width: 14%" /><col style="width: 8%" /><col style="width: 8%" /><col style="width: 8%" /><col style="width: 8%" /></colgroup>
            <thead><tr><th>Kind</th><th>Occurrence</th><th>Status</th><th>Resolved</th><th class="num">Deliveries</th><th class="num">Sent</th><th class="num">Skipped</th><th class="num">Failed</th></tr></thead>
            <tbody>
${builtInstanceRows
  .map((row) => {
    const occurrence =
      typeof row[1] === 'string'
        ? row[1]
        : `<div class="cell-stack" style="align-items:flex-start"><span>${row[1].date}</span><small>cancelled - occurrence cancelled</small><small>${row[1].reason}</small></div>`;
    const status = `<span class="grid-status${row[2] === 'Cancelled' ? ' cancelled' : ''}">${row[2]}</span>`;
    return `              <tr><td>${row[0]}</td><td>${occurrence}</td><td>${status}</td><td class="mono nw">${row[3]}</td><td class="num">${row[4]}</td><td class="num">${row[5]}</td><td class="num">${row[6]}</td><td class="num">${row[7]}</td></tr>`;
  })
  .join('\n')}
            </tbody>
          </table>
          <p class="note" style="margin-top:10px">Each of the three fired instances wrote <b>128 inbox messages</b> beside its 279 deliveries, because every slot carries an SMS body and the inbox inherits it (FR-70, FR-84). Each pending instance writes <b>151 deliveries</b> - email 97 and WhatsApp 54 - and still 128 inbox rows, because SMS is off and the inbox row is written all the same (FR-91). A cancelled occurrence keeps its rows and reads <b>cancelled - occurrence cancelled</b> with the reason beneath. The inbox is the member’s readable copy, not one of the deliveries.</p>
        </div>
        <div class="panel-foot">The instance is the unit the fan-out turns into inbox messages, and its deliveries follow. A cancelled occurrence produces no instance; an occurrence generated after the revision went in force still materialises, inside the 366 cap and the 90-day horizon (FR-5). This section lists the revision in force.</div>
      </section>`;

/* --------------------------------------------------------------------------------------------
 * U4a (round notifications-u4a-plan-page, 2026-12-15): the plan page made whole.
 *
 * The ported page (#346) carried the head, the plan line, Instances and Revisions; U4a adds the
 * **Send controls** section, the **Deliveries** and **Change notices** tabs and the **Poster
 * designs** panel (AC-92, FR-22, FR-30, FR-90). One fixture still runs through every state:
 * Sunday Service in force at plan revision r4 on Sunday announcement r7, 128 of 150 recipients,
 * SMS off for this event since 2 Dec 2026, 14:02, next send 5 Dec 2026, 09:00.
 *
 *   send controls   one live control - the SMS channel - read out on its card and listed with its
 *                   author, instant and Revoke; one Add control for the kind, slot and channel axes
 *   deliveries      837 rows written by the three fired instances; the 8 drawn are the 6 failures
 *                   and 2 sent rows, grouped by the instance they belong to, because the read's rows
 *                   carry `instanceId` and one instance's failed set assembles client-side
 *   designs         Default own, announce own, reminder inherits the Default, starts marks none -
 *                   so a Default write re-points the reminder's 2 future sends and nothing else
 *   notices         two sent: one Now (2 Dec, after the control went on) and one With the plan
 *                   (28 Nov, before it), so their per-channel counts differ by what SMS reached
 *
 * The four channel cards are a readout, not a switch: the page's two verbs are Revoke on a live
 * control and Add control, which is how either card's state is changed (AC-92, FR-90).
 * ------------------------------------------------------------------------------------------ */
const posterSvg = ({ bg, edge, ink, sub, title, date, foot }) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 252" role="img">
          <rect width="480" height="252" fill="${bg}" />
          <rect x="16" y="16" width="448" height="220" fill="none" stroke="${edge}" stroke-width="1.2" />
          <text x="34" y="52" font-family="Segoe UI, Arial, sans-serif" font-size="10" letter-spacing="3" fill="${sub}">GRACE CHAPEL</text>
          <text x="34" y="112" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="600" fill="${ink}">${title}</text>
          <rect x="34" y="130" width="54" height="2.5" fill="${edge}" />
          <text x="34" y="166" font-family="Segoe UI, Arial, sans-serif" font-size="20" font-weight="600" fill="${ink}">${date}</text>
          <text x="34" y="196" font-family="Segoe UI, Arial, sans-serif" font-size="13" fill="${sub}">${foot}</text>
        </svg>`,
  )}`;

const posterDefault = posterSvg({
  bg: '#123a5c',
  edge: '#6ba7dd',
  ink: '#ffffff',
  sub: '#9dc9f5',
  title: 'Sunday Service',
  date: 'Every Sunday · 09:00',
  foot: 'Auditorium · all are welcome',
});

const posterAnnounce = posterSvg({
  bg: '#3c2a52',
  edge: '#b79ad8',
  ink: '#ffffff',
  sub: '#d8c7ea',
  title: 'Advent at Grace',
  date: 'From 29 Nov 2026',
  foot: 'Sundays · 09:00–11:00 · Auditorium',
});

/* The U4b sitting's page rules: the notices tab's empty state and the door's menu. Kept out of
   u4aCss so the signed plan-page family's HTML does not move. */
const u4bCss = `
      .combo-empty { padding: 9px 10px; border-top: 1px solid var(--hair); color: var(--muted); font-size: 11.5px; line-height: 15px; }
      /* The date's one action: a trailing primary at the group's foot, right-aligned like a dialog foot. */
      .date-action { display: flex; justify-content: flex-end; margin-top: 8px; }
      /* The cancelled date's rows: content left, one action column right, every verb sharing its edge. */
      .cancel-rows { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 6px 8px; }
      .cancel-rows .note { grid-column: 1 / -1; margin: 0 0 2px; }
      .cancel-rows .who { font-size: 12px; line-height: 16px; }
      .cancel-rows .who b { font-weight: 600; }
      .cancel-rows .who span { color: var(--muted); }
      .cancel-rows .who.full { grid-column: 1 / -1; }
      .cancel-rows .btn { justify-self: end; }
      /* The dialog foot: the buttons are one group at the trailing edge, primary rightmost. The lifted composer sheet sets no justification of its own, so it is named here. */
      .overlay .dialog .wizard-body > .dialog-foot { grid-column: 1 / -1; }
      .empty-state { display: flex; flex-direction: column; gap: 6px; padding: 26px 20px; border: 1px dashed var(--line); border-radius: 6px; background: var(--field); color: var(--ink-2); font-size: 12.5px; line-height: 18px; }
      .empty-state b { color: var(--ink); font-size: 13px; }
      .door-menu { position: absolute; right: 0; top: 32px; z-index: 8; width: 300px; padding: 6px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14); }
      .door-cap { padding: 6px 8px 8px; color: var(--muted); font-size: 10.5px; line-height: 14px; }
      .door-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; padding: 7px 8px; border: 0; border-radius: 6px; background: none; color: var(--ink); font: inherit; font-size: 12.5px; text-align: left; cursor: pointer; }
      .door-row:hover { background: var(--field); }
      .door-row .tag { color: var(--ink-2); font-size: 11px; }
      .door-row .tag.muted { color: var(--muted); }
`;

const u4aCss = `
      /* The Poster designs panel: one row per key - its label, the poster it resolves to, the
         resolution word and the row's menu (AC-92, FR-22). */
      /* The four cards keep one rhythm: the channel cards carry a state pill, the Inbox card (not a
         channel) keeps the same row empty so the four counts sit on one line. */
      .chan-card .switch-row { min-height: 20px; }
      /* The Send controls live in the 330 px rail: the four cards pair up two by two, and the live
         control is one stacked row - its axis and badge, its note, then its author and the verb. */
      .rail .chan-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
      .rail .chan-card { padding: 8px 10px; }
      .rail .chan-card h3 { font-size: 12px; }
      .rail .chan-card .chan-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .rail .chan-card .n { margin-top: 2px; font-size: 18px; line-height: 22px; }
      .rail .chan-card .l { font-size: 10.5px; line-height: 13px; }
      .rail .chan-card .row { margin-top: 5px; }
      /* A Fluent switch at the shell's 40 x 20: on is the brand, off a muted knob on the surface. The
         three sending channels carry one; the inbox card carries none, because it cannot be
         suppressed on its own. */
      .sw { position: relative; display: inline-block; width: 40px; height: 20px; flex: none; border: 1px solid var(--muted); border-radius: 999px; background: transparent; }
      .sw::after { content: ""; position: absolute; left: 2px; top: 2px; width: 14px; height: 14px; border-radius: 50%; background: var(--muted); }
      .sw.on { border-color: var(--brand); background: var(--brand); }
      .sw.on::after { left: auto; right: 2px; background: #fff; }
      .live-row { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 8px; margin-top: 10px; padding-top: 10px; border-top: 1px solid var(--hair); font-size: 12px; }
      .live-row .ax { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; }
      .live-row .note-line { width: 100%; color: var(--ink-2); }
      .live-row .who { color: var(--muted); font-size: 11px; }
      .live-row .spacer { flex: 1; }
      .dialog textarea::placeholder { color: var(--muted); }
      /* The event's facts on one band across the page, under the plan line: five label/value fields
         in a single row, so the strip costs two text lines where the rail panel cost five rows. */
      .event-strip { margin-bottom: 14px; }
      .event-strip .panel-head { padding: 9px 13px 7px; }
      .event-strip .panel-head h2 { font-size: 14px; }
      .event-strip .panel-body { padding: 8px 13px 9px; }
      .event-fields { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0 24px; }
      .event-fields .f { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
      .event-fields .f .lbl { color: var(--muted); font-size: 10.5px; line-height: 14px; }
      .event-fields .f .val { font-size: 12.5px; line-height: 17px; }
      /* The Poster designs tab: the Default poster panel beside the slot grid, and one two-line row
         per slot - its key and descriptor with the poster it resolves to at the right, then the
         Inherit checkbox and the poster verb. No row carries a menu. */
      .pd-grid { display: grid; grid-template-columns: minmax(0, 1fr) 226px; gap: 16px; align-items: start; }
      .pd-rows { display: flex; flex-direction: column; min-width: 0; }
      .pd-row { display: grid; grid-template-columns: minmax(0, 1fr) 96px; gap: 4px 14px; padding: 10px 0; border-top: 1px solid var(--hair); }
      .pd-row:first-child { border-top: 0; padding-top: 2px; }
      .pd-head { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .pd-head b { font-size: 12.5px; font-weight: 600; }
      .pd-head small { color: var(--muted); font-size: 11px; line-height: 14px; }
      .pd-shot { width: 96px; height: 50px; border: 1px solid var(--hair); border-radius: 4px; object-fit: cover; background: var(--field); }
      .pd-shot.none { display: grid; place-items: center; border-style: dashed; border-color: var(--control-line); color: var(--muted); font-size: 10px; line-height: 12px; text-align: center; }
      .pd-controls { grid-column: 1 / -1; display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
      .pd-controls .cb { display: inline-flex; align-items: center; gap: 7px; font-size: 12px; }
      .pd-controls .cb.off { color: var(--muted); }
      .cbox.dis { border-color: var(--control-line); background: var(--field); opacity: .55; }
      .pd-default { display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); }
      .pd-default h3 { margin: 0; font-size: 12.5px; font-weight: 600; }
      .pd-default .meta { margin-top: -4px; color: var(--muted); font-size: 11px; }
      .pd-default .pd-shot { width: 100%; height: auto; }
      .pd-default .facts { color: var(--ink-2); font-size: 11px; line-height: 15px; }
      .pd-default .verbs { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
      /* The design dialog's staged file: its thumbnail, then the name and its facts on one line,
         and the one verb on the row. */
      .staged { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 1px solid var(--control-line); border-radius: 6px; background: var(--field); }
      .staged img { width: 76px; height: 40px; border-radius: 3px; object-fit: cover; }
      .staged .file { display: block; flex: 1; min-width: 0; font-size: 12.5px; color: var(--ink-2); }
      .staged .file b { color: var(--ink); font-weight: 600; }
      .staged .file small { display: block; margin-top: 1px; color: var(--muted); font-size: 11px; line-height: 14px; }
      .staged .file .sep { color: var(--muted); }
      .staged .spacer { flex: 1; }
      /* The design dialog's refusal: the MessageBar's error tone, one step from the info bar. */
      .msgbar.error { border-color: #f0c8b4; background: #fdf3ef; color: #6b2a12; }
      /* The design dialog's upload toolkit: the drop zone the officer sees before a file is chosen,
         with Browse beside it and the accepted types and the poster's own shape beneath. */
      .dropzone { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border: 1px dashed var(--control-line); border-radius: 6px; background: var(--field); }
      .dropzone .dz-icon { display: grid; place-items: center; width: 32px; height: 32px; flex: none; border-radius: 6px; background: var(--surface); color: var(--muted); }
      .dropzone .dz-text { display: flex; flex-direction: column; gap: 2px; font-size: 12.5px; }
      .dropzone .dz-text b { font-weight: 600; }
      .dropzone .dz-text small { color: var(--muted); font-size: 11px; line-height: 14px; }
      .dropzone .spacer { flex: 1; }
      /* The Deliveries tab's instance tree: the parent row carries the chevron, the kind, its
         summary and its one retry; the child rows indent under the kind (AC-92, FR-53). */
      .grid-table tr.inst-head td { padding: 6px 8px; border-top: 1px solid var(--line); background: var(--canvas); color: var(--ink); font-size: 12px; }
      .grid-table tr.inst-head:first-child td { border-top: 0; }
      .grid-table tr.inst-head .inst-line { display: flex; flex-direction: row; align-items: center; gap: 8px; }
      .grid-table tr.inst-head .inst-line .kind { font-weight: 600; }
      .grid-table tr.inst-head .inst-line .sum { color: var(--ink-2); }
      .grid-table tr.inst-head .spacer { flex: 1; }
      .grid-table tr.inst-head .twisty { display: inline-grid; place-items: center; width: 20px; height: 20px; flex: none; padding: 0; border: 0; border-radius: 4px; background: none; color: var(--ink-2); cursor: pointer; }
      .grid-table tr.tree-child td { background: var(--surface); }
      .grid-table tr.tree-child td:first-child { padding-left: 36px; }
      /* The Instances tab's occurrence groups: the date, its count, its status, its next send and -
         only when above zero - its failed count, on the group's header band (AC-92's grouping
         clause). The today divider is a ruled label between the last past group and the first
         upcoming one. */
      .grid-table tr.inst-head .g-date { font-weight: 600; }
      .grid-table tr.inst-head .g-count { color: var(--ink-2); }
      .grid-table tr.inst-head .g-next { color: var(--muted); }
      .grid-table tr.inst-head .g-failed { color: #c43501; }
      .grid-table tr.inst-head .g-reason { color: var(--ink-2); }
      .grid-table tr.today-row td { padding: 3px 8px; border-top: 1px solid var(--hair); border-bottom: 1px solid var(--hair); background: var(--surface); }
      .grid-table tr.today-row .today-mark { display: flex; align-items: center; gap: 10px; color: var(--brand); font-size: 11px; font-weight: 600; line-height: 15px; }
      .grid-table tr.today-row .today-mark::before, .grid-table tr.today-row .today-mark::after { content: ""; flex: 1; height: 1px; background: color-mix(in srgb, var(--brand) 30%, var(--surface)); }
      .grid-table tr.branch-foot td { padding: 6px 8px; border-top: 1px solid var(--line); background: var(--surface); }
      .grid-table tr.branch-foot .inst-line { display: flex; flex-direction: row; align-items: center; gap: 10px; }
      .grid-table tr.branch-foot .g-failed { color: #c43501; }
`;

/* The Send controls panel: in the rail, under the Plan panel, because the controls bend the counts
   the plan line and the cards read. Four channel cards as a readout of what each channel resolves
   and what will actually send, the live control with its note, author, instant and Revoke, and the
   one verb that adds another (FR-90, FR-93, AC-92). */
const railSendControlsPanel = () => panel(
  'Send controls',
  '1 live',
  `          <div class="chan-cards">
            <div class="chan-card">
              <div class="chan-top"><h3>Email</h3><span class="sw on" role="switch" aria-checked="true" aria-label="Email is on"></span></div>
              <div class="n count">97</div><div class="l">recipients</div>
            </div>
            <div class="chan-card">
              <div class="chan-top"><h3>WhatsApp</h3><span class="sw on" role="switch" aria-checked="true" aria-label="WhatsApp is on"></span></div>
              <div class="n count">54</div><div class="l">recipients</div>
            </div>
            <div class="chan-card off">
              <div class="chan-top"><h3>SMS</h3><span class="sw" role="switch" aria-checked="false" aria-label="SMS is suppressed"></span></div>
              <div class="n count">128</div><div class="l">suppressed · <b>0 will send</b></div>
            </div>
            <div class="chan-card">
              <div class="chan-top"><h3>Inbox</h3><span class="badge">not a channel</span></div>
              <div class="n count">128</div><div class="l">copies always written</div>
            </div>
          </div>
          <p class="note" style="margin-top:10px">A <b>channel</b> control skips that channel’s deliveries and the inbox row is still written from the slot’s SMS body; a <b>kind</b> or <b>slot</b> control stops the instance and its inbox row (FR-91). Counts are <b>live</b> - read at fan-out and again at delivery - so they can fall without a revision (FR-92).</p>
          <div class="live-row">
            <span class="ax">Channel · SMS <span class="badge">off</span></span>
            <span class="note-line">“SMS budget this month”</span>
            <span class="who">A. Mensah · 2 Dec 2026, 14:02</span>
            <span class="spacer"></span>
            <button class="btn small">Revoke</button>
          </div>`,
  '',
  `          <h2>Send controls</h2>
          <span class="meta">1 live · not yet sent</span>
          <div class="right"><button class="btn small">Add control</button></div>`,
);

/* The event's own facts, spread across the full page width directly under the plan line - the slot
   between the plan line and the plan grid, spanning the main column and the rail edge to edge. The
   rail Event panel's five fields, one band: the page head reads identity, then the plan, then the
   event, and the rail is left to the sending side (AC-92's rail carries no KPI grid and no counts
   block, and the Event panel was the only identity it held). */
const eventStripPanel = () => `      <section class="panel event-strip" aria-label="The event">
        <div class="panel-head">
          <h2>Event</h2>
          <span class="meta">active · weekly</span>
          <div class="right"><button class="link">Open the event</button></div>
        </div>
        <div class="panel-body">
          <div class="event-fields">
            <span class="f"><span class="lbl">Cycle</span><span class="val">weekly on Sunday</span></span>
            <span class="f"><span class="lbl">Next occurrence</span><span class="val">6 Dec 2026, 09:00-11:00</span></span>
            <span class="f"><span class="lbl">Venue</span><span class="val">Auditorium</span></span>
            <span class="f"><span class="lbl">Audience</span><span class="val">Everyone · 150 members</span></span>
            <span class="f"><span class="lbl">Status</span><span class="val">Active</span></span>
          </div>
        </div>
      </section>`;

/* Instances, Deliveries, Change notices - the three the AC names - then Poster designs, the page's
   one authoring surface, and Revisions, the plans amendment's ledger, at the trailing edge. */
const planTabStrip = (tab) => {
  const tabs = [
    ['instances', 'Instances'],
    ['deliveries', 'Deliveries'],
    ['notices', 'Change notices'],
    ['designs', 'Poster designs'],
    ['revisions', 'Revisions'],
  ];
  return `      <div class="plan-tabs" role="tablist" aria-label="Instances, deliveries, change notices, poster designs and revisions">
${tabs.map(([key, label]) => `        <button role="tab" aria-selected="${String(key === tab)}" data-view="${key}">${label}</button>`).join('\n')}
      </div>`;
};

/* This plan's deliveries, grouped by the instance each row belongs to: 6 failures and 2 sent rows
   of 837, the instance header naming the failed count and carrying that instance's one retry
   (AC-92, FR-53). A delivery's own retry and replay live on the Deliveries landing and in the
   member drawer, never here. */
const planDeliveryGroups = [
  {
    instance: 'announce',
    when: '18 Nov 2026, 14:00',
    failed: 4,
    rows: [
      ['Emeka Balogun', 'M-0577', 'Email', 'failed', 'provider rejected · terminal', '1', 'b•••@example.org', '18 Nov 14:00', '—'],
      ['Adaeze Okonkwo', 'M-0431', 'SMS', 'failed', 'transport_unavailable · retry refused', '2', '+234•••••0188', '18 Nov 14:00', '—'],
      ['Tunde Fashola', 'M-0803', 'SMS', 'failed', 'transport_unavailable · retry refused', '2', '+234•••••0330', '18 Nov 14:00', '—'],
      ['Halima Yusuf', 'M-0602', 'SMS', 'failed', 'transport_unavailable · retry refused', '4', '+234•••••0311', '18 Nov 14:00', '—'],
      ['Ama Mensah', 'M-1001', 'Email', 'sent', '', '1', 'a•••@example.org', '18 Nov 14:00', '18 Nov 14:01'],
    ],
  },
  {
    instance: 'reminder',
    when: '29 Nov 2026',
    failed: 1,
    rows: [
      ['Ngozi Adeyemi', 'M-0718', 'SMS', 'failed', 'transport_unavailable · retry refused', '3', '+234•••••0417', '28 Nov 09:00', '—'],
    ],
  },
  {
    instance: 'starts',
    when: '29 Nov 2026',
    failed: 1,
    rows: [
      ['Yaw Darko', 'M-1006', 'SMS', 'failed', 'transport_unavailable · retry refused', '2', '+234•••••0203', '29 Nov 08:30', '—'],
      ['Kofi Appiah', 'M-1008', 'SMS', 'sent', '', '1', '+234•••••0142', '29 Nov 08:30', '29 Nov 08:31'],
    ],
  },
];

/* The chevrons are Fluent's own geometry - ChevronRightRegular and ChevronDownRegular, the paths
   read out of `@fluentui/react-icons` - at the shell's 16 px icon size. */
const chevronRight = `<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M7.65 4.15c.2-.2.5-.2.7 0l5.49 5.46c.21.22.21.57 0 .78l-5.49 5.47a.5.5 0 0 1-.7-.71L12.8 10 7.65 4.85a.5.5 0 0 1 0-.7" /></svg>`;
const chevronDown = `<svg viewBox="0 0 20 20" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M15.85 7.65c.2.2.2.5 0 .7l-5.46 5.49a.55.55 0 0 1-.78 0L4.15 8.35a.5.5 0 1 1 .7-.7L10 12.8l5.15-5.16c.2-.2.5-.2.7 0" /></svg>`;

const planDeliveriesTab = () => panel(
  'Deliveries',
  '8 rows of 837 · 3 instances · 5 retryable',
  `          <table class="grid-table dense" aria-label="This plan's deliveries, one branch per instance">
            <colgroup><col style="width: 21%" /><col style="width: 8%" /><col style="width: 23%" /><col style="width: 7%" /><col style="width: 15%" /><col style="width: 13%" /><col style="width: 13%" /></colgroup>
            <thead><tr><th>Member</th><th>Channel</th><th>Status</th><th class="num">Attempts</th><th>Destination</th><th>Created</th><th>Sent</th></tr></thead>
            <tbody>
${planDeliveryGroups
  .map(
    (group) => `              <tr class="inst-head"><td colspan="7"><div class="inst-line"><button class="twisty" aria-expanded="${String(!group.collapsed)}" aria-label="${
      group.collapsed ? 'Expand' : 'Collapse'
    } the ${group.instance} instance">${group.collapsed ? chevronRight : chevronDown}</button><span class="kind">${group.instance}</span><span class="sum">· ${group.when} · <b>${group.failed} failed</b> · ${group.rows.length} ${
      group.rows.length === 1 ? 'delivery' : 'deliveries'
    }</span></div></td></tr>
${
  group.collapsed
    ? ''
    : `${group.rows
        .map(
          (row) => `              <tr class="tree-child"><td><button class="member-link"><b>${row[0]}</b><small>${row[1]}</small></button></td><td>${row[2]}</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge${row[3] === 'failed' ? ' bad' : ' ok'}">${row[3]}</span>${row[4] ? `<small>${row[4]}</small>` : ''}</div></td><td class="num">${row[5]}</td><td class="mono">${row[6]}</td><td class="nw">${row[7]}</td><td class="nw">${row[8]}</td></tr>`,
        )
        .join('\n')}
              <tr class="branch-foot"><td colspan="7"><div class="inst-line"><span class="spacer"></span><button class="btn small">Retry the ${group.failed} failed from this instance</button></div></td></tr>`
}`,
  )
  .join('\n')}
            </tbody>
          </table>`,
  'A read-only trace of this plan’s deliveries, one branch per instance: the 6 failures and 2 sent rows out of 837. A delivery’s own retry and replay live on the <button class="link">Deliveries landing</button>, filtered to this event, and in the member drawer - never here; what each branch offers is one retry over its failed rows. Either retry re-checks the member’s live blocks, mutes and controls, so while the SMS control is on every SMS retry ends refused <span class="mono">delivery_not_retryable</span> - the five retryable failures here are all SMS - and the email failure is provider rejected, which is terminal (FR-52, FR-53, FR-92). Every branch is expanded here; a branch whose rows are all terminal and none failed starts collapsed. Destinations are masked.',
  `          <h2>Deliveries</h2>
          <span class="meta">8 rows of 837 · 3 instances · 5 retryable</span>
          <div class="right"><button class="btn small">Retry the 5 retryable failures</button></div>`,
);

/* The plan's change notices, newest first: each row names its date, title, timing, status with the
   per-channel counts, reason label, author and instant (AC-92, FR-19, FR-83). */
const planNoticeRows = [
  ['20 Dec 2026', 'Service moves to 15:00 for this date', 'Now', 'sent', 'Email 97 · WhatsApp 54 · SMS 0 · Inbox 128', 'Public holiday', 'A. Mensah', '2 Dec 2026', '15:40'],
  ['29 Nov 2026', 'Doors open at 08:45, not 09:00', 'With the plan', 'sent', 'Email 97 · WhatsApp 54 · SMS 128 · Inbox 128', 'Start time was wrong', 'A. Mensah', '28 Nov 2026', '09:00'],
];

/* The general door's menu (grill Q5): every event date from today, inside the 90-day window, with a
   cancelled date marked and the dates that carry no notifications named as such. */
const NOTICE_DOOR_MENU = `            <div class="door-menu" role="menu" aria-label="Dates from today, within 90 days">
              <div class="door-cap">From today, within 90 days · to 2 Mar 2027</div>
              <button class="door-row" role="menuitem"><span class="d">Sun 13 Dec 2026</span><span class="tag">cancelled · roofing work</span></button>
              <button class="door-row" role="menuitem"><span class="d">Sun 20 Dec 2026</span><span class="tag">scheduled</span></button>
              <button class="door-row" role="menuitem"><span class="d">Sun 27 Dec 2026</span><span class="tag muted">no notifications</span></button>
              <button class="door-row" role="menuitem"><span class="d">Sun 3 Jan 2027</span><span class="tag muted">no notifications</span></button>
              <button class="door-row" role="menuitem"><span class="d">Sun 10 Jan 2027</span><span class="tag muted">no notifications</span></button>
            </div>`;

const planNoticesTab = ({ empty = false, doorOpen = false } = {}) => panel(
  'Change notices',
  empty ? 'none sent · nothing yet' : '2 sent · newest first',
  empty
    ? `          <div class="empty-state" role="status">
            <b>No notice has been sent for this plan</b>
            <span>A notice is authored for <b>one date</b>, and a date only needs one when something about it changed. Open <b>Add notice</b> to pick a future date — a cancelled one is offered too, because telling members a date is off is the commonest notice of all.</span>
          </div>`
    : `          <table class="grid-table dense" style="table-layout:fixed" aria-label="The plan's change notices">
            <colgroup><col style="width: 13%" /><col style="width: 23%" /><col style="width: 9%" /><col style="width: 23%" /><col style="width: 10%" /><col style="width: 11%" /><col style="width: 11%" /></colgroup>
            <thead><tr><th>Date</th><th>Notice</th><th>Timing</th><th>Status</th><th>Reason</th><th>Author</th><th>Sent</th></tr></thead>
            <tbody>
${planNoticeRows
  .map(
    (row) => `              <tr><td class="nw">${row[0]}</td><td>${row[1]}</td><td>${row[2]}</td><td><div class="cell-stack" style="align-items:flex-start"><span class="badge ok">${row[3]}</span><small>${row[4]}</small></div></td><td>${row[5]}</td><td>${row[6]}</td><td><div class="cell-stack" style="align-items:flex-start"><span class="nw">${row[7]}</span><small>${row[8]}</small></div></td></tr>`,
  )
  .join('\n')}
            </tbody>
          </table>`,
  'A notice is authored for <b>one date</b>: its words are the reason’s, its values this event’s, and no instance or slot moves. Append-only - a sent notice is never edited or deleted, and a delivery’s retry or replay lives on the Deliveries landing, never here. The newest 50, no pager this round. The 13 Dec date still has no notice; the rail names it.',
  `          <h2>Change notices</h2>
          <span class="meta">${empty ? 'none sent · nothing yet' : '2 sent · newest first'}</span>
          <div class="right" style="position:relative"><button class="btn small" aria-expanded="${String(doorOpen)}">Add notice <span aria-hidden="true">▾</span></button>${doorOpen ? NOTICE_DOOR_MENU : ''}</div>`,
);

/* The Poster designs tab, settled 2026-12-15 (AC-92's design clause): the Default poster in its own
   panel beside the slot grid, then one two-line row per scheduled slot - its key and descriptor with
   the poster it resolves to at the right, then the Inherit checkbox and the poster verb. No row
   carries a menu. `mode` is what the slot resolves to and the panel's counts are read off it:
   Announce holds its own poster (unticked, disabled, Replace poster, Remove poster), Reminder holds
   no entry and so inherits the Default (ticked, Upload a poster), Starts marks none (unticked,
   enabled, Upload a poster, no poster tile). */
const posterSlotRows = [
  {
    key: 'Announce',
    desc: 'at the revise instant · announce, position 1',
    mode: 'own',
    shot: posterAnnounce,
    a11y: 'The Announce poster: Advent at Grace',
    verb: 'Replace poster',
    remove: true,
  },
  {
    key: 'Reminder',
    desc: '1 day before each occurrence · reminder, position 1',
    mode: 'inherit',
    shot: posterDefault,
    a11y: 'The poster the Reminder slot inherits from the default',
    verb: 'Upload a poster',
    remove: false,
  },
  {
    key: 'Starts',
    desc: '30 minutes before each occurrence · starts, position 1',
    mode: 'none',
    shot: null,
    a11y: '',
    verb: 'Upload a poster',
    remove: false,
  },
].map((row) => ({ ...row, inherit: row.mode === 'inherit', disabled: row.mode === 'own' }));

const posterDesignsPanel = () => {
  const total = posterSlotRows.length;
  const own = posterSlotRows.filter((row) => row.mode === 'own').length;
  const inheriting = posterSlotRows.filter((row) => row.inherit).length;
  const without = posterSlotRows.filter((row) => row.mode === 'none').length;
  return `      <section class="panel" id="poster-designs">
        <div class="panel-head">
          <h2>Poster designs</h2>
          <span class="meta">${total} slots · ${own} own · ${inheriting} inheriting · ${without} without a poster</span>
        </div>
        <div class="panel-body">
          <div class="pd-grid">
            <div class="pd-rows">
${posterSlotRows
  .map(
    (row) => `              <div class="pd-row">
                <span class="pd-head"><b>${row.key}</b><small>${row.desc}</small></span>
                ${
                  row.shot
                    ? `<img class="pd-shot" src="${row.shot}" alt="${row.a11y}" />`
                    : '<span class="pd-shot none">no poster<br />text only</span>'
                }
                <div class="pd-controls">
                  <span class="cb${row.disabled ? ' off' : ''}"><span class="cbox${
                    row.inherit ? ' on' : ''
                  }${row.disabled ? ' dis' : ''}" role="checkbox" aria-checked="${String(
                    row.inherit,
                  )}"${row.disabled ? ' aria-disabled="true"' : ''} aria-label="Inherit the default poster for ${row.key}">${
                    row.inherit ? tick : ''
                  }</span>Inherit the default poster</span>
                  <button class="btn small">${row.verb}</button>
                  ${row.remove ? '<button class="link">Remove poster</button>' : ''}
                </div>
              </div>`,
  )
  .join('\n')}
            </div>
            <aside class="pd-default" aria-label="The plan's default poster">
              <h3>Default poster</h3>
              <span class="meta">${inheriting === 1 ? '1 slot inherits it' : inheriting === 0 ? 'No slot inherits it' : `${inheriting} slots inherit it`}</span>
              <img class="pd-shot" src="${posterDefault}" alt="The default poster: Sunday Service, every Sunday 09:00, Auditorium" />
              <span class="facts">advent-2026-poster.webp<br />1200 × 630 · 412 KB</span>
              <span class="verbs"><button class="btn small">Replace poster</button><button class="link">Remove poster</button></span>
            </aside>
          </div>
        </div>
        <div class="panel-foot">A poster belongs to this plan, not to the template: the words are the template’s, the images are the plan’s (FR-22). A slot either inherits the Default poster or holds its own; with neither it sends without one. Unticking <b>Inherit</b> keeps this slot without a poster on every date, even after a default poster is uploaded. Each save writes the <b>next plan revision in force</b> and names it in one line. WebP, JPEG or PNG up to 2 MiB, stored as uploaded and never converted.</div>
      </section>`;
};

/* The Instances tab, grouped by occurrence (AC-92's grouping clause; the U4a layout amendment):
   the undated At revise group pinned first, then one group per occurrence date ascending, a today
   divider between the last past group and the first upcoming one, and rows inside a group in send
   order. A group starts collapsed when every row is terminal and none failed - the 13 Dec
   cancellation, whose reason the header band quotes once - and expanded otherwise. Counts: 9 rows
   (7 in the queue + the cancelled pair kept), 1 + 2 + 2 + 2 + 2 across five groups, 4 + 2 + 0 + 0 +
   0 = 6 failed, 3 occurrences (the cancelled date excluded from that count; At revise is undated). */
const planInstanceGroups = [
  {
    date: 'At revise',
    stamp: '18 Nov 2026, 14:00',
    count: 1,
    status: ['ok', 'Sent'],
    next: '',
    failed: 4,
    collapsed: false,
    rows: [['announce', 'Sent', '18 Nov 14:00', '279', '271', '4', '4']],
  },
  {
    date: 'Sun 29 Nov 2026',
    count: 2,
    status: ['ok', 'Sent'],
    next: '',
    failed: 2,
    collapsed: false,
    rows: [
      ['reminder', 'Sent', '28 Nov 09:00', '279', '273', '5', '1'],
      ['starts', 'Sent', '29 Nov 08:30', '279', '268', '10', '1'],
    ],
  },
  { today: '2 Dec 2026' },
  {
    date: 'Sun 6 Dec 2026',
    count: 2,
    status: ['', 'Scheduled'],
    next: '5 Dec 09:00',
    failed: 0,
    collapsed: false,
    rows: [
      ['reminder', 'Scheduled', '5 Dec 09:00', '151', '—', '—', '—'],
      ['starts', 'Scheduled', '6 Dec 08:30', '151', '—', '—', '—'],
    ],
  },
  {
    date: 'Sun 13 Dec 2026',
    count: 2,
    status: ['cancelled', 'Cancelled'],
    reason: 'roofing work',
    next: '',
    failed: 0,
    collapsed: true,
    rows: [
      ['reminder', 'Cancelled', '—', '—', '—', '—', '—'],
      ['starts', 'Cancelled', '—', '—', '—', '—', '—'],
    ],
  },
  {
    date: 'Sun 20 Dec 2026',
    count: 2,
    status: ['', 'Scheduled'],
    next: '19 Dec 09:00',
    failed: 0,
    collapsed: false,
    rows: [
      ['reminder', 'Scheduled', '19 Dec 09:00', '151', '—', '—', '—'],
      ['starts', 'Scheduled', '20 Dec 08:30', '151', '—', '—', '—'],
    ],
  },
];

const instanceGroup = (group) => {
  if (group.today) {
    return `              <tr class="today-row"><td colspan="7"><span class="today-mark">Today · ${group.today}</span></td></tr>`;
  }
  const label = group.stamp ? `${group.date} · ${group.stamp}` : group.date;
  const counts = `${group.count} ${group.count === 1 ? 'instance' : 'instances'}`;
  const next = group.next ? ` · next send ${group.next}` : '';
  const failed = group.failed > 0 ? ` · ${group.failed} failed` : '';
  const reason = group.reason ? ` · ${group.reason}` : '';
  const name = `${label} · ${counts} · ${group.status[1]}${next}${failed}${reason}`;
  const head = `              <tr class="inst-head"><td colspan="7"><div class="inst-line"><button class="twisty" aria-expanded="${String(
    !group.collapsed,
  )}" aria-label="${name}">${group.collapsed ? chevronRight : chevronDown}</button><span class="g-date">${label}</span><span class="g-count">· ${counts}</span><span class="badge${
    group.status[0] ? ` ${group.status[0]}` : ''
  }">${group.status[1]}</span>${group.next ? `<span class="g-next">· next send ${group.next}</span>` : ''}${
    group.failed > 0 ? `<span class="g-failed">· <b>${group.failed} failed</b></span>` : ''
  }${group.reason ? `<span class="g-reason">· ${group.reason}</span>` : ''}</div></td></tr>`;
  if (group.collapsed) return head;
  return `${head}\n${group.rows
    .map(
      (row) => `              <tr class="tree-child"><td>${row[0]}</td><td><span class="grid-status${
        row[1] === 'Cancelled' ? ' cancelled' : ''
      }">${row[1]}</span></td><td class="mono nw">${row[2]}</td><td class="num">${row[3]}</td><td class="num">${row[4]}</td><td class="num">${row[5]}</td><td class="num">${row[6]}</td></tr>`,
    )
    .join('\n')}`;
};

const planInstancesTab = () => panel(
  'Instances',
  '7 in the queue · 3 occurrences · 9 rows, cancelled kept',
  `          <table class="grid-table" style="table-layout:fixed" aria-label="Plan instances, one group per occurrence date">
            <colgroup><col style="width: 20%" /><col style="width: 14%" /><col style="width: 16%" /><col style="width: 12%" /><col style="width: 11%" /><col style="width: 13%" /><col style="width: 14%" /></colgroup>
            <thead><tr><th>Kind</th><th>Status</th><th>Resolved</th><th class="num">Deliveries</th><th class="num">Sent</th><th class="num">Skipped</th><th class="num">Failed</th></tr></thead>
            <tbody>
${planInstanceGroups.map(instanceGroup).join('\n')}
            </tbody>
          </table>
          <p class="note" style="margin-top:10px">Each of the three fired instances wrote <b>128 inbox messages</b> beside its 279 deliveries, because every slot carries an SMS body and the inbox inherits it (FR-70, FR-84). Each pending instance writes <b>151 deliveries</b> - email 97 and WhatsApp 54 - and still 128 inbox rows, because SMS is off and the inbox row is written all the same (FR-91). A cancelled occurrence keeps its rows - expand the group to read them, each reading <b>cancelled</b> without repeating the reason the group quotes once. The inbox is the member’s readable copy, not one of the deliveries.</p>`,
  'The instance is the unit the fan-out turns into inbox messages, and its deliveries follow. One group per occurrence date, the undated At revise group first; a group is collapsed when every row is terminal and none failed, expanded otherwise. A cancelled occurrence produces no instance; one generated after the revision went in force still materialises, inside the 366 cap and the 90-day horizon (FR-5, AC-69). This section lists the revision in force.',
  `          <h2>Instances</h2>
          <span class="meta">7 in the queue · 3 occurrences · 9 rows, cancelled kept</span>
          <div class="right"><span class="meta">Horizon 90 days · 366 instances per plan</span></div>`,
);

/* The Revisions tab, settled 2026-12-15 (AC-92's Revisions clause; the built page's RevisionsPanel):
   the plan's revision history in one full-width grid - Revision, Template, Status, In force since,
   Cancelled, By, Reason, the seven columns the build draws - ordered as the build orders them
   (`order by revision`, oldest first), so the revision in force closes the ledger. A cancelled
   revision carries its cancel reason, author and instant (FR-18); a superseded row and the one in
   force carry neither, and the grid offers no verb - a revision is never edited or deleted. The status
   tones are the product's own badge vocabulary - In force green, Superseded the grey fill, Cancelled
   the plain outline - rather than the build's informative/subtle tints. */
const planRevisionRows = [
  ['r1', 'Sunday announcement · r5', 'Superseded', '21 Oct 2026, 09:10', '—', '—', '—'],
  ['r2', 'Sunday announcement · r6', 'Cancelled', '2 Nov 2026, 14:20', '9 Nov 2026, 16:40', 'A. Mensah', 'Venue double-booked'],
  ['r3', 'Sunday announcement · r6', 'Superseded', '12 Nov 2026, 10:05', '—', '—', '—'],
  ['r4', 'Sunday announcement · r7', 'In force', '18 Nov 2026, 14:00', '—', '—', '—'],
];

const planRevisionsTab = () => panel(
  'Revisions',
  `${planRevisionRows.length} in the history · nothing deleted`,
  `          <table class="grid-table dense" style="table-layout:fixed" aria-label="The plan's revision history">
            <colgroup><col style="width: 8%" /><col style="width: 20%" /><col style="width: 12%" /><col style="width: 16%" /><col style="width: 16%" /><col style="width: 10%" /><col style="width: 18%" /></colgroup>
            <thead><tr><th>Revision</th><th>Template</th><th>Status</th><th>In force since</th><th>Cancelled</th><th>By</th><th>Reason</th></tr></thead>
            <tbody>
${planRevisionRows
  .map(
    (row) => `              <tr><td class="mono nw">${row[0]}</td><td class="nw">${row[1]}</td><td><span class="badge ${
      row[2] === 'In force' ? 'ok' : row[2] === 'Superseded' ? 'superseded' : ''
    }">${row[2]}</span></td><td class="nw">${row[3]}</td><td class="nw">${row[4]}</td><td class="nw">${row[5]}</td><td class="nw">${row[6]}</td></tr>`,
  )
  .join('\n')}
            </tbody>
          </table>`,
  'Each row is one plan revision: the one in force is what sends, a superseded revision gave way to a later one, and a cancelled revision carries the reason, author and instant of the Cancel that ended it (FR-18). A revision is never edited or deleted, and the template’s newer ready revision reaches this plan only through a Revise, which writes the next row rather than rewriting one.',
);

const planTabContent = (tab, { noticesEmpty = false, doorOpen = false } = {}) => {
  if (tab === 'deliveries') return planDeliveriesTab();
  if (tab === 'notices') return planNoticesTab({ empty: noticesEmpty, doorOpen });
  if (tab === 'designs') return posterDesignsPanel();
  if (tab === 'revisions') return planRevisionsTab();
  return planInstancesTab();
};

const planPageU4a = ({ tab = 'instances', noticesEmpty = false, doorOpen = false, cancelledOpen = false } = {}) => `<div class="mock-head">
        <div>
          <div class="mock-crumb"><button class="link">Events</button> / <button class="link">Sunday Service</button></div><div class="mock-title-row"><h1 class="mock-title">Sunday Service</h1><span class="badge ok">In force</span></div>
          <p class="mock-meta">Notifications plan · weekly on Sunday, 09:00-11:00 · Auditorium</p>
          <div class="mock-head-note"><span>This is the notifications plan; the event owns the plan and the template owns the words.</span></div>
        </div>
        <div class="head-controls"><button class="btn ghost">Cancel plan</button></div>
      </div>
      <div class="plan-line">
        <span class="who">since <b>18 Nov 2026, 14:00</b></span>
        <span class="who">frozen <b>Sunday announcement · r7</b></span>
        <span class="who">plan revision <b>r4</b></span>
        <span class="who">next send <b>5 Dec 2026, 09:00</b> · not suppressed</span>
      </div>
${eventStripPanel()}
      <div class="plan-grid">
        <div class="col">
${planTabStrip(tab)}
${planTabContent(tab, { noticesEmpty, doorOpen })}
          <p class="note" style="margin:12px 0 0">This page authors one thing: the posters. The Applies to, the slots and the content live on the template; the plan’s own design set is its exception (FR-22).</p>
        </div>
        <aside class="rail" aria-label="The plan at a glance">
${railSendControlsPanel()}
      <section class="panel">
        <div class="panel-head">
          <h2>Plan</h2>
          <span class="meta">the sending revision</span>
        </div>
        <div class="panel-body">
          <div class="plan-line" style="margin:0">
            <span class="who"><b>6 failed</b> · 5 refused while SMS is off</span>
            <span class="who">SMS off for this event</span>
          </div>
          <div style="margin-top:10px"><p class="plan-live"><b>Sunday announcement has a newer ready revision - r8</b>, published 1 Dec 2026, 14:05. <button class="link">Revise</button> adopts it: r8 changes the schedule, so it writes plan revision r5 and rematerialises the future instances; sent history is untouched.</p></div>
        </div>
      </section>
      ${cancelledOpen ? `<div class="rail-disc">
        <div class="history-line">
          <div><span class="hl-title">Cancelled dates</span><span class="hl-note">1 date · no notice sent</span></div>
          <button class="expander" aria-expanded="true" aria-label="Hide the cancelled dates">
            <svg class="up" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round" aria-hidden="true"><path d="m2.6 4.3 3.4 3.5 3.4-3.5" /></svg>
          </button>
        </div>
        <div class="disc-body">
          <div class="frozen-group">
            <div class="cancel-rows">
              <div class="who"><b>Sun 13 Dec 2026</b> <span>roofing work</span></div>
              <button class="btn small">Send a Change Notice</button>
              <p class="note">No scheduled notifications left: the reminder and the start are stopped, and their rows stay.</p>
              <div class="who full">reminder · cancelled</div>
              <div class="who full">starts · cancelled</div>
            </div>
          </div>
          <p class="note" style="margin:8px 0 0">A cancelled date keeps its rows and still takes a notice: that is how the members who were told are told again (AC-104). The date is one day; the notice is one notice.</p>
        </div>
      </div>` : `<p class="rail-prompt"><b>1 cancelled date</b> · no notice sent · <span class="date-note">13 Dec 2026</span></p>`}
        </aside>
      </div>`;

/* The slot upload dialog, settled 2026-12-15 (AC-92's design clause): the poster toolkit for the
   Reminder slot, which holds no entry and so inherits the Default. The head sentence says what the
   slot resolves to today; the drop zone names what may be dropped and its shape; the staged file and
   its Remove sit beneath; the reach line names the sends the write re-points and the revision it
   writes; the warning and the server's sniff are one line each. The same dialog opened from the
   Default panel swaps only its title and head line ("Replace the default poster") - not drawn.
   The refusal state is the same dialog after the server refused an animated WebP: the error bar
   names the refusal, the staged row carries the file marked refused, nothing was written, and the
   write verb is disabled (AC-92, FR-22). */
const designDialog = ({ refusal = false } = {}) => `      <div class="overlay page">
        <div class="dialog" style="width: 600px">
          <div class="dialog-head"><h2>Upload a poster for Reminder</h2><button class="dialog-close" aria-label="Close">×</button></div>
          <div class="dialog-body">
            <p class="sub">Reminder inherits the default poster.</p>
            ${
              refusal
                ? `<div class="msgbar error"><span><b>Animated file refused.</b> Pick a still image.</span></div>`
                : ''
            }
            <div class="field"><label>Poster file</label></div>
            <div class="dropzone">
              <span class="dz-icon" aria-hidden="true"><svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.6" y="4.2" width="14.8" height="11.6" rx="1.4" /><path d="m3.4 13.2 3.9-3.6 3.1 2.7 2.4-2.2 3.8 3.4" /><circle cx="13" cy="7.6" r="1.1" /></svg></span>
              <span class="dz-text"><b>Drag a poster here, or choose a file</b><small>WebP, JPEG or PNG · up to 2 MiB · <b>1200 × 630 recommended</b></small></span>
              <span class="spacer"></span>
              <button class="btn small">Browse…</button>
            </div>
            <div class="staged" style="margin-top:10px">
              <img src="${posterDefault}" alt="The poster file’s own image" />
              <span class="file">${
                refusal
                  ? '<b>service-motion.webp</b> <span class="badge bad">refused</span><small>2400 × 1260 · 1.8 MB · WebP, animated</small>'
                  : '<b>advent-2026-poster.webp</b> <span class="sep">·</span> 1200 × 630 <span class="sep">·</span> 412 KB <span class="sep">·</span> WebP, still'
              }</span>
              <button class="link">Remove</button>
            </div>
            <div class="count">${
              refusal
                ? '<b>Nothing written</b> — plan revision <b>r4</b> stands'
                : '<b>Re-points up to 2 future sends</b> — reminder, 6 and 20 Dec<br />Writes <b>plan revision r5</b>'
            }</div>
            <div class="warning" style="margin-top:12px"><span><b>No member data</b> — no name, number, address or photograph.</span></div>
            ${
              refusal
                ? ''
                : '<p class="note" style="margin:10px 0 0">Animated WebP and APNG are refused by the server.</p>'
            }
          </div>
          <div class="dialog-foot"><button class="btn">Cancel</button><button class="btn primary"${
            refusal ? ' disabled aria-disabled="true"' : ''
          }>Upload poster</button></div>
        </div>
      </div>`;

/* 67 - the dialog a channel card's switch opens before anything takes effect (the U4a layout
   amendment: a switch opens a confirmation naming the channel, the effect and - where one exists -
   the live control it would end, with an optional note; the suppression or revocation is effected
   only on confirmation). Drawn on Email, which has no live control, so the one line names the
   effect alone; the SMS card's switch would name the live control it ends. */
const suppressDialog = () => `      <div class="overlay page">
        <div class="dialog" style="width: 520px">
          <div class="dialog-head"><h2>Suppress email?</h2><button class="dialog-close" aria-label="Close">×</button></div>
          <div class="dialog-body">
            <p class="sub">Stops email on every date not yet sent; nothing already sent changes.</p>
            <div class="field"><label for="suppress-note">Note (optional)</label><textarea id="suppress-note" rows="3" placeholder="Why email is off"></textarea></div>
          </div>
          <div class="dialog-foot"><button class="btn">Cancel</button><button class="btn primary">Suppress</button></div>
        </div>
      </div>`;

const files = [
  ['27-notifications-deliveries', 'the Deliveries page', deliveries({ statusOpen: true, pageBar: true }), '', '', { section: 'notifications', active: 'Deliveries' }],
  ['28-notification-plan-page', 'the plan status page, in force, complete for U4a', planPageU4a({ tab: 'instances' }), signedPlanCss + u4aCss, '', { section: 'events' }],
  ['29-notification-preview', 'the preview dialog over the template editor', templateEditor(), previewU1bCss, previewOverlay, { section: 'notifications', active: 'Templates' }],
  ['31-notification-change-notice', 'the change-notice trigger over the status page', planPageU4a({ tab: 'notices' }), COMPOSER_CSS + signedPlanCss + u4aCss + composerFixCss, changeNoticeOverlay, { section: 'events' }],
  ['32-notification-change-notice-scratch', 'the composer’s Why step, written from scratch', planPageU4a({ tab: 'notices' }), COMPOSER_CSS + signedPlanCss + u4aCss + composerFixCss, composerOverlay('32'), { section: 'events' }],
  ['56-notification-change-notice-content', 'the composer’s Content step, the SMS page', planPageU4a({ tab: 'notices' }), COMPOSER_CSS + signedPlanCss + u4aCss + composerFixCss, composerOverlay('56'), { section: 'events' }],
  ['57-notification-change-notice-send', 'the composer’s Review and send step', planPageU4a({ tab: 'notices' }), COMPOSER_CSS + signedPlanCss + u4aCss + composerFixCss, composerOverlay('57'), { section: 'events' }],
  ['58-notification-change-notice-whatsapp', 'the composer’s Content step, the WhatsApp page', planPageU4a({ tab: 'notices' }), COMPOSER_CSS + signedPlanCss + u4aCss + composerFixCss, composerOverlay('58'), { section: 'events' }],
  ['59-notification-change-notice-why-before-cancel', 'the composer’s Why step, opened before the date was cancelled', planPageU4a({ tab: 'notices' }), COMPOSER_CSS + signedPlanCss + u4aCss + composerFixCss, composerOverlay('59'), { section: 'events' }],
  ['60-notification-change-notice-review-kind', 'the composer’s Review step, a kind control in the way', planPageU4a({ tab: 'notices' }), COMPOSER_CSS + signedPlanCss + u4aCss + composerFixCss, composerOverlay('60'), { section: 'events' }],
  ['33-notifications-unmute', 'the unmute dialog', mutesBlocks(), '', unmuteOverlay, { section: 'notifications', active: 'Mutes & blocks' }],
  ['34-notifications-member-inbox', 'the member drawer, Inbox tab', deliveries({ pageBar: true }), drawerCss, memberDrawer({ tab: 'Inbox' }), { section: 'notifications', active: 'Deliveries' }],
  ['34b-notifications-member-deliveries', 'the member drawer, Deliveries tab', deliveries({ pageBar: true }), drawerCss, memberDrawer({ tab: 'Deliveries' }), { section: 'notifications', active: 'Deliveries' }],
  ['35-notifications-replay', 'the replay dialog', deliveries(), '', replayOverlay, { section: 'notifications', active: 'Deliveries' }],
  ['36-notifications-retry-all', 'the retry selection and its confirmation', deliveries({ selection: true }), '', retryAllOverlay, { section: 'notifications', active: 'Deliveries' }],
  ['38-notification-templates', 'the Templates landing', templatesLanding(), '', '', { section: 'notifications', active: 'Templates' }],
  ['39-template-editor-email', 'the template editor, the three-tab section on Slots', templateEditor({ built: true, revisionsInTabs: true }), builtEditorCss + editorU1bCss + editorTabsCss, '', { section: 'notifications', active: 'Templates' }],
  ['39f-template-revisions-tab', 'the template editor, the Revisions tab and its grid', templateEditor({ built: true, published: true, revisionsInTabs: true, tab: 'revs' }), builtEditorCss + editorU1bCss + editorTabsCss, '', { section: 'notifications', active: 'Templates' }],
  ['39b-slot-wizard', 'the Add-a-slot wizard, on its Message step', templateEditor(), '', addSlotDialog(), { section: 'notifications', active: 'Templates' }],
  ['39d-variables', 'the Content Variables tab, its reference list showing', templateEditor({ built: true, tab: 'vars', revisionsInTabs: true }), builtEditorCss + editorU1bCss + editorTabsCss, '', { section: 'notifications', active: 'Templates' }],
  ['39e-wizard-preview', 'the slot wizard, on its Preview step', templateEditor(), previewU1bCss, wizardPreviewDialog(), { section: 'notifications', active: 'Templates' }],
  ['40-template-editor-whatsapp', 'the slot dialog, WhatsApp inherited', templateEditor({ built: true, revisionsInTabs: true }), builtEditorCss + editorU1bCss + editorTabsCss, slotDialog({ row: 2, channel: 'whatsapp', mode: 'inherits', built: true }), { section: 'notifications', active: 'Templates' }],
  ['42-applies-to-dialog', 'the Add an include target dialog over the template editor', templateEditor({ includeRows: [['Weekday', 'Sunday'], ['Event', 'Communion Week 2026']], built: true, revisionsInTabs: true }), builtEditorCss + targetDialogCss + editorTabsCss, addTargetOverlay, { section: 'notifications', active: 'Templates' }],
  ['43-mutes-blocks', 'the Mutes & blocks page, grouped by member', mutesBlocks(), '', '', { section: 'notifications', active: 'Mutes & blocks' }],
  ['43b-add-mute', 'the create dialog, event branch, member fixed', mutesBlocks(), '', createPreferenceOverlay({ branch: 'event', fixedMember: true }), { section: 'notifications', active: 'Mutes & blocks' }],
  ['43c-add-block', 'the create dialog, block branch, member picked', mutesBlocks(), '', createPreferenceOverlay({ branch: 'block' }), { section: 'notifications', active: 'Mutes & blocks' }],
  ['43d-member-detail', "one member's page", memberPreferences(), '', '', { section: 'notifications', active: 'Mutes & blocks' }],
  ['44-plan-not-revised', 'the plan status page, nothing in force, one ready match', planNotRevised({ variant: 'ready' }), '', '', { section: 'events' }],
  ['44b-plan-not-revised-none', 'the plan status page, nothing in force, no ready match', planNotRevised({ variant: 'none' }), '', '', { section: 'events' }],
  ['44c-plan-not-revised-several', 'the plan status page, nothing in force, several ready matches, with its Revise confirmation', planNotRevised({ variant: 'several' }), '', reviseOverlay, { section: 'events' }],
  ['44d-plan-cancelled', 'the plan status page, cancelled, nothing in force', planNotRevised({ variant: 'cancelled' }), '', '', { section: 'events' }],
  ['45-template-create', 'the template create state', templateCreate(), createU1bCss, '', { section: 'notifications', active: 'Templates' }],
  ['46-template-slot-dialog-sms', 'the slot dialog, SMS owned', templateEditor({ built: true, revisionsInTabs: true }), builtEditorCss + editorTabsCss, slotDialog({ row: 2, channel: 'sms', mode: 'own' }), { section: 'notifications', active: 'Templates' }],
  ['47-template-slot-dialog-email', 'the slot dialog, email owned', templateEditor({ built: true, revisionsInTabs: true }), builtEditorCss + editorTabsCss, slotDialog({ row: 2, channel: 'email', mode: 'own', built: true }), { section: 'notifications', active: 'Templates' }],
  ['48-template-slot-dialog-inbox', 'the slot dialog, inbox inheriting SMS', templateEditor({ built: true, revisionsInTabs: true }), builtEditorCss + editorTabsCss, slotDialog({ row: 2, channel: 'inbox', mode: 'inherits', built: true }), { section: 'notifications', active: 'Templates' }],
  ['49-suppression-dialog', 'the Add a send control dialog', planPageU4a({ tab: 'instances' }), signedPlanCss + u4aCss, suppressionOverlay, { section: 'events' }],
  ['61-notification-plans', 'the Plans landing', plansLanding(), planIdentityCss, '', { section: 'notifications', active: 'Plans' }],
  ['62-plan-poster-designs', 'the Poster designs tab, the Default poster beside the slot grid', planPageU4a({ tab: 'designs' }), signedPlanCss + u4aCss, '', { section: 'events' }],
  ['63-plan-design-upload', 'the slot upload dialog for Reminder, a still staged', planPageU4a({ tab: 'designs' }), signedPlanCss + u4aCss, designDialog(), { section: 'events' }],
  ['64-plan-design-refused', 'the slot upload dialog after an animated WebP was refused', planPageU4a({ tab: 'designs' }), signedPlanCss + u4aCss, designDialog({ refusal: true }), { section: 'events' }],
  ['71-plan-cancelled-dates', 'the rail’s cancelled-date disclosure open, each row with its verb', planPageU4a({ tab: 'instances', cancelledOpen: true }), signedPlanCss + u4aCss + u4bCss, '', { section: 'events' }],
  ['70-plan-notice-door', 'the Change notices tab, the Add notice menu open', planPageU4a({ tab: 'notices', doorOpen: true }), signedPlanCss + u4aCss + u4bCss, '', { section: 'events' }],
  ['73-plan-notice-stale-review', 'the composer’s Review step, a stale draft', planPageU4a({ tab: 'notices' }), COMPOSER_CSS + signedPlanCss + u4aCss + composerFixCss + u4bCss, composerOverlay('57').replace('<div class="wizard-pane">', '<div class="wizard-pane">\n            <div class="msgbar"><span><b>This review is stale.</b> The draft changed after this step read it — what is counted below is the earlier draft.</span></div>').replace('<button class="btn primary">Send notice</button>', '<button class="btn">Send notice</button><button class="btn primary">Review again</button>'), { section: 'events' }],
  ['72-plan-notice-reasons-empty', 'the composer’s Why step, no reason template for the date', planPageU4a({ tab: 'notices' }), COMPOSER_CSS + signedPlanCss + u4aCss + composerFixCss + u4bCss, composerOverlay('32')
    .replace(
      '<button class="btn">Close</button><span class="spacer"></span><button class="btn" disabled>Previous</button><button class="btn primary">Next</button>',
      '<button class="btn">Cancel</button><span class="spacer"></span><button class="btn" disabled aria-disabled="true">Previous</button><button class="btn primary">Next</button>',
    )
    .replace(/<div class="combo-menu"[\s\S]*?<\/div>\n              <\/div>/,`<div class="combo-menu" id="reason-menu" role="listbox" aria-label="Reason template"><div class="combo-opt on" role="option" aria-selected="true"><b>Write it from scratch</b><small>No reason template - you write the notice yourself</small></div><div class="combo-empty">No reason template fits this date: every non-retired reason is about a kind 13 Dec did not stop.</div></div>`), { section: 'events' }],
  ['74-plan-change-notices-empty', 'the Change notices tab, nothing sent yet', planPageU4a({ tab: 'notices', noticesEmpty: true }), signedPlanCss + u4aCss + u4bCss, '', { section: 'events' }],
  ['65-plan-change-notices', 'the Change notices tab, two notices newest first', planPageU4a({ tab: 'notices' }), signedPlanCss + u4aCss, '', { section: 'events' }],
  ['67-plan-channel-suppress', 'the suppress-email confirmation, opened by the Email card switch', planPageU4a({ tab: 'instances' }), signedPlanCss + u4aCss, suppressDialog(), { section: 'events' }],
  ['68-plan-revisions', 'the Revisions tab, the plan’s revision history in one grid', planPageU4a({ tab: 'revisions' }), signedPlanCss + u4aCss, '', { section: 'events' }],
  ['69-template-publish-dialog', 'the publish confirmation, the compiled list and the required reason', templateEditor({ built: true, revisionsInTabs: true }), builtEditorCss + editorU1bCss + revisionReasonCss + editorTabsCss, publishDialog(), { section: 'notifications', active: 'Templates' }],
  ['66-plan-deliveries', 'the Deliveries tab, a tree per instance', planPageU4a({ tab: 'deliveries' }), signedPlanCss + u4aCss, '', { section: 'events' }],
  /* The occurrence-media round's four states: the template editor's trigger content and its closed
     atoms, the WhatsApp refusal, and the plan preview's three trigger kinds (spec Q9, Q14, Q22). */
  [
    '80-template-trigger-kinds',
    'the template editor, the three trigger kinds under the slots',
    templateEditor({ built: true, revisionsInTabs: true, triggerContent: true, tab: 'triggers' })
      .replace(/4 slots(.{1,4})3 kinds/, '4 slots$13 triggers'),
    builtEditorCss + editorU1bCss + editorTabsCss + triggerCss,
    '',
    { section: 'notifications', active: 'Templates' },
  ],
  [
    '81-template-trigger-variables',
    'the Content Variables tab, the three closed trigger atoms',
    templateEditor({ built: true, revisionsInTabs: true, tab: 'vars', triggerContent: true })
      .replace('Sixteen body names', 'Nineteen body names')
      .replace('is not one of the sixteen', 'is not one of the nineteen')
      .replace(/16 names(.{1,4})2 groups/, '19 names$13 groups')
      .replace(/4 slots(.{1,4})3 kinds/, '4 slots$13 triggers'),
    builtEditorCss + editorU1bCss + editorTabsCss + triggerCss,
    '',
    { section: 'notifications', active: 'Templates' },
  ],
  [
    '82-template-trigger-whatsapp-refused',
    'the media_posted WhatsApp content, the refused link parameter',
    templateEditor({ built: true, revisionsInTabs: true, triggerContent: true }),
    builtEditorCss + editorU1bCss + editorTabsCss + triggerCss,
    triggerWhatsAppDialog(),
    { section: 'notifications', active: 'Templates' },
  ],
  [
    '83-template-trigger-preview',
    'the preview, the three trigger kinds on four channels',
    templateEditor({ built: true, revisionsInTabs: true, triggerContent: true }),
    builtEditorCss + editorU1bCss + editorTabsCss + triggerCss,
    triggerPreviewOverlay(),
    { section: 'notifications', active: 'Templates' },
  ],
];

/* The capture tool's own selector, mirrored here: `node build-notifications.mjs 39- 47-` rewrites
   only the states whose name starts with one of the prefixes, so a re-cut can never rewrite the HTML
   of a state whose image is not being captured. `capture-notifications.mjs` runs this with the same
   arguments before it reads any source. No argument keeps the full rebuild. */
const only = process.argv.slice(2);
const selected =
  only.length === 0
    ? files
    : files.filter(([state]) => only.some((prefix) => state.startsWith(prefix)));
if (selected.length === 0) {
  console.error(`no state matches ${only.join(', ')}`);
  process.exit(1);
}

for (const [state, title, body, extraCss = '', overlay = '', shellOptions = {}] of selected) {
  writeFileSync(join(here, `${state}.html`), doc(title, state, body, extraCss, overlay, shellOptions));
  console.log(`wrote ${state}.html`);
}
