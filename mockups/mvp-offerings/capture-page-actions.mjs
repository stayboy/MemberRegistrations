import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Captures the page-actions mock: the series detail with the `Actions` menu open beside the
 * breadcrumb, the `Refresh` icon immediately before the menu and `Back to series` still visible as
 * navigation (FR-9a / AC-50, D12).
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'mvp-offerings';
const source = '03-page-actions.html';
const state = '03-page-actions';

const { failures: shellFailures } = checkShell(readFileSync(join(here, source), 'utf8'));
if (shellFailures.length > 0) {
  console.error(`${set}/${source}: the shell is incomplete`);
  for (const failure of shellFailures) console.error(`  ${failure}`);
  process.exit(1);
}

const note = process.argv.slice(2).join(' ').trim() || 'refreshed in place (no change note given)';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

const failures = [];
page.on('pageerror', (error) => failures.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') failures.push(message.text());
});

await page.goto(pathToFileURL(join(here, source)).href);
await page.waitForLoadState('load');
const target = page.locator('[data-state~="series-actions"]');
await target.waitFor({ state: 'visible' });

const result = await recordMock({
  set,
  state,
  note,
  capture: async (file) => {
    await target.screenshot({ path: file });
  },
});
console.log(
  result.changed
    ? `recorded ${state}.png v${result.version} sha256 ${result.sha256}`
    : `${state}.png unchanged (sha256 ${result.sha256})`,
);

await browser.close();

if (failures.length > 0) {
  console.error('page errors:', failures.join('\n'));
  process.exit(1);
}
