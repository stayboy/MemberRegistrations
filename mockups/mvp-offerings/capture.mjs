import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Captures the MVP offering-capture mocks: the dashboard offerings landing with counted cash, and the
 * operator offering-count page, one PNG per state. Widths cover 1440, 1024 and 860; both colour schemes
 * are captured for the two success surfaces. Every state is recorded through `recordMock`.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'mvp-offerings';

for (const source of ['01-offerings-landing.html', '02-offerings-count.html']) {
  const { failures } = checkShell(readFileSync(join(here, source), 'utf8'));
  if (failures.length > 0) {
    console.error(`${set}/${source}: the shell is incomplete`);
    for (const failure of failures) console.error(`  ${failure}`);
    process.exit(1);
  }
}

const note = process.argv.slice(2).join(' ').trim() || 'refreshed in place (no change note given)';

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

const failures = [];
page.on('pageerror', (error) => failures.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') failures.push(message.text());
});

// [state, file, mock state, width, theme]
const shots = [
  ['01-offerings-landing', '01-offerings-landing.html', 'success', 1440],
  ['01-offerings-landing-empty', '01-offerings-landing.html', 'empty', 1440],
  ['01-offerings-landing-loading', '01-offerings-landing.html', 'loading', 1440],
  ['01-offerings-landing-error', '01-offerings-landing.html', 'error', 1440],
  ['01-offerings-landing-by-event', '01-offerings-landing.html', 'by-event', 1440],
  ['01-offerings-landing-by-member', '01-offerings-landing.html', 'by-member', 1440],
  ['01-offerings-landing-worklist', '01-offerings-landing.html', 'worklist', 1440],
  ['01-offerings-landing-detail', '01-offerings-landing.html', 'detail', 1440],
  ['01-offerings-landing-1024', '01-offerings-landing.html', 'success', 1024],
  ['01-offerings-landing-860', '01-offerings-landing.html', 'success', 860],
  ['01-offerings-landing-dark', '01-offerings-landing.html', 'success', 1440, 'dark'],
  ['02-offerings-count', '02-offerings-count.html', 'success', 1440],
  ['02-offerings-count-dialog', '02-offerings-count.html', 'dialog', 1440],
  ['02-offerings-count-offertory', '02-offerings-count.html', 'offertory', 1440],
  ['02-offerings-count-pledge', '02-offerings-count.html', 'pledge', 1440],
  ['02-offerings-count-pledge-officer-reason', '02-offerings-count.html', 'pledge-officer-reason', 1440],
  ['02-offerings-count-pledge-no-shepherd', '02-offerings-count.html', 'pledge-no-shepherd', 1440],
  [
    '02-offerings-count-pledge-shepherd-loading',
    '02-offerings-count.html',
    'pledge-shepherd-loading',
    1440,
  ],
  ['02-offerings-count-pledge-shepherd-error', '02-offerings-count.html', 'pledge-shepherd-error', 1440],
  ['02-offerings-count-lists', '02-offerings-count.html', 'lists', 1440],
  ['02-offerings-count-none', '02-offerings-count.html', 'none', 1440],
  ['02-offerings-count-correcting', '02-offerings-count.html', 'correcting', 1440],
  ['02-offerings-count-loading', '02-offerings-count.html', 'loading', 1440],
  ['02-offerings-count-error', '02-offerings-count.html', 'error', 1440],
  ['02-offerings-count-dark', '02-offerings-count.html', 'success', 1440, 'dark'],
  ['02-offerings-count-dialog-dark', '02-offerings-count.html', 'dialog', 1440, 'dark'],
];

for (const [state, file, mockState, width, theme] of shots) {
  await page.setViewportSize({ width: width ?? 1440, height: 900 });
  const query = `state=${mockState}${theme ? `&theme=${theme}` : ''}`;
  const url = `${pathToFileURL(join(here, file)).href}?${query}`;
  await page.goto(url);

  const result = await recordMock({
    set,
    state,
    note,
    capture: async (target) => {
      await page.screenshot({ path: target, fullPage: true });
    },
  });
  console.log(
    result.changed
      ? `recorded ${state}.png v${result.version} sha256 ${result.sha256}`
      : `${state}.png unchanged (sha256 ${result.sha256})`,
  );
}

await browser.close();
if (failures.length > 0) {
  console.error(`mock render errors:\n${failures.join('\n')}`);
  process.exit(1);
}
