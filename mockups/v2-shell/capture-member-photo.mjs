import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Captures the Phase 2 (member photo) states for round `member-record-photo`.
 * The contract is `documents/specs/member-registrations-member-record.md`, Phase 2 and MR-14..MR-21:
 * the client centre-crops to a square, scales to 512 x 512 and re-encodes before upload; the camera is
 * a second source that falls back to the file input; and one avatar component shows the photo or the
 * initials everywhere.
 *
 * The portrait in every state is a drawn silhouette - not a photograph and not a member's image.
 * The form carries the photo as an input-height avatar; the 512 crop is the dialog's preview.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-shell';

const states = [
  {
    name: 'member-photo-form',
    note: 'v2: the photo returns to the left of the identity panel as a square 238 px wide and tall, its top flush with the first input and its bottom flush with the last input, with Change on the label line; the identity fields stack sits beside it and the card is the fields\u2019 height',
  },
  {
    name: 'member-photo-dialog',
    note: 'v1: the profile photo dialog over the record - the preview beside Choose a file, Take photo and Remove, the note that the image is cropped and re-encoded before it leaves the browser, and Cancel / Save photo',
  },
  {
    name: 'member-photo-camera',
    note: 'v1: Take photo in camera mode - the live frame with its preview tag, Capture and Cancel, and the fallback copy for a denied permission, no camera or an insecure page',
  },
  {
    name: 'members-list-photos',
    note: 'v1: the members list with a photo avatar on the first row and initials on the second, so the fallback is visible',
  },
];

const browser = await chromium.launch();
const errors = [];

for (const state of states) {
  const source = `22-${state.name}.html`;
  const html = readFileSync(join(here, source), 'utf8');
  const { failures } = checkShell(html);
  if (failures.length > 0) {
    console.error(`${set}/${source}: the shell is incomplete`, failures);
    process.exit(1);
  }

  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  page.on('pageerror', (error) => errors.push(`${source}: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`${source}: ${message.text()}`);
  });

  await page.goto(pathToFileURL(join(here, source)).href, { waitUntil: 'load' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  });

  const result = await recordMock({
    set,
    state: `22-${state.name}`,
    note: state.note,
    capture: async (file) => {
      await page.locator('[data-state~="shell"]').screenshot({ path: file });
    },
  });
  console.log(
    result.changed
      ? `recorded 22-${state.name}.png v${result.version} ${result.sha256.slice(0, 12)}`
      : `22-${state.name}.png unchanged ${result.sha256.slice(0, 12)}`,
  );
  await page.close();
}

await browser.close();
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
