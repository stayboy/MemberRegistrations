/*
 * A 1:1 comparison for a mock re-cut: before, after, and the pixels that moved between them.
 *
 *   node mockups/v2-events/compare-1to1.mjs <before.png> <after.png> <out.png> ["before label"] ["after label"]
 *
 * The images are stacked at their own size on one canvas, labelled, and a third panel paints every
 * differing pixel in red over a lightened copy of the after-image, so a change that only moved eight
 * corner pixels is as visible as one that moved a column. The numbers - the differing-pixel bounding box,
 * the count, and the largest per-channel delta - are printed as JSON for the record.
 *
 * It is a review aid, not a recorder: it writes only the file you name, never a state's live image.
 */

import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const [before, after, out, beforeLabel = 'before', afterLabel = 'after'] = process.argv.slice(2);
if (out === undefined) {
  console.error('usage: compare-1to1.mjs <before.png> <after.png> <out.png> [before label] [after label]');
  process.exit(1);
}

const dataUrl = (file) => `data:image/png;base64,${readFileSync(resolve(file)).toString('base64')}`;

/* Both images are embedded as data URLs so the canvases stay same-origin and `getImageData` reads them
   without a file-access flag. */
const page_ = `<!doctype html>
<html><head><meta charset="utf-8" />
<style>
  body { margin: 0; padding: 16px; background: #f3f3f3; font: 12px/1.4 "Segoe UI", sans-serif; color: #242424; }
  h2 { margin: 0 0 6px; font-size: 13px; font-weight: 600; }
  figure { margin: 0 0 14px; }
  img, canvas { display: block; border: 1px solid #d0d0d0; background: #fff; }
  .row { display: flex; gap: 14px; align-items: flex-start; }
  .stat { font-family: Consolas, monospace; font-size: 11.5px; color: #424242; margin: 0 0 10px; }
</style></head>
<body>
  <p class="stat" id="stat">measuring...</p>
  <figure><h2 id="l1"></h2><img id="a" /></figure>
  <figure><h2 id="l2"></h2><img id="b" /></figure>
  <figure><h2>difference (red = a pixel that moved)</h2><canvas id="d"></canvas></figure>
  <script>
    const A = ${JSON.stringify(dataUrl(before))};
    const B = ${JSON.stringify(dataUrl(after))};
    document.getElementById('l1').textContent = ${JSON.stringify(beforeLabel)};
    document.getElementById('l2').textContent = ${JSON.stringify(afterLabel)};
    const load = (src) => new Promise((done) => {
      const image = new Image();
      image.onload = () => done(image);
      image.src = src;
    });
    (async () => {
      const a = await load(A);
      const b = await load(B);
      document.getElementById('a').src = a.src;
      document.getElementById('b').src = b.src;
      const w = Math.max(a.naturalWidth, b.naturalWidth);
      const h = Math.max(a.naturalHeight, b.naturalHeight);
      const read = (image) => {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(image, 0, 0);
        return ctx.getImageData(0, 0, w, h).data;
      };
      const pa = read(a);
      const pb = read(b);
      const diff = document.getElementById('d');
      diff.width = w;
      diff.height = h;
      const dctx = diff.getContext('2d');
      const image = dctx.createImageData(w, h);
      let minX = w, minY = h, maxX = -1, maxY = -1, count = 0, maxDelta = 0;
      for (let i = 0; i < pa.length; i += 4) {
        const delta = Math.max(
          Math.abs(pa[i] - pb[i]),
          Math.abs(pa[i + 1] - pb[i + 1]),
          Math.abs(pa[i + 2] - pb[i + 2]),
          Math.abs(pa[i + 3] - pb[i + 3]),
        );
        const p = i / 4;
        const x = p % w;
        const y = (p - x) / w;
        if (delta > 0) {
          count += 1;
          maxDelta = Math.max(maxDelta, delta);
          if (x < minX) minX = x;
          if (y < minY) minY = y;
          if (x > maxX) maxX = x;
          if (y > maxY) maxY = y;
          image.data[i] = 200; image.data[i + 1] = 20; image.data[i + 2] = 20; image.data[i + 3] = 255;
        } else {
          image.data[i] = 255; image.data[i + 1] = 255; image.data[i + 2] = 255; image.data[i + 3] = 255;
        }
      }
      dctx.putImageData(image, 0, 0);
      const box = count === 0 ? null : { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
      document.getElementById('stat').textContent =
        'size ' + w + 'x' + h + ' · differing pixels ' + count +
        (box ? ' · bbox ' + box.w + 'x' + box.h + ' at ' + box.x + ',' + box.y : '') +
        ' · max channel delta ' + maxDelta;
      window.__report = JSON.stringify({ size: { w, h }, count, box, maxDelta });
      document.title = 'ready';
    })();
  </script>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
await page.setContent(page_, { waitUntil: 'load' });
await page.waitForFunction(() => document.title === 'ready');
const report = await page.evaluate(() => window.__report);
await page.screenshot({ path: out, fullPage: true });
/* The diff panel on its own, at full size: a difference map is only useful if it can be read without
   the two full frames above it. */
const diffOut = out.replace(/\.png$/i, '') + '-diff.png';
await page.locator('#d').screenshot({ path: diffOut });
await browser.close();
console.log(out);
console.log(diffOut);
console.log(report);
