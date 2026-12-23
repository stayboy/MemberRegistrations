import { chromium } from 'playwright';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

for (const state of ['composer-from-reason', 'composer-from-scratch']) {
  await page.goto(pathToFileURL(join(here, `${state}.html`)).href, { waitUntil: 'load' });
  const box = await page.evaluate(() => {
    const d = document.querySelector('.dialog');
    const r = d.getBoundingClientRect();
    return { top: Math.round(r.top), height: Math.round(r.height), viewport: window.innerHeight };
  });
  console.log(state, JSON.stringify(box), box.height <= box.viewport ? 'FITS' : 'OVERFLOWS');
}

await browser.close();
