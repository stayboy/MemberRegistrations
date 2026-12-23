import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Captures the Add member state from `11-add-member.html`: the form inside the shell that
 * `08-shepherding-roster.html` defines.
 *
 * The state was image-only (a PNG from the retired Fluent prototype) and therefore could not be
 * re-cut. It is rebuilt on `mock.css` and the shared shell — current nav (Members, Events, Imports,
 * Shepherding, USSD, Admin), the Date and time footer block — and carries FR-29a's section order
 * Identity → Residence → Contacts → Church, the three optional contact fields sent in the one create
 * request, the 409-against-the-field copy, and both create-form strings replaced. The 201/Location
 * success banner the old drawing had is kept.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-shell';
const source = '11-add-member.html';

const html = readFileSync(join(here, source), 'utf8');
const { failures } = checkShell(html);
if (failures.length > 0) {
  console.error(`${set}/${source}: the shell is incomplete`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1400 }, deviceScaleFactor: 1 });

const errors = [];
page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`);
});

await page.goto(pathToFileURL(join(here, source)).href, { waitUntil: 'load' });
await page.evaluate(async () => {
  await document.fonts.ready;
  await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  await new Promise((resolve) => requestAnimationFrame(() => resolve()));
});

const result = await recordMock({
  set,
  state: '11-add-member',
  note: 'rebuilt from an image-only capture onto mock.css and the shared shell, then cut for FR-29a: sections Identity -> Residence -> Contacts -> Church, three optional contact fields in the one create request, the 409-against-the-field copy, and both retired create-form strings replaced',
  capture: async (file) => {
    await page.locator('[data-state~="shell"]').screenshot({ path: file });
  },
});
console.log(
  result.changed
    ? `recorded 11-add-member.png v${result.version} sha256 ${result.sha256}`
    : `11-add-member.png unchanged (sha256 ${result.sha256})`,
);

await browser.close();
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
