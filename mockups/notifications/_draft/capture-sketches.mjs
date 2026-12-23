import { chromium } from 'playwright';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/* Uncatalogued sketches: no number, no history.json entry, no claim, no shell guard gate.
   They exist so the owner can see the composer before the fold fixes its shape. */
const here = dirname(fileURLToPath(import.meta.url));
const states = ['composer-from-reason', 'composer-from-scratch', 'reasons-list', 'reason-editor'];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`);
});

for (const state of states) {
  await page.goto(pathToFileURL(join(here, `${state}.html`)).href, { waitUntil: 'load' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  });
  await page.locator('body').screenshot({ path: join(here, `${state}.png`), fullPage: true });
  console.log(`sketched ${state}.png`);
}

await browser.close();
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
