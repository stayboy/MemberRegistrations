/*
 * The three hand-written detail states that show shared occurrences, re-cut to the settled row
 * affordance (owner, 2026-12-24): `13` (draft), `14` (archived) and `22` (a period event). The row
 * markup itself lives in `occ-row.mjs`, so the four detail files and the generated states draw one
 * row menu, never four.
 *
 * Each file is patched in place and idempotently: a file whose occurrence table already carries
 * `class="occ-menu"` is left alone. The matrix per row is the owner's Q2:
 *
 *   13  draft      Sub-activities, Media, separator, Cancel disabled - with the reason the closed
 *                  menu cannot show stated under the panel (AC-62)
 *   14  archived   read-only entries only: Sub-activities, Media
 *   22  active     the opening family by fact, then the panels, then Cancel. Its dates are 6 Dec 2026
 *                  (past, unopened - no opening verb), 3 Jan and 7 Feb 2027 (future - Scheduled open)
 *
 * Run: node mockups/v2-events/build-legacy-occurrence-rows.mjs [state-prefix ...]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OCC_ROW_CSS, activeMenu, dateCell, menuCell, draftMenu, readOnlyMenu } from './occ-row.mjs';
import { shell } from './mock-shell.mjs';

const here = dirname(fileURLToPath(import.meta.url));

const must = (html, needle, what) => {
  if (!html.includes(needle)) throw new Error(`${what}: anchor missing (${needle.slice(0, 40)})`);
};

/** The row menu's own rules, once per file, on the set's own skin. */
const withCss = (html, what) => {
  if (html.includes('.occ-kebab')) return html;
  must(html, '</style>', what);
  const at = html.lastIndexOf('</style>');
  return `${html.slice(0, at)}${OCC_ROW_CSS}    ${html.slice(at)}`;
};

/**
 * The set's shell, for the two details that predate it: the top bar gains the Notifications item and
 * the sidebar loses its duplicate, exactly as 02's re-cut does. A file already carrying the canonical
 * top nav is left alone.
 */
const withShell = (html, what) => {
  const header = /<header class="top">[\s\S]*?<\/aside>/;
  if (!header.test(html)) throw new Error(`${what}: no shell to replace`);
  if (/>Notifications<\/a>/.test(header.exec(html)[0])) return html;
  const canonical = shell('events').replace(/^<body[^>]*>\n?/, '');
  return html.replace(header, canonical);
};

/** Each `<tr>` of the occurrence table, rewritten by `fn`, matched on its own bytes. */
const mapRows = (html, tableOpen, fn) => {
  const at = html.indexOf(tableOpen);
  if (at === -1) throw new Error(`${tableOpen}: no table`);
  const rest = html.slice(at);
  const end = rest.indexOf('</table>');
  const table = [rest.slice(0, end), rest.slice(tableOpen.length, end)];
  if (table === null) throw new Error(`${tableOpen}: no table`);
  const tbody = /<tbody>([\s\S]*?)<\/tbody>/.exec(table[1]);
  if (tbody === null) throw new Error(`${tableOpen}: no body`);
  const rows = [...tbody[1].matchAll(/<tr>([\s\S]*?)<\/tr>/g)];
  let body = tbody[1];
  rows.forEach((row, index) => {
    const next = fn(row[1], index);
    if (next === null) return;
    body = body.replace(row[0], `<tr>${next}</tr>`);
  });
  return html.replace(tbody[0], `<tbody>${body}</tbody>`);
};

