import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Captures the Contacts state from `16-contacts.html`: the Members page inside the shell that
 * `08-shepherding-roster.html` defines, with the read-only contacts dialog on top.
 *
 * The dialog is drawn from FR-78 as amended on 2026-11-16: a 600 px surface, a privacy note with a
 * leading information glyph and the exact two-sentence copy, a Fluent `InfoLabel`-style information
 * affordance on every group heading, 42 px rows, and the Close / Open member pair. The member
 * identity carries the signed `FullName (Gender, Ny)` label (#64) and the WhatsApp value is linked
 * to a household member (FR-31), so the row behind the dialog counts three contacts - two owned and
 * one link - and the drawing keeps its numbers.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-shell';
const source = '16-contacts.html';

const html = readFileSync(join(here, source), 'utf8');
const { failures } = checkShell(html);
if (failures.length > 0) {
  console.error(`${set}/${source}: the shell is incomplete`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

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
  state: '16-contacts',
  note: 're-cut from the moved design: the signed identity label (#64), the linked WhatsApp value (FR-31), the privacy note with its glyph, an information affordance on every group heading, a 600 px surface and 42 px rows (FR-78); the row count follows the dialog (two owned plus one link)',
  capture: async (file) => {
    await page.locator('[data-state~="shell"]').screenshot({ path: file });
  },
});
console.log(
  result.changed
    ? `recorded 16-contacts.png v${result.version} sha256 ${result.sha256}`
    : `16-contacts.png unchanged (sha256 ${result.sha256})`,
);

await browser.close();
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
