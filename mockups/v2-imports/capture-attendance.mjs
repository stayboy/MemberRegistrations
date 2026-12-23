import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Refreshes the attendance-capture states IN PLACE and records each version it replaced.
 *
 * The four screens are the same page in four session states, so they all carry the shell and the
 * recorder asserts it before capturing. Frame stays 1480 x 1000, full page.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-imports';

const states = [
  '02-attendance-live',
  '03-attendance-ended',
  '04-attendance-past-open',
  '05-attendance-not-started',
];

for (const state of states) {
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

const errors = [];
page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`);
});

for (const state of states) {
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
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
