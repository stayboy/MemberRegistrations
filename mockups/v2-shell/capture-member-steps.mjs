import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Captures the step-flow member form states for round `member-form-backoffice`.
 * The contract is `documents/specs/member-registrations-member-record.md`, Phase 1 "The form is a step
 * flow" and MR-48 / AC-MR38: `Person and contact`, `Church and involvement`, a conditional
 * `Relationships` step and `Review`; `Next` validates the current step, `Back` never validates, and
 * `Save` on `Review` validates everything. Fluent v9.75.1 ships no Wizard or Stepper, so the stepper
 * is composed from the house card, button and field styles.
 *
 * Layout follows the Fluent UI Blazor `Wizard` sample: a horizontal stepper directly under the
 * breadcrumb - numbered bubbles, a check per completed step, labels beneath - then the step heading,
 * then the navigation at the bottom right.
 *
 * Rails drawn: the adult create (states 1, 2 and 4) has three steps - Person and contact, Church and
 * involvement, Review - because the member has a contact and no relationships. The no-contact create
 * (state 3) and the edit (states 5 and 6) draw four, with `Relationships` before `Review`.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-shell';

const states = [
  {
    name: 'add-person-contact',
    note: 'v3: step 1 Identity carries two name boxes - First name Akosua and a required Other names holding Boateng - with the separate other-names field dropped and maiden name and alias unchanged',
  },
  {
    name: 'add-church',
    note: 'v2: step 2 current on the horizontal stepper with the first step checked, and the Back/Next pair at the bottom right',
  },
  {
    name: 'add-relationships',
    note: 'v2: the four-step stepper with Relationships current and Next disabled, its reason at the left of the navigation row',
  },
  {
    name: 'add-review',
    note: 'v2: the stepper reaches Review with the earlier steps checked, and Create member closes the navigation row',
  },
  {
    name: 'edit-involvement',
    note: 'v2: the four-step stepper for the edit with Church and involvement current, and the Back/Next pair at the bottom right',
  },
  {
    name: 'edit-review',
    note: 'v2: the edit Review current at the end of the four-step stepper, with Save changes at the bottom right',
  },
];

const browser = await chromium.launch();
const errors = [];

for (const state of states) {
  const source = `21-${state.name}.html`;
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
    state: `21-${state.name}`,
    note: state.note,
    capture: async (file) => {
      await page.locator('[data-state~="shell"]').screenshot({ path: file });
    },
  });
  console.log(
    result.changed
      ? `recorded 21-${state.name}.png v${result.version} ${result.sha256.slice(0, 12)}`
      : `21-${state.name}.png unchanged ${result.sha256.slice(0, 12)}`,
  );
  await page.close();
}

await browser.close();
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
