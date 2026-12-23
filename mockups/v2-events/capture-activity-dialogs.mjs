import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Phase A's two dialog states, captured from the activity detail they open over. The page keeps the
 * shell behind a scrim, so the file is shell-checked like any other and the dialog is the subject.
 *
 * The count dialog carries the lanes the model declares - visitors (male, female, children) and
 * presbyters (elder, deaconess, deacon) - because a single total is the ambiguity the lanes round
 * removed. The import dialog carries the capture state it is recorded against (FR-6f, AC-7a).
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-events';
const source = '03-activity-detail.html';

const html = readFileSync(join(here, source), 'utf8');
const { failures } = checkShell(html);
if (failures.length > 0) {
  console.error(`${set}/${source}: the shell is incomplete`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}

const states = [
  {
    state: '06-record-headcount-dialog',
    scrim: 'hc-scrim',
    dialog: 'hc-dialog',
    note: 'the headcount capture dialog, opened from a session row: visitors (male, female, children) and presbyters (elder, deaconess, deacon), with the total derived from the lanes',
  },
  {
    state: '07-import-attendance-panel',
    scrim: 'import-scrim',
    dialog: 'import-dialog',
    note: 'the attendance import panel, opened from a session row: the capture state for that session, the expected columns and the parsed rows before commit',
  },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1480, height: 1000 }, deviceScaleFactor: 1 });

const errors = [];
page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`);
});

for (const { state, scrim, dialog, note } of states) {
  await page.goto(pathToFileURL(join(here, source)).href, { waitUntil: 'load' });
  await page.evaluate(({ scrim }) => {
    const element = document.getElementById(scrim);
    if (element) element.hidden = false;
  }, { scrim });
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
      await page.locator(`#${dialog}`).screenshot({ path: file });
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
