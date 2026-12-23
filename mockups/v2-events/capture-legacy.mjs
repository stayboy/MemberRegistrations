import { chromium } from 'playwright';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * The states whose drawings predate a dedicated recorder. They are recaptured here so a shell change
 * reaches every image in the set rather than only the ones with a script of their own. The note says
 * exactly what moved, because history.json is the only record of why an image changed.
 */
const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';

const states = [
  '02-event-detail',
  '03-series-list',
  '05-offerings-landing',
  '06-attendance-rows',
  '07-offering-terms',
  '12-audience-dialog',
  '14-event-detail-archived',
];

const note =
  'shell only: the Events submenu gains Notifications, and the state is otherwise unchanged';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1480, height: 1000 }, deviceScaleFactor: 1 });

const results = [];
for (const state of states) {
  const source = `${state}.html`;
  const target = join(here, source);
  if (!existsSync(target)) {
    console.log(`SKIP (no html): ${state}`);
    continue;
  }
  const html = readFileSync(target, 'utf8');
  const { failures } = checkShell(html);
  if (failures.length > 0) {
    console.error(`${set}/${source}: the shell is incomplete`);
    for (const failure of failures) console.error(`  ${failure}`);
    process.exit(1);
  }

  const errors = [];
  page.removeAllListeners('pageerror');
  page.removeAllListeners('console');
  page.on('pageerror', (error) => errors.push(`${state}: page error: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`${state}: console error: ${message.text()}`);
  });

  await page.goto(pathToFileURL(join(here, source)).href, { waitUntil: 'load' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  });

  const result = await recordMock({
    set,
    state,
    note: process.argv.slice(2).join(' ').trim() || note,
    capture: async (file) => {
      await page.locator('body').screenshot({ path: file, fullPage: true });
    },
  });
  results.push([state, result]);
  if (errors.length > 0) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
}

await browser.close();
for (const [state, result] of results) {
  console.log(
    result.changed
      ? `recorded ${state}.png v${result.version} sha256 ${result.sha256}`
      : `${state}.png unchanged (sha256 ${result.sha256})`,
  );
}
