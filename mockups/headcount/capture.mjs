import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Captures the read-first USSD headcount mock. One HTML page holds nine independent states, each in its
 * own `<section data-capture=".">`; the chrome is cloned in by the page script, so the capture waits for
 * all nine screens before shooting. Every state is recorded through `recordMock`.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'headcount';
const source = '01-headcount.html';

const { failures: shellFailures } = checkShell(readFileSync(join(here, source), 'utf8'));
if (shellFailures.length > 0) {
  console.error(`${set}/${source}: the shell is incomplete`);
  for (const failure of shellFailures) console.error(`  ${failure}`);
  process.exit(1);
}

const note = process.argv.slice(2).join(' ').trim() || 'refreshed in place (no change note given)';

const browser = await chromium.launch();
const page = await browser.newPage({
  // Wider than the 1440 px screens so a page scrollbar never squeezes them.
  viewport: { width: 1480, height: 900 },
  deviceScaleFactor: 1,
});

const failures = [];
page.on('pageerror', (error) => failures.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') failures.push(`console error: ${message.text()}`);
});

// [state, data-capture value, colour scheme]
const shots = [
  ['01-read-first', '01-read-first', 'light'],
  ['02-record-adult', '02-record-adult', 'light'],
  ['03-record-presbyters', '03-record-presbyters', 'light'],
  ['04-correct-dialog', '04-correct-dialog', 'light'],
  ['05-history', '05-history', 'light'],
  ['06-empty', '06-empty', 'light'],
  ['07-loading', '07-loading', 'light'],
  ['08-error', '08-error', 'light'],
  ['09-dark', '09-dark', 'dark'],
];

await page.goto(pathToFileURL(join(here, source)).href, { waitUntil: 'load' });
await page.waitForFunction(
  () => document.querySelectorAll('section.shot > .hc-screen').length === 9,
  null,
  { timeout: 5000 },
);

const widths = await page.$$eval('section.shot > .hc-screen', (screens) =>
  screens.map((screen) => Math.round(screen.getBoundingClientRect().width)),
);
if (widths.length !== 9 || widths.some((width) => width !== 1440)) {
  failures.push(`expected nine 1440 px screens, measured ${widths.join(', ')}`);
}

for (const [state, captureName, colorScheme] of shots) {
  await page.emulateMedia({ colorScheme });
  const result = await recordMock({
    set,
    state,
    note,
    capture: async (file) => {
      await page.locator(`[data-capture="${captureName}"]`).screenshot({ path: file });
    },
  });
  console.log(
    result.changed
      ? `recorded ${state}.png v${result.version} sha256 ${result.sha256}`
      : `${state}.png unchanged (sha256 ${result.sha256})`,
  );
}

await page.emulateMedia({ colorScheme: 'light' });
await browser.close();

if (failures.length > 0) {
  console.error(`mock render errors:\n${failures.join('\n')}`);
  process.exit(1);
}
