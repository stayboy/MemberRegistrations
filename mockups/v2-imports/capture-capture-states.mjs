import { chromium } from 'playwright';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/*
 * Captures the attendance capture states in the existing v2-imports set:
 * 02-attendance-live.png (computed live + End of session) and
 * 03-attendance-ended.png (closed session, no End action).
 */

const here = dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1480, height: 1000 }, deviceScaleFactor: 1 });

const failures = [];
page.on('pageerror', (error) => failures.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') failures.push(`console error: ${message.text()}`);
});

const shots = [
  ['02-attendance-live.html', '02-attendance-live.png'],
  ['03-attendance-ended.html', '03-attendance-ended.png'],
  ['04-attendance-past-open.html', '04-attendance-past-open.png'],
  ['05-attendance-not-started.html', '05-attendance-not-started.png'],
];

for (const [source, target] of shots) {
  await page.goto(pathToFileURL(join(here, source)).href, { waitUntil: 'load' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  });
  await page.screenshot({
    path: join(here, target),
    fullPage: true,
    animations: 'disabled',
    caret: 'hide',
  });
  console.log(`captured ${target}`);
}

await browser.close();
if (failures.length > 0) {
  console.error(failures.join('\n'));
  process.exit(1);
}
