import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/*
 * Captures the MVP release-hardening mocks: the event-detail Active offerings
 * panel and the production Simulator-hidden state. The HTML is the source;
 * these PNGs are the review artifacts. Tracked with `mockups/` (no longer git-ignored, 2026-12-23).
 */

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});

const failures = [];
page.on('pageerror', (error) => failures.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') failures.push(message.text());
});

// [name, file, state, theme]
const shots = [
  ['01-active-offerings', '01-active-offerings.html', 'success'],
  ['01-active-offerings-empty', '01-active-offerings.html', 'empty'],
  ['01-active-offerings-loading', '01-active-offerings.html', 'loading'],
  ['01-active-offerings-error', '01-active-offerings.html', 'error'],
  ['01-active-offerings-dark', '01-active-offerings.html', 'success', 'dark'],
  ['02-simulator-hidden', '02-simulator-hidden.html', 'production'],
  ['02-simulator-hidden-dark', '02-simulator-hidden.html', 'production', 'dark'],
];

for (const [name, file, state, theme] of shots) {
  const query = `state=${state}${theme ? `&theme=${theme}` : ''}`;
  const url = `${pathToFileURL(join(here, file)).href}?${query}`;
  await page.goto(url);
  await page.screenshot({ path: join(out, `${name}.png`), fullPage: true });
}

await browser.close();
if (failures.length > 0) {
  console.error(`mock render errors:\n${failures.join('\n')}`);
  process.exitCode = 1;
}
console.log(`captured ${shots.length} screenshots in ${resolve(out)}`);
