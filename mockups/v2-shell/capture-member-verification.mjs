import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Captures the Phase 3 contact-verification states for round `member-verification`.
 *
 * The contract is `documents/specs/member-registrations-member-record.md`, Phase 3, and the
 * header/action-row and acceptance-page clauses of `documents/specs/member-registrations-ui.md`
 * (FR-25a, FR-25b, FR-29, AC-MR1):
 *
 *   - proof is per contact, so the badge names the proof and the date - `Verified · Email ·
 *     18 Nov 2026` - in both its accessible name and its tooltip, and only when a proof exists;
 *   - `Verify membership` shows while the member has an own contact and no proof, `Confirm member`
 *     while no confirmation exists, and `Revoke verification` once any proof or confirmation exists;
 *   - the send dialog names the register-chosen channel, the short link's completion route (the
 *     member acceptance page, for every channel now that USSD verification is retired) and the
 *     expiry - never the code;
 *   - the member acceptance page at `/v#t=<token>` is public and standalone: no officer shell, no
 *     member data before acceptance (so no destination), the six-digit field and the submit verb;
 *     the masked phone belongs to the success state, which is the page's only disclosure.
 *
 * No state draws a code, and every destination is a generic mask (`+233 *** 01`,
 * `a***@example.com`) - no real contact value appears in a mock.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-shell';

const states = [
  {
    state: '23-member-verification-badge',
    target: 'shell',
    note: 'v4: M-1001 now carries a proven email and an unproven phone, so the menu offers Verify membership for the second contact - Verify membership, Confirm member and Revoke verification above the divider, then Archive and Purge; the badge, its tooltip and the rest of the record are unchanged',
  },
  {
    state: '23-member-verification-actions',
    target: 'shell',
    note: 'v1: the unverified record M-1002 with no badge and the open Actions menu carrying Verify membership and Confirm member above the divider, then Archive and Purge',
  },
  {
    state: '23-member-verification-sent',
    target: 'shell',
    note: 'v3: the send dialog names the member acceptance page as the only completion route - the masked email, the link copy and the expiry, with the USSD route retired; a single Close and no code',
  },
  {
    state: '24-member-acceptance',
    target: 'acceptance-page',
    note: 'v3: the submit verb reads Verify my contact - the page completes an email or WhatsApp code as well as a phone one - with the channel-neutral message copy, the six-digit field and the footnote unchanged',
    standalone: true,
  },
  {
    state: '24-member-acceptance-verified',
    target: 'acceptance-verified',
    note: 'v2: the success title reads Your contact is verified - channel-neutral now that the link reaches every channel - while the body still names the masked phone +233 *** 01 as proven and the close line is unchanged',
    standalone: true,
  },
];

const browser = await chromium.launch();
const errors = [];

for (const entry of states) {
  const source = `${entry.state}.html`;
  const html = readFileSync(join(here, source), 'utf8');

  if (entry.standalone === true) {
    // FR-25b: this page is outside the officer shell, so `shell-check` failing on it is the
    // expectation (see `STANDALONE_MOCKS` in scripts/mock/shell-check.mjs). Assert the absence
    // directly, so the exemption can never hide a shell that leaked in.
    const leaked = ['<header class="top"', 'class="side-nav"', 'class="side-foot"', 'class="account"'].filter(
      (marker) => html.includes(marker),
    );
    if (leaked.length > 0) {
      console.error(`${set}/${source}: the public page carries the officer shell`, leaked);
      process.exit(1);
    }
  } else {
    const { failures } = checkShell(html);
    if (failures.length > 0) {
      console.error(`${set}/${source}: the shell is incomplete`, failures);
      process.exit(1);
    }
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

  const selector = `[data-state~="${entry.target}"]`;
  const box = await page.locator(selector).boundingBox();

  const result = await recordMock({
    set,
    state: entry.state,
    note: entry.note,
    capture: async (file) => {
      await page.locator(selector).screenshot({ path: file });
    },
  });
  console.log(
    `${result.changed ? 'recorded' : 'unchanged'} ${entry.state}.png v${result.version} ` +
      `${result.sha256} ${box.width}x${box.height}`,
  );
  await page.close();
}

await browser.close();
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
