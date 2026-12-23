import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Captures the member-overview states for round `member-overview-rebuild` (five at that round;
 * `no-notifications` was added 2026-12-11 with the notifications panel).
 * Each HTML reuses the fixed shell from 11-add-member.html; only <main> changes.
 * The frame is 1440 x 900 except the narrow state, which is 860 x 900.
 *
 * v12 layout (owner decision, 2026-11-18): the card value lines draw at font-weight 400 - the value is
 * ink, not emphasis, and the system font stack has no medium face, so 400 is the one step down that
 * renders lighter. Labels, subtexts, heights, wash and top edge unchanged.
 *
 * v11 layout (owner review, 2026-11-18): Shepherd calls is two labelled cells in one row, drawn like
 * the Attended cells - 6x over Number of calls, 14 Nov 2025 over Last reached (the member's
 * lastReachedOn in the fixture), 0 and an em dash in the empty state.
 *
 * v10 layout (owner review, 2026-11-18): the four cards share one type shape - a 20 px semibold value
 * line over a 10.5 px muted subtext line, no caption. The Attended card keeps its three cells; the
 * others read Sunday Service / 22 Nov 2026, 6 / last reached 14 Nov 2026 and Sunday Service (9x) alone.
 *
 * v9 layout (owner revision, 2026-11-18): the page head states the member - a 32 px avatar, the title,
 * then the verified check, the Presbyter tag and the status badge - so the body's Identity section drops
 * the duplicate name block and keeps four cells; the Attended card shows three labelled cells (this year,
 * this quarter, this month) with no caption; the surface is named Welfare & Services everywhere.
 *
 * v8 layout (owner revision, 2026-11-17, to-spec): the membership fields form their own group under
 * a **Membership** heading in the same two-column detail grid as Identity (membership card, presbyter
 * title, assembly joined, came from, moved out, moved to); the shepherd closes the section. Four cards
 * on a brand-soft wash with ink values, contacts on the tab row, relationships fixed left, ministries
 * and fixed subscriptions right.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-shell';

const states = [
  { name: 'collapsed', width: 1440, note: 'v22: Notifications card header gains an Inbox secondary button at its trailing edge, opening the drawer at Inbox (owner refinement, 2026-12-11); card positions, themed bars, rows and head otherwise unchanged from v21' },
  { name: 'no-notifications', width: 1440, note: 'v3: Notifications card header gains an Inbox secondary button at its trailing edge, opening the drawer at Inbox (owner refinement, 2026-12-11); the empty standing and the swapped card positions otherwise unchanged from v2' },
  { name: 'subscriptions', width: 1440, note: 'v12: the card value lines at regular weight above the Welfare & Services lapsed branch; only the value glyphs lightened' },
  { name: 'relationships', width: 1440, note: 'v12: the card value lines at regular weight above the fixed Relationships panel; only the value glyphs lightened' },
  { name: 'empty', width: 1440, note: 'v12: the muted empty values - three zeros, No attendance recorded, 0 and the em dash - also at regular weight, keeping their muted colour' },
  { name: 'narrow', width: 860, note: 'v12: the card value lines at regular weight in the 860 px layout, rows still 111 px and 91 px' },
];

const browser = await chromium.launch();
const errors = [];

// Optional argv filter so one state can be re-cut alone: `node capture-member-overview.mjs collapsed`.
const only = process.argv.slice(2);
const run = only.length > 0 ? states.filter((state) => only.includes(state.name)) : states;

for (const state of run) {
  const source = `19-member-overview-${state.name}.html`;
  const html = readFileSync(join(here, source), 'utf8');
  const { failures } = checkShell(html);
  if (failures.length > 0) {
    console.error(`${set}/${source}: the shell is incomplete`, failures);
    process.exit(1);
  }

  const page = await browser.newPage({
    viewport: { width: state.width, height: 900 },
    deviceScaleFactor: 1,
  });
  page.on('pageerror', (error) => errors.push(`${source}: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`${source}: ${message.text()}`);
  });

  await page.goto(pathToFileURL(join(here, source)).href, { waitUntil: 'load' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  });

  const result = await recordMock({
    set,
    state: `19-member-overview-${state.name}`,
    note: state.note,
    capture: async (file) => {
      await page.locator('[data-state~="shell"]').screenshot({ path: file });
    },
  });
  console.log(
    result.changed
      ? `recorded 19-member-overview-${state.name}.png v${result.version} ${result.sha256.slice(0, 12)}`
      : `19-member-overview-${state.name}.png unchanged ${result.sha256.slice(0, 12)}`,
  );
  await page.close();
}

await browser.close();
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
