import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Captures the offering-count comparison mock. One HTML page holds twelve independent states, each in
 * its own `<section data-capture=".">`; the chrome and page are rendered into every section, so the
 * capture waits for all twelve screens before shooting. The first eleven are 1440 px; the twelfth is
 * the 360 px stacking state and is checked for horizontal overflow instead.
 *
 * Every state is recorded through `recordMock`: one live PNG per state, the previous image archived,
 * and a version entry in `history.json`.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'offering-grid';
const source = '01-offering-grid.html';

const { failures: shellFailures } = checkShell(readFileSync(join(here, source), 'utf8'));
if (shellFailures.length > 0) {
  console.error(`${set}/${source}: the shell is incomplete`);
  for (const failure of shellFailures) console.error(`  ${failure}`);
  process.exit(1);
}

const shots = [
  '01-before-quick-pick',
  '02-grid-blank',
  '03-grid-filled',
  '04-grid-invalid',
  '05-grid-pending',
  '06-grid-error',
  '07-correction-oneoff',
  '08-custom-merge',
  '09-unconfigured',
  '10-all-hidden',
  '11-history-hidden-line',
  '12-narrow',
];

const note = process.argv.slice(2).join(' ').trim() || 'refreshed in place (no change note given)';

const browser = await chromium.launch();
const page = await browser.newPage({
  // Wider than the 1440 px screens so a page scrollbar never squeezes them; each capture is the
  // element's own box, not the viewport.
  viewport: { width: 1480, height: 900 },
  deviceScaleFactor: 1,
});

const failures = [];
page.on('pageerror', (error) => failures.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') failures.push(`console error: ${message.text()}`);
});

await page.goto(pathToFileURL(join(here, source)).href, { waitUntil: 'load' });
await page.waitForFunction(
  () => document.querySelectorAll('section.shot > .og-screen').length === 12,
  null,
  { timeout: 5000 },
);

const widths = await page.$$eval('section.shot > .og-screen', (screens) =>
  screens.map((screen) => Math.round(screen.getBoundingClientRect().width)),
);
if (widths.length !== 12 || widths.slice(0, 11).some((width) => width !== 1440)) {
  failures.push(`expected eleven 1440 px screens and one 360 px screen, measured ${widths.join(', ')}`);
}
if (widths[11] !== 360) {
  failures.push(`expected the narrow screen to be 360 px, measured ${widths[11]}`);
}

const shotWidths = await page.$$eval('section.shot', (sections) =>
  sections.map((section) => Math.round(section.getBoundingClientRect().width)),
);
if (
  shotWidths.length !== 12 ||
  shotWidths.slice(0, 11).some((width) => width !== 1440) ||
  shotWidths[11] !== 360
) {
  failures.push(
    `expected eleven 1440 px sections and one 360 px section, measured ${shotWidths.join(', ')}`,
  );
}

const narrowOverflow = await page.$eval('[data-capture="12-narrow"] .og-screen', (screen) => ({
  scrollWidth: screen.scrollWidth,
  clientWidth: screen.clientWidth,
}));
if (narrowOverflow.scrollWidth > narrowOverflow.clientWidth) {
  failures.push(
    `the 360 px screen scrolls horizontally: ${narrowOverflow.scrollWidth}px content in ${narrowOverflow.clientWidth}px`,
  );
}

for (const state of shots) {
  const result = await recordMock({
    set,
    state,
    note,
    capture: async (file) => {
      await page.locator(`[data-capture="${state}"]`).screenshot({ path: file });
    },
  });
  console.log(
    result.changed
      ? `recorded ${state}.png v${result.version} sha256 ${result.sha256}`
      : `${state}.png unchanged (sha256 ${result.sha256})`,
  );
}

await browser.close();

if (failures.length > 0) {
  console.error(`mock render errors:\n${failures.join('\n')}`);
  process.exit(1);
}
