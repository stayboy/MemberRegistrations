import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Captures the headcount's computed live state plus the End of session action, and the four session
 * variants that follow it. Each state has its own HTML, so each is recorded through `recordMock`.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'headcount';

const shots = [
  ['10-capture-state'],
  ['11-children-service'],
  ['12-mixed-service'],
  ['13-headcount-ended'],
  ['14-headcount-not-live'],
];

for (const [state] of shots) {
  const { failures } = checkShell(readFileSync(join(here, `${state}.html`), 'utf8'));
  if (failures.length > 0) {
    console.error(`${set}/${state}: the shell is incomplete`);
    for (const failure of failures) console.error(`  ${failure}`);
    process.exit(1);
  }
}

const note = process.argv.slice(2).join(' ').trim() || 'refreshed in place (no change note given)';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1480, height: 1000 }, deviceScaleFactor: 1 });

const failures = [];
page.on('pageerror', (error) => failures.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') failures.push(`console error: ${message.text()}`);
});

for (const [state] of shots) {
  await page.goto(pathToFileURL(join(here, `${state}.html`)).href, { waitUntil: 'load' });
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
      await page.screenshot({ path: file, fullPage: true, animations: 'disabled', caret: 'hide' });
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
  console.error(failures.join('\n'));
  process.exit(1);
}
