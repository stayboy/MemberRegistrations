import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const set = 'notifications';

const states = [
  {
    state: '50-change-reasons',
    note: 're-cut 2026-12-05 (Grill 2): the list joins the grid - a chip filter row with the search inside it, one State column as a status chip, and a trailing kebab opening Edit, plus Retire while live',
  },
  {
    state: '51-change-reason-editor',
    note: 're-cut 2026-12-05 (Grill 2): the reason editor is a dialog over the list on the composer shell - the Reason step first, with the About dropdown and the SMS and Inbox inheritance line',
  },
  {
    state: '56-notification-change-notice-content',
    note: 're-cut 2026-12-05 (Grill 2): the channel tabs carry their state markers and the pane ends with Next channel: Inbox; the three-step rail stays the only stepper',
  },
  {
    state: '58-notification-change-notice-whatsapp',
    note: 're-cut 2026-12-05 (Grill 2): the WhatsApp tab carries its marker and the pane ends with Next: Review and send; the three-step rail stays the only stepper',
  },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`);
});

for (const { state, note } of states) {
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
