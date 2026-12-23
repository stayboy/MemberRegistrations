import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Records the assistant mock set (`mockups/chat-assistant/`) state by state.
 *
 * Four source pages carry the ten states:
 *   - `01-members.html`   - the Members list in the shell (states 01-04, 06, 07). The closed panel,
 *                           the collapsed rail, the rail's menu, the 360 px shell and the two open
 *                           panel threads are wrapper classes on the one page;
 *   - `02-member-detail.html` - Ama Mensah's record, unverified, with the open panel (state 05);
 *   - `03-placeholder.html`   - the built `PlaceholderPage` for `/admin/ministries` (state 08);
 *   - `04-admin.html`         - the target `#/admin/assistant` page (states 09 and 10).
 *
 * Every source is checked against the shell guard before a shot, a page or console error fails the
 * run, and each state is recorded through `recordMock` so the PNG is the only live image.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'chat-assistant';

const sources = ['01-members.html', '02-member-detail.html', '03-placeholder.html', '04-admin.html'];
for (const source of sources) {
  const { failures } = checkShell(readFileSync(join(here, source), 'utf8'));
  if (failures.length > 0) {
    console.error(`${set}/${source}: the shell is incomplete`);
    for (const failure of failures) console.error(`  ${failure}`);
    process.exit(1);
  }
}

const note =
  process.argv.slice(2).join(' ').trim() ||
  'first cut: the assistant sidebar block, launcher, floating panel and the Admin priority states';

// `wrapper` classes are toggled on `[data-state~="shell"]`; `rail` names the toggle's Expand label.
const shots = [
  {
    state: '01-shell-expanded',
    source: '01-members.html',
    viewport: { width: 1440, height: 900 },
  },
  {
    state: '02-shell-collapsed',
    source: '01-members.html',
    viewport: { width: 1440, height: 900 },
    classes: ['shell-collapsed'],
    rail: true,
  },
  {
    state: '03-shell-menu',
    source: '01-members.html',
    viewport: { width: 1440, height: 900 },
    classes: ['shell-collapsed', 'assistant-menu-open'],
    rail: true,
    menu: true,
  },
  {
    state: '04-shell-360',
    source: '01-members.html',
    viewport: { width: 360, height: 988 },
  },
  {
    state: '05-panel-open',
    source: '02-member-detail.html',
    viewport: { width: 1440, height: 900 },
    classes: ['assistant-open', 'assistant-thread-verify'],
    panel: true,
  },
  {
    state: '06-panel-palette',
    source: '01-members.html',
    viewport: { width: 1440, height: 900 },
    classes: ['r3-no-level', 'assistant-open', 'assistant-thread-palette'],
    panel: true,
  },
  {
    state: '07-panel-degraded',
    source: '01-members.html',
    viewport: { width: 1440, height: 900 },
    classes: ['assistant-open', 'assistant-thread-degraded'],
    panel: true,
  },
  {
    state: '08-placeholder',
    source: '03-placeholder.html',
    viewport: { width: 1440, height: 900 },
  },
  {
    state: '09-admin-rest',
    source: '04-admin.html',
    viewport: { width: 1440, height: 900 },
  },
  {
    state: '10-admin-unconfigured',
    source: '04-admin.html',
    viewport: { width: 1440, height: 900 },
    classes: ['admin-unconfigured'],
  },
  {
    state: '11-flow-step',
    source: '01-members.html',
    viewport: { width: 1440, height: 900 },
    classes: ['r3-no-level', 'assistant-open', 'assistant-thread-flow-step'],
    panel: true,
  },
  {
    state: '12-flow-validation',
    source: '01-members.html',
    viewport: { width: 1440, height: 900 },
    classes: ['r3-no-level', 'assistant-open', 'assistant-thread-flow-validation'],
    panel: true,
  },
  {
    state: '13-flow-summary',
    source: '01-members.html',
    viewport: { width: 1440, height: 900 },
    classes: ['r3-no-level', 'assistant-open', 'assistant-thread-flow-summary'],
    panel: true,
  },
  {
    state: '14-sidebar-five',
    source: '02-member-detail.html',
    viewport: { width: 1440, height: 900 },
  },
  {
    state: '15-view-more-dialog',
    source: '02-member-detail.html',
    viewport: { width: 1440, height: 900 },
    classes: ['view-more-open'],
  },
  {
    state: '16-rail-five-menu',
    source: '02-member-detail.html',
    viewport: { width: 1440, height: 900 },
    classes: ['shell-collapsed', 'assistant-menu-open'],
    rail: true,
    menu: true,
  },
  {
    state: '17-panel-360',
    source: '01-members.html',
    viewport: { width: 360, height: 988 },
    classes: ['r3-no-level', 'assistant-open', 'assistant-thread-palette'],
    panel: true,
  },
  {
    state: '18-flow-reach',
    source: '01-members.html',
    viewport: { width: 1440, height: 900 },
    classes: ['r3-no-level', 'assistant-open', 'assistant-thread-flow-reach'],
    panel: true,
  },
  {
    state: '19-flow-paste',
    source: '01-members.html',
    viewport: { width: 1440, height: 900 },
    classes: ['r3-no-level', 'assistant-open', 'assistant-thread-flow-paste'],
    panel: true,
  },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

const failures = [];
page.on('pageerror', (error) => failures.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') failures.push(`console error: ${message.text()}`);
});

for (const { state, source, viewport, classes = [], rail, menu, panel, level } of shots) {
  await page.setViewportSize(viewport);
  await page.goto(pathToFileURL(join(here, source)).href, { waitUntil: 'load' });
  await page.evaluate(
    ({ classes, rail, menu, panel, level }) => {
      const wrapper = document.querySelector('[data-state~="shell"]');
      if (wrapper) wrapper.classList.add(...classes);
      // The collapsed rail's toggle announces Expand, and its Assistant button opens the menu.
      if (rail) wrapper?.querySelector('.side-toggle')?.setAttribute('aria-label', 'Expand sidebar');
      if (menu) wrapper?.querySelector('.assistant-rail')?.setAttribute('aria-expanded', 'true');
      if (panel) wrapper?.querySelector('.assistant-launcher')?.setAttribute('aria-expanded', 'true');
      if (level) wrapper?.querySelector('.assistant-level-trigger')?.setAttribute('aria-expanded', 'true');
    },
    {
      classes,
      rail: Boolean(rail),
      menu: Boolean(menu),
      panel: Boolean(panel),
      level: Boolean(level),
    },
  );
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  });

  const result = await recordMock({
    set,
    state,
    note,
    capture: async (file) => {
      await page.locator('[data-state~="shell"]').screenshot({ path: file });
    },
  });
  const size = await page.locator('[data-state~="shell"]').boundingBox();
  console.log(
    `${result.changed ? `recorded ${state}.png v${result.version}` : `${state}.png unchanged`} sha256 ${
      result.sha256
    } (${Math.round(size?.width ?? 0)}x${Math.round(size?.height ?? 0)})`,
  );
}

await browser.close();
if (failures.length > 0) {
  console.error(`mock render errors:\n${failures.join('\n')}`);
  process.exit(1);
}
