import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

// The USSD console (`console.html` → `44-ussd-console.png`). One source, one PNG: this script never
// touches the phone-frame set, which `capture.mjs` owns.
//
// The page is a fixed 1440 x 900 frame, so the recorder refuses a page that scrolls, a log or handset
// that clips, a screen whose text is cut, a badge that disagrees with the screen it describes, and a
// frame log that does not end on the state the handset is showing. The shell guard runs first: a mock
// that lost a shell region is not captured at all.
const here = dirname(fileURLToPath(import.meta.url));
const set = 'ussd';
const source = 'console.html';
const state = '44-ussd-console';

const html = readFileSync(join(here, source), 'utf8');
const shell = checkShell(html);
if (shell.failures.length > 0) {
  console.error(`${set}/${source}: the shell is incomplete`);
  for (const failure of shell.failures) console.error(`  ${failure}`);
  process.exit(1);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });

const failures = [];
page.on('pageerror', (error) => failures.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') failures.push(`console error: ${message.text()}`);
});

await page.goto(pathToFileURL(join(here, source)).href);
await page.evaluate(async () => {
  await document.fonts.ready;
  await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  await new Promise((resolve) => requestAnimationFrame(() => resolve()));
});

const fit = await page.evaluate(() => {
  const log = document.querySelector('.log');
  const handset = document.querySelector('.handset');
  const screen = document.querySelector('.screen');
  const text = (element) => (element?.textContent ?? '').replace(/\n$/, '');
  return {
    documentHeight: document.documentElement.scrollHeight,
    log: log === null ? null : { scroll: log.scrollHeight, client: log.clientHeight },
    handset: handset === null ? null : { scroll: handset.scrollHeight, client: handset.clientHeight },
    screen: screen === null ? null : { scroll: screen.scrollHeight, client: screen.clientHeight },
    frames: document.querySelectorAll('.frame').length,
    frameStates: [...document.querySelectorAll('.frame pre')].map(
      (frame) => /state=\S+/.exec(frame.textContent ?? '')?.[0] ?? '',
    ),
    frameRequests: [...document.querySelectorAll('.frame pre')].map(
      (frame) => /\n(\S+) · 0244000000 · session[^\n]*/.exec(frame.textContent ?? '')?.[1] ?? '',
    ),
    screenText: text(screen),
    caption: text(document.querySelector('.screen-state')),
    badges: [...document.querySelectorAll('.badge-row .dbadge')].map((badge) =>
      badge.textContent.trim(),
    ),
    providerLabel: document.querySelector('.field .control .value')?.textContent.trim() ?? '',
    logBadge: text(document.querySelector('.log-column .block-title .dbadge')),
    actionButtons: document.querySelectorAll('.action-row .btn').length,
  };
});

const clipped = (name, box) => {
  if (box !== null && box.scroll > box.client + 1) {
    failures.push(`${name} clips: ${box.scroll}px of content in ${box.client}px`);
  }
};

if (fit.documentHeight !== 900) failures.push(`page is ${fit.documentHeight}px tall, not 900px`);
clipped('the frame log', fit.log);
clipped('the handset column', fit.handset);
clipped('the handset screen', fit.screen);
if (fit.frames !== 2) failures.push(`expected 2 frame blocks, found ${fit.frames}`);
if (fit.actionButtons !== 1) {
  failures.push(`FR-9a/AC-50: expected one \`Actions\` button, found ${fit.actionButtons}`);
}
if (fit.logBadge !== '2 frames') {
  failures.push(`the log badge reads "${fit.logBadge}", not "2 frames"`);
}

// The provider row, its badge and the character cap must agree, and the cap is read from the badge
// rather than restated here: a drawing that changes provider cannot leave a stale number behind.
if (fit.providerLabel !== 'Nalo (120 characters)') {
  failures.push(`the provider row reads "${fit.providerLabel}", not "Nalo (120 characters)"`);
}
const cap = /^nalo · (\d+) chars$/.exec(fit.badges[0] ?? '')?.[1];
if (cap !== '120') {
  failures.push(`the provider badge reads "${fit.badges[0]}", not "nalo · 120 chars"`);
}
const counted = `${fit.screenText.length}/${cap} characters`;
if (fit.badges[2] !== counted) {
  failures.push(
    `the character badge reads "${fit.badges[2]}" but the screen is ${counted} against "${fit.badges[0]}"`,
  );
}

// Every request line names the same provider the handset is set to, and the last frame is the one
// the screen and its caption show.
for (const [index, provider] of fit.frameRequests.entries()) {
  if (provider !== 'nalo') failures.push(`frame #${index + 1} carries provider "${provider}"`);
}
if (fit.frameStates.at(-1) !== 'state=profile') {
  failures.push(`the last frame's state is "${fit.frameStates.at(-1)}", not state=profile`);
}
if (fit.caption !== fit.frameStates.at(-1)) {
  failures.push(`the caption reads "${fit.caption}" but the last frame is "${fit.frameStates.at(-1)}"`);
}

if (failures.length > 0) {
  await browser.close();
  console.error(failures.join('\n'));
  process.exit(1);
}

const result = await recordMock({
  set,
  state,
  note: 're-cut 2026-12-25 (owner menu Q5): the USSD sidebar’s domain item and the member-menu frame read `Events` instead of `Activities`; the handset frame, the Nalo provider, the two blocks and the 103/120 character count are unchanged',
  capture: async (file) => {
    await page.screenshot({ path: file });
  },
});

await browser.close();
console.log(
  result.changed
    ? `recorded ${state}.png v${result.version} sha256 ${result.sha256}`
    : `${state}.png unchanged (sha256 ${result.sha256})`,
);
console.log(
  `asserted: checkShell ok · page ${fit.documentHeight}px · ${fit.frames} frames · ${fit.screenText.length}/${cap} characters · last frame ${fit.frameStates.at(-1)} · log ${fit.log.scroll}/${fit.log.client}px · handset ${fit.handset.scroll}/${fit.handset.client}px · screen ${fit.screen.scroll}/${fit.screen.client}px`,
);
