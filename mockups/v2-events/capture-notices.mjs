import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Wave 0 of the change-notice drawing set: the active event detail gains AC-52's
 * Notifications summary card, and the occurrence cancel confirmation is cut as its own
 * state over that page (FR-4a, AC-62, FR-96).
 *
 * Both are captured at the design frame - 1440 wide, deviceScaleFactor 1, `body` full
 * page - so a tall page is captured whole. The 02 cut also corrects its stale 1480 px
 * frame to the set's 1440.
 */
const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';

const states = [
  {
    state: '02-event-detail',
    note: 're-cut in round notifications-notice: the active event detail gains AC-52\'s Notifications summary card - In force, the plan revision, next send, the frozen pair and the SMS-off chip, with Open plan as its only control - and the stale 1480 px frame is corrected to 1440',
  },
  {
    state: '27-cancel-occurrence',
    note: 'new in round notifications-notice: the occurrence cancel confirmation over the event detail - the required reason, the count of scheduled notifications that stop, the silence line, and the offer to open the plan\'s composer with this date (FR-4a, AC-62, FR-96)',
  },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

const errors = [];
page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`);
});

const override = process.argv.slice(2).join(' ').trim();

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
    note: state === '02-event-detail' && override ? override : note,
    capture: async (file) => {
      await page.locator('body').screenshot({ path: file, fullPage: true });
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