/* ---- 13: the draft detail -------------------------------------------------------------------- */
const patch13 = () => {
  let html = readFileSync(join(here, '13-event-detail-draft.html'), 'utf8');
  if (html.includes('class="occ-menu"')) return html;
  html = withCss(withShell(html, '13-event-detail-draft'), '13-event-detail-draft');

  const dates = ['6 Dec 2026', '13 Dec 2026', '20 Dec 2026'];
  const isos = ['2026-12-06', '2026-12-13', '2026-12-20'];
  html = mapRows(html, '<table class="grid-table" aria-label="Event occurrences">', (row, index) => {
    let next = row;
    must(next, `<td>${dates[index]}</td>`, `13 row ${index}`);
    next = next.replace(
      `<td>${dates[index]}</td>`,
      `<td>${dateCell(dates[index], `#/events/evt-2026-032/occurrences/${isos[index]}`)}</td>`,
    );
    const cell = /<td>\s*<button class="grid-open"[^>]*>[\s\S]*?<\/button>\s*<\/td>/.exec(next);
    if (cell === null) throw new Error(`13 row ${index}: no kebab cell`);
    next = next.replace(cell[0], `<td>${menuCell({ date: dates[index], items: draftMenu() })}</td>`);
    return next;
  });

  /* The closed menu cannot show why Cancel is unavailable, so the panel says it (AC-62). */
  const note =
    '            <p class="occ-note"><b>Cancel</b> is unavailable on a draft: the event is not published, so nothing about its dates can be cancelled yet. <b>Sub-activities</b> and <b>Media</b> are open for preparation, and the date opens the attendance rows.</p>';
  must(html, 'aria-label="Event occurrences"', '13 occurrences panel');
  const panelEnd = /(\n              <\/div>\n            <\/section>\n\n          <div class="detail-pair">)/.exec(html);
  if (panelEnd === null) throw new Error('13: the occurrences panel foot moved');
  html = html.replace(panelEnd[1], `\n              </div>\n${note}\n            </section>\n\n          <div class="detail-pair">`);
  return html;
};

/* ---- 14: the archived detail ----------------------------------------------------------------- */
const patch14 = () => {
  let html = readFileSync(join(here, '14-event-detail-archived.html'), 'utf8');
  if (html.includes('class="occ-menu"')) return html;
  html = withCss(withShell(html, '14-event-detail-archived'), '14-event-detail-archived');

  const dates = ['15 Sep 2026', '15 Oct 2026', '15 Nov 2026'];
  const isos = ['2026-09-15', '2026-10-15', '2026-11-15'];
  html = mapRows(html, '<table class="grid-table" aria-label="Event occurrences">', (row, index) => {
    let next = row;
    must(next, `<td>${dates[index]}</td>`, `14 row ${index}`);
    next = next.replace(
      `<td>${dates[index]}</td>`,
      `<td>${dateCell(dates[index], `#/events/evt-2026-009/occurrences/${isos[index]}`)}</td>`,
    );
    const cell = /<td>\s*<div class="row-actions">[\s\S]*?<\/div>\s*<\/td>/.exec(next);
    if (cell === null) throw new Error(`14 row ${index}: no action cell`);
    next = next.replace(cell[0], `<td>${menuCell({ date: dates[index], items: readOnlyMenu() })}</td>`);
    return next;
  });
  return html;
};

/* ---- 22: the period detail ------------------------------------------------------------------- */
const patch22 = () => {
  let html = readFileSync(join(here, '22-event-detail-period.html'), 'utf8');
  if (html.includes('class="occ-menu"')) return html;
  html = withCss(html, '22-event-detail-period');

  const dates = ['Sun 6 Dec 2026', 'Sun 3 Jan 2027', 'Sun 7 Feb 2027'];
  const isos = ['2026-12-06', '2027-01-03', '2027-02-07'];
  const menus = [activeMenu({}), activeMenu({ future: true }), activeMenu({ future: true })];
  html = mapRows(html, '<table class="mock-table">', (row, index) => {
    let next = row;
    must(next, `<td>${dates[index]}</td>`, `22 row ${index}`);
    next = next.replace(
      `<td>${dates[index]}</td>`,
      `<td>${dateCell(dates[index], `#/events/evt-2026-042/occurrences/${isos[index]}`)}</td>`,
    );
    must(next, '<td>View rows</td>', `22 row ${index} action`);
    next = next.replace('<td>View rows</td>', `<td>${menuCell({ date: dates[index], items: menus[index] })}</td>`);
    return next;
  });
  return html;
};

const files = {
  '13-event-detail-draft': patch13,
  '14-event-detail-archived': patch14,
  '22-event-detail-period': patch22,
};

const only = process.argv.slice(2);
const chosen = only.length === 0 ? Object.keys(files) : Object.keys(files).filter((k) => only.some((p) => k.startsWith(p)));
if (chosen.length === 0) {
  console.error(`no state matches ${only.join(', ')}`);
  process.exit(1);
}
for (const key of chosen) {
  writeFileSync(join(here, `${key}.html`), files[key]());
  console.log(`wrote ${key}.html`);
}
