import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const set = 'notifications';

const states = [
  ['52-change-reason-email', 're-cut 2026-12-05 (Grill 2): the Email step in the reason dialog - its subject and optional email-only body, rail current on Email'],
  ['53-change-reason-whatsapp', 're-cut 2026-12-05 (Grill 2): the WhatsApp step in the reason dialog - the approved template and its ordered parameters, rail current on WhatsApp'],
  ['54-change-reason-review', 're-cut 2026-12-05 (Grill 2): the reason dialog Review step - Label and About, body, subject, WhatsApp binding, Saving does not send, and Save reason'],
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`);
});

for (const [state, note] of states) {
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
  const result = await recordMock({
    set,
    state,
    note,
    capture: async (file) => {
      await page.locator('body').screenshot({ path: file, fullPage: true });
    },
  });
  console.log(result.changed ? `recorded ${state}.png v${result.version} ${result.sha256}` : `${state}.png unchanged`);
}

await browser.close();
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
