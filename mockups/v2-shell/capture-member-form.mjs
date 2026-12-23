import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Captures the four member form and action-row states for round `member-form-backoffice`.
 * The contract is `documents/specs/member-registrations-member-record.md`, Phase 1: the action row
 * (MR-1..MR-4), the form without the assembly join date (MR-5), the title and membership card
 * (MR-6, MR-11..MR-13), contacts read and managed on edit (MR-7), ministries applied immediately
 * (MR-8), the shepherd chosen on create and reassigned on edit (MR-9, MR-10) and reachability by
 * contact or guardian chain (MR-38..MR-42, MR-45).
 *
 * The shell is the signed v2-shell frame: same 1440 px width, top bar, sidebar and footer. Each
 * page is captured at its own height, because the form is taller than the viewport.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-shell';

const states = [
  {
    name: 'add-adult',
    note: 'v3: the Relationships card on the create form carries the guardian only - the guardian rides the create payload, the line says other relationships are added after the member exists, and the edit state keeps Select member and Add relationship',
  },
  {
    name: 'add-guardian',
    note: 'v2: the footer replaces the rejected after-the-fact link with the atomic write - the member, its contacts and the guardian link are written together, and a failed link creates nothing',
  },
  {
    name: 'edit',
    note: 'v2: the footer adds the last-contact refusal - removing the last contact of a member with no guardian is refused with 409 as well',
  },
  {
    name: 'actions',
    note: 'v1: the member record action row - Edit as the one visible primary verb beside the open Actions menu holding View contacts, Assign shepherd, Add ministry, Add relationship, Add subscription, the divider, Archive and Purge',
  },
];

const browser = await chromium.launch();
const errors = [];

for (const state of states) {
  const source = `20-member-${state.name}.html`;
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
    state: `20-member-${state.name}`,
    note: state.note,
    capture: async (file) => {
      await page.locator('[data-state~="shell"]').screenshot({ path: file });
    },
  });
  console.log(
    result.changed
      ? `recorded 20-member-${state.name}.png v${result.version} ${result.sha256.slice(0, 12)}`
      : `20-member-${state.name}.png unchanged ${result.sha256.slice(0, 12)}`,
  );
  await page.close();
}

await browser.close();
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
