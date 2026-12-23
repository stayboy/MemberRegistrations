import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * The draft event detail with no offerings attached (round `event-detail-offerings-attach`): the same
 * page as 13 - the one-grid recurrence with its reason sub-line and trailing Remove, the 320 px rail,
 * the Notifications card the Deliveries round will build - with the Active offerings panel empty.
 * The identity line reads None and the rail fact 0 / None attached, because one array feeds all three.
 *
 * Captured at the set's design frame - 1440 x 900, deviceScaleFactor 1, `body` full page.
 */
const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';

const state = '13b-event-detail-offerings-empty';
const note =
  'new state: the draft detail before any offering is attached - the identity line reads None, the rail fact reads 0 / None attached, and the Active offerings panel carries its empty state (No offerings attached / Attach an offering to this event before recording giving.) with the Attach offering verb still in its head; the recurrence grid, the rail and the shell are state 13 v9 unchanged';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

const errors = [];
page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`);
});

const html = readFileSync(join(here, `${state}.html`), 'utf8');
const { failures } = checkShell(html);
if (failures.length > 0) {
  console.error(`${set}/${state}.html: the shell is incomplete`);
  for (const failure of failures) console.error(`  ${failure}`);
  await browser.close();
  process.exit(1);
}

await page.goto(pathToFileURL(join(here, `${state}.html`)).href, { waitUntil: 'load' });
await page.evaluate(async () => {
  await document.fonts.ready;
  await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  await new Promise((resolve) => requestAnimationFrame(() => resolve()));
});

const override = process.argv.slice(2).join(' ').trim();
const result = await recordMock({
  set,
  state,
  note: override || note,
  capture: async (file) => {
    await page.locator('body').screenshot({ path: file, fullPage: true });
  },
});

await browser.close();

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(
  result.changed
    ? `recorded ${state}.png v${result.version} sha256 ${result.sha256}`
    : `${state}.png unchanged (sha256 ${result.sha256})`,
);
