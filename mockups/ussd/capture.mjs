import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here);
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
await page.goto(pathToFileURL(join(here, 'simulator.html')).href);

const ctx = await page.evaluate(() => {
  const ev = window.__mock.events[0];
  const selected = [ev.offerings[0], ev.offerings[1]];
  return {
    event: ev,
    offering: ev.offerings[1],
    amountMinor: 5000,
    selected,
    splits: [2000, 3000],
    confirmText:
      'You split GHS 20.00 to Welfare Fund, GHS 30.00 to Building Fund. Total GHS 50.00.',
    code: 'MR-7K2M9Q',
    dateText: '30/11/2026',
    pledge: window.__mock.pledges[0],
    product: window.__mock.products[0],
    sub: window.__mock.subscribed[1],
    memberNo: 'M-1006',
    delegate: 'Kwame Asante',
    reason: 'At the hospital',
    period: 'this month',
    reference: 'REG-7K2M9Q',
    counts: [20, 30, 40],
    lowProfile: window.__mock.profiles.low,
    household: window.__mock.products[2],
    church: window.__mock.products[5],
    inherited: window.__mock.subscribed[2]
  };
});

const shots = [
  ['02-member-main', 'member', 'main', {}],
  ['03-presbyter-main', 'presbyter', 'main', {}],
  ['04-offerings-menu', 'member', 'offerings-menu', {}],
  ['05-my-payments', 'member', 'my-payments', {}],
  ['05b-top-events', 'member', 'top-events', {}],
  ['06-my-profile-regular', 'member', 'profile', {}],
  ['07-my-profile-non-regular', 'member', 'profile', { profile: ctx.lowProfile }],
  ['08-activities-today', 'member', 'activities-today', {}],
  ['09-activities-week', 'member', 'activities-week', {}],
  ['10-activity-detail', 'member', 'activity-detail', {}],
  ['10b-activity-detail-no-media', 'member', 'activity-detail', { media: false }],
  ['10c-activities-media', 'member', 'activities-media', {}],
  ['10d-activities-media-nalo', 'member', 'activities-media-nalo', {}],
  ['11-welfare-list', 'member', 'welfare-list', {}],
  ['12-welfare-list-all', 'member', 'welfare-list-all', {}],
  ['13-give-events', 'member', 'give-event', {}],
  ['14-give-amount', 'member', 'give-amount', { event: ctx.event }],
  ['15-give-offerings', 'member', 'give-offerings', { event: ctx.event }],
  ['16-give-split', 'member', 'give-split', {
    event: ctx.event,
    amountMinor: ctx.amountMinor,
    selected: ctx.selected
  }],
  ['17-give-confirm-lay-terms', 'member', 'give-confirm', { confirmText: ctx.confirmText }],
  ['18-give-done', 'member', 'give-done', { confirmText: ctx.confirmText, code: ctx.code }],
  ['19-pledge-confirm', 'member', 'pledge-confirm', {
    amountMinor: ctx.amountMinor,
    offering: ctx.offering,
    dateText: ctx.dateText
  }],
  ['20-my-pledges', 'member', 'pledges', {}],
  ['21-redeem-pledge', 'member', 'redeem-confirm', { pledge: ctx.pledge }],
  ['22-attendance-today-member', 'member', 'attendance-today', {}],
  ['23-attendance-today-presbyter', 'presbyter', 'attendance-today', {}],
  ['24-one-time-code', 'member', 'punch-code', {}],
  ['25-anonymous-registered', 'anonymous', 'register-done', { reference: ctx.reference }],
  ['26-subscription-detail', 'member', 'subscription-detail', { product: ctx.product }],
  ['27-subscription-dependents', 'member', 'subscription-dependents', { product: ctx.household }],
  ['28-subscription-done-church', 'member', 'subscription-done', { product: ctx.church, dependents: 0 }],
  ['29-my-services', 'member', 'my-subscriptions', {}],
  ['30-subscription-status-inherited', 'member', 'subscription-status', { sub: ctx.inherited }],
  ['31-clocking-menu', 'presbyter', 'clocking-menu', {}],
  ['32-presbyter-delegated', 'presbyter', 'clock-delegated', {}],
  ['33-expected-counts-confirm', 'presbyter', 'expected-confirm', { counts: ctx.counts }],
  ['34-delegate-done', 'presbyter', 'delegate-done', { delegate: ctx.delegate, reason: ctx.reason }]
];

// The states below are captured once each by `capturePhone` (which runs the frame guard); a second,
// unguarded pass here would overwrite a recorded PNG before `recordMock` compares it.

// --- the frame guard -----------------------------------------------------------------------------
// Every handset screen is drawn at its declared budget: 182 characters on the HMAC reference, 120 on
// Nalo. A drawn line is display text, so `·` and the typographic marks are folded to their wire
// spelling by the same rule `src/domain/gsm7.ts` applies (`SEPARATOR` retired the middle dot for
// ` - `); anything that survives the fold outside the basic GSM 03.38 table would force the whole
// frame to UCS-2, so the guard fails on it instead of silently accepting a 80-character frame.
const REFERENCE_BUDGET = 182;
const FRAME_BUDGET = new Map([
  ['10d-activities-media-nalo', 120],
  ['51b-item-body-nalo', 120],
  ['55b-settings-nalo', 120],
  ['65b-access-activities-nalo', 120],
  ['66b-access-media-nalo', 120]
]);

// --- built-frame parity -------------------------------------------------------------------------
// The round-3 occurrence-media states draw the machine's own text, not a display sketch
// (parity re-cut 2026-12-25). Each string below is the render `src/ussd/machine.ts` produces for the
// state's fixture - `activities.event` / `activities.media` with the Harvest Service context, and
// `notifications` / `notifications.item` / `notifications.body` / `notifications.muted` with the
// posted-media notice - spelled out here so a drawing that drifts from the wire fails the capture
// instead of being signed. The values are the build's: a change on either side is a deliberate parity
// re-cut. `tests/unit/ussd-media.test.ts` pins `10c`/`10d` (155 and 98) from the other end.
const BUILT_FRAMES = new Map([
  [
    '10-activity-detail',
    [
      'Harvest Service',
      '9 Nov 2026 - 09:00',
      'Main Auditorium',
      '',
      '1 Attendance summary',
      '2 Give to an offering',
      '3 Media',
      '9 Back'
    ].join('\n')
  ],
  [
    '10b-activity-detail-no-media',
    [
      'Harvest Service',
      '9 Nov 2026 - 09:00',
      'Main Auditorium',
      '',
      '1 Attendance summary',
      '2 Give to an offering',
      '9 Back'
    ].join('\n')
  ],
  [
    '10c-activities-media',
    [
      'Media - Harvest Service',
      '9 Nov 2026 - 09:00',
      'Main Auditorium',
      '',
      'Order of service',
      'PDF - bit.ly/9c1e4a7b2d',
      'Watch the service live',
      'Link - bit.ly/4b7d2e9a0c',
      '9 Back'
    ].join('\n')
  ],
  [
    '10d-activities-media-nalo',
    [
      'Media - Harvest Service',
      '9 Nov 2026 - 09:00',
      '',
      'Order of service',
      'PDF - bit.ly/9c1e4a7b2d',
      '0 More',
      '9 Back'
    ].join('\n')
  ],
  [
    '48-inbox',
    [
      'Notifications - 4 new',
      '1 Harvest Service - 9 Nov',
      '2 Communion Service - 9 Nov',
      '0 More',
      '7 Upcoming',
      '8 Profile',
      '9 Back',
      '00 Main'
    ].join('\n')
  ],
  [
    '50-item-summary',
    [
      'Harvest Service',
      '9 Nov',
      '1 Open',
      '2 Mute event',
      '3 Mute period',
      '4 Read',
      '9 Back',
      '00 Main'
    ].join('\n')
  ],
  [
    '51-item-body',
    [
      'Harvest Service',
      '9 Nov',
      'Order of service',
      'bit.ly/9c1e4a7b2d',
      '9 Back',
      '00 Main'
    ].join('\n')
  ],
  [
    '51b-item-body-nalo',
    [
      'Harvest Service',
      '9 Nov',
      'Order of service',
      'bit.ly/9c1e4a7b2d',
      '9 Back',
      '00 Main'
    ].join('\n')
  ],
  [
    '54-mute-confirm',
    ['Muted 9 Dec', 'Harvest Service', '9 Back', '00 Main'].join('\n')
  ]
]);

// --- verified anonymous access frames (spec 2026-12-25) ------------------------------------------
// The four `access.*` states and the re-cut anonymous menu are **target** frames: the machine has no
// renderer for them until the portal + USSD build round, so the frame is pinned to the approved spec's
// own text (Q22/Q23: `Event access`, `Enter event code`, `No media or activities`, `menu.event_access`)
// instead of to a build that does not exist yet. Pinning it here means the build round can either match
// these bytes or the difference is a deliberate re-cut with its own note.
const TARGET_FRAMES = new Map([
  [
    '01-anonymous-main',
    [
      'Welcome to Grace Chapel',
      '',
      '1 Register',
      '2 Offerings',
      '3 Events',
      '4 Attendance',
      '5 Event access',
      '6 Exit'
    ].join('\n')
  ],
  [
    '63-access-code',
    ['Event access', '', 'Enter event code', '(6 digits)', '', '9 Back', '00 Main'].join('\n')
  ],
  [
    '64-access-event',
    [
      'Event access',
      'Harvest Service',
      '9 Nov 2026 - 09:00',
      'Main Auditorium',
      '',
      '1 Activities',
      '2 Media',
      '9 Back',
      '00 Main'
    ].join('\n')
  ],
  [
    '65-access-activities',
    [
      'Activities',
      'Harvest Service',
      '9 Nov 2026 - 09:00',
      '',
      'Welcome and notices 09:00-09:10',
      'Sermon 09:45-10:30',
      '0 More',
      '9 Back',
      '00 Main'
    ].join('\n')
  ],
  [
    '65b-access-activities-nalo',
    [
      'Activities',
      'Harvest Service',
      '9 Nov 2026 - 09:00',
      '',
      'Welcome and notices 09:00-09:10',
      '0 More',
      '9 Back',
      '00 Main'
    ].join('\n')
  ],
  [
    '66-access-media',
    [
      'Media - Harvest Service',
      '9 Nov 2026 - 09:00',
      'Main Auditorium',
      '',
      'Order of service',
      'PDF - bit.ly/9c1e4a7b2d',
      'Watch the service live',
      'Link - bit.ly/4b7d2e9a0c',
      '9 Back',
      '00 Main'
    ].join('\n')
  ],
  [
    '66b-access-media-nalo',
    [
      'Media - Harvest Service',
      '9 Nov 2026 - 09:00',
      '',
      'Order of service',
      'PDF - bit.ly/9c1e4a7b2d',
      '0 More',
      '9 Back',
      '00 Main'
    ].join('\n')
  ],
  [
    '67-access-empty',
    [
      'Event access',
      'Harvest Service',
      '9 Nov 2026 - 09:00',
      'Main Auditorium',
      '',
      'No media or activities',
      '9 Back',
      '00 Main'
    ].join('\n')
  ]
]);

// --- change notes for the states this round cuts -------------------------------------------------
// A state with a note is recorded through `recordMock` (archive + history.json); every other state is
// captured in place, so a run of the whole set cannot rewrite history for drawings nobody touched.
const NOTES = new Map([
  [
    '08-activities-today',
    're-cut 2026-12-25 (owner: "rename all activities to event"): the title reads `Events · today`; the rows, keys and ordering are unchanged'
  ],
  [
    '09-activities-week',
    're-cut 2026-12-25 (owner: "rename all activities to event"): the title reads `Events · this week`; the rows, keys and ordering are unchanged'
  ],
  [
    '02-member-main',
    're-cut 2026-12-25 (owner menu Q5): the top-level label `2 Activities` reads `2 Events`; the ordering and every other line are unchanged'
  ],
  [
    '03-presbyter-main',
    're-cut 2026-12-25 (owner menu Q5): the top-level label `2 Activities` reads `2 Events`, with `Yaw Owusu · presbyter` as its identity line; the ordering and every other line are unchanged'
  ],
  [
    '01-anonymous-main',
    're-cut 2026-12-25 (verified anonymous access + owner menu Q5): the menu reads `1 Register` / `2 Offerings` / `3 Events` / `4 Attendance` / `5 Event access` / `6 Exit` - the top-level label is Events and the new entry keeps its `5` before `6 Exit`'
  ],
  [
    '63-access-code',
    'new state, verified anonymous access: `access.code` - the `Event access` prompt `Enter event code` with the `(6 digits)` hint, no code drawn, `9 Back` and `00 Main`'
  ],
  [
    '64-access-event',
    'new state, verified anonymous access: the verified occurrence hub `Event access` with event, date/time and venue and the fixed keys `1 Activities` / `2 Media`, then `9 Back` and `00 Main`'
  ],
  [
    '65-access-activities',
    'new state, verified anonymous access: `access.activities` lists the scheduled sub-activities as name and time range, two rows at 182 with `0 More`, then `9 Back` and `00 Main`'
  ],
  [
    '65b-access-activities-nalo',
    'new state, verified anonymous access: the same sub-activity list at Nalo 120 - one row a page with `0 More`'
  ],
  [
    '66-access-media',
    'new state, verified anonymous access: `access.media` mirrors `10c` item for item - title, type and the shortened `bit.ly/<10-char>` link - and adds the verified flow\'s `00 Main`'
  ],
  [
    '66b-access-media-nalo',
    'new state, verified anonymous access: the same media list at Nalo 120, one item a page, no venue line, `0 More`, then `9 Back` and `00 Main`'
  ],
  [
    '67-access-empty',
    'new state, verified anonymous access: the hub after a valid code when nothing is allowed - `No media or activities` and no action keys, then `9 Back` and `00 Main`'
  ]
]);

// One drawing predates the guard, exceeds the reference budget and sits outside every re-cut list so
// far (round `ussd-notification-mocks` introduced the exception; round `ussd-payments-split` re-cut
// `05` and deleted its entry). Its measured length is pinned so the exception stays visible: an edit
// to the drawing fails here until it is re-cut to fit and the entry is deleted.
const LEGACY_OVER_BUDGET = new Map([['12-welfare-list-all', 206]]);

const GSM_BASIC = new Set(
  (
    '@\u00a3$\u00a5\u00e8\u00e9\u00f9\u00ec\u00f2\u00c7\n\u00d8\u00f8\r\u00c5\u00e5' +
    '\u0394_\u03a6\u0393\u039b\u03a9\u03a0\u03a8\u03a3\u0398\u039e \u00c6\u00e6\u00df\u00c9' +
    ' !"#\u00a4%&\'()*+,-./0123456789:;<=>?' +
    '\u00a1ABCDEFGHIJKLMNOPQRSTUVWXYZ\u00c4\u00d6\u00d1\u00dc\u00a7\u00bf' +
    'abcdefghijklmnopqrstuvwxyz\u00e4\u00f6\u00f1\u00fc\u00e0'
  ).split('')
);

// The display-to-wire fold, mirroring `PUNCTUATION` in src/domain/gsm7.ts.
const PUNCTUATION = {
  '\u2018': "'",
  '\u2019': "'",
  '\u201a': "'",
  '\u201b': "'",
  '\u201c': '"',
  '\u201d': '"',
  '\u201e': '"',
  '\u201f': '"',
  '\u2012': '-',
  '\u2013': '-',
  '\u2014': '-',
  '\u2015': '-',
  '\u2212': '-',
  '\u2026': '...',
  '\u00b7': '-',
  '\u00a0': ' ',
  '\u2007': ' ',
  '\u202f': ' '
};

function wireForm(text) {
  let folded = '';
  for (const character of text.normalize('NFD')) {
    if (/\p{M}/u.test(character)) continue;
    folded += PUNCTUATION[character] ?? character;
  }
  return folded;
}

const failures = [];
const legacyNotes = [];
const records = [];

async function capturePhone(name, persona, state, stateCtx) {
  if (process.argv.length > 2 && !process.argv.slice(2).some((prefix) => name.startsWith(prefix))) return;
  await page.evaluate(([p, s, c]) => window.__mock.set(p, s, c), [persona, state, stateCtx]);

  if (NOTES.has(name)) {
    const result = await recordMock({
      set: 'ussd',
      state: name,
      note: NOTES.get(name),
      capture: async (file) => {
        await page.locator('.phone').screenshot({ path: file });
      }
    });
    records.push(
      result.changed
        ? `${name}.png v${result.version} sha256 ${result.sha256}`
        : `${name}.png unchanged (sha256 ${result.sha256})`
    );
  } else {
    await page.locator('.phone').screenshot({ path: join(out, `${name}.png`) });
  }

  const text = await page.locator('.screen').textContent();
  const pinned = BUILT_FRAMES.get(name);
  if (pinned !== undefined && text !== pinned) {
    failures.push(
      `${name}: the drawing is not the built frame\n    drawn: ${JSON.stringify(text)}\n    built: ${JSON.stringify(pinned)}`
    );
  }
  const target = TARGET_FRAMES.get(name);
  if (target !== undefined && text !== target) {
    failures.push(
      `${name}: the drawing is not the pinned target frame\n    drawn: ${JSON.stringify(text)}\n    target: ${JSON.stringify(target)}`
    );
  }
  const budget = FRAME_BUDGET.get(name) ?? REFERENCE_BUDGET;
  const legacy = LEGACY_OVER_BUDGET.get(name);
  if (legacy !== undefined) {
    if (text.length !== legacy) {
      failures.push(
        `${name}: the pinned legacy length is ${legacy}, the screen is ${text.length}; re-cut it to fit ${budget} and delete the exception`
      );
    }
    legacyNotes.push(`${name} ${text.length}/${budget} (pinned legacy exception)`);
  } else if (text.length > budget) {
    failures.push(`${name}: ${text.length} > ${budget} characters`);
  }

  const outside = [...new Set([...wireForm(text)])].filter((character) => !GSM_BASIC.has(character));
  if (outside.length > 0) {
    failures.push(
      `${name}: outside basic GSM 03.38 after the display fold: ${outside
        .map((character) => JSON.stringify(character))
        .join(', ')}`
    );
  }
}

for (const [name, persona, state, stateCtx] of shots) {
  await capturePhone(name, persona, state, stateCtx);
}

// Back office: one PNG per tab, full page at 1280 wide.
const admin = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
await admin.goto(pathToFileURL(join(here, 'back-office.html')).href);
const tabs = [
  ['35-back-office-codes', 'codes'],
  ['36-back-office-requests', 'requests'],
  ['37-back-office-delegation', 'delegation'],
  ['38-back-office-expected', 'expected'],
  ['39-back-office-products', 'products'],
  ['40-back-office-subscriptions', 'subs'],
  ['41-back-office-claims', 'claims']
];
for (const [name, tab] of tabs) {
  if (process.argv.length > 2 && !process.argv.slice(2).some((prefix) => name.startsWith(prefix))) continue;
  await admin.click(`#tabs button[data-tab="${tab}"]`);
  await admin.screenshot({ path: join(out, `${name}.png`), fullPage: true });
}

// Member-initiated verification (member-verification-initiation.md): the journey is `My Profile` with
// `1 Verify contact` (the trigger), then the notice naming the register-chosen channel and its mask.
// The acceptance page completes the code, so neither screen carries a prompt, a code or a token;
// `9 Back` is the notice's only key.
const verifyShots = [
  ['42-verify-profile', 'member', 'verify-profile', {}],
  ['43-verify-sent', 'member', 'verify-sent', {
    destination: { channel: 'email', masked: 'a***@example.com' }
  }]
];
for (const [name, persona, state, stateCtx] of verifyShots) {
  await capturePhone(name, persona, state, stateCtx);
}

// Notifications (N-11): sixteen screens cut from the round's copy tables, the fourteen 182 frames
// plus the two Nalo-120 variants. `60` (the cadence picker) was retired by round
// `ussd-cadence-retire`; `61`-`62` are the two item details the `ussd-notification-code` round drew,
// and `57` was re-cut there so every block row is selectable. The drawing `48` continues the set's
// numbering at 48. Round `occurrence-media-ussd` re-cut `48`, `50`, `51`, `51b` and `54` to the
// posted-media notice of the Harvest Service occurrence (the pending row names the event whose media
// was posted; the body carries the settled `bit.ly/<10-char>` shortened link, and `10d` is the Nalo
// 120 cut of the media list, one item a page with `0 More`). The parity re-cut of 2026-12-25 replaced
// the set's hand-drawn `·` and long dates in those five with the machine's own wire text - the ` - `
// SEPARATOR, `compactDate` (`9 Nov`), the handset glossary shorts (`Mute event`, `Mute period`,
// `Read`, `Muted`), the two-row inbox and the `9 Back` + `00 Main` footer - and `BUILT_FRAMES` above
// now refuses a drawing that does not match it.
const notificationShots = [
  ['48-inbox', 'member', 'inbox', {}],
  ['49-inbox-empty', 'member', 'inbox-empty', {}],
  ['50-item-summary', 'member', 'item-summary', {}],
  ['51-item-body', 'member', 'item-body', {}],
  ['51b-item-body-nalo', 'member', 'item-body-nalo', {}],
  ['52-system-summary', 'member', 'system-summary', {}],
  ['53-duration', 'member', 'duration', {}],
  ['54-mute-confirm', 'member', 'mute-confirm', {}],
  ['55-settings', 'member', 'settings', {}],
  ['55b-settings-nalo', 'member', 'settings-nalo', {}],
  ['56-muted-items', 'member', 'muted-items', {}],
  ['57-blocked-channels', 'member', 'blocked-channels', {}],
  ['58-block-channel', 'member', 'block-channel', {}],
  ['59-block-confirm', 'member', 'block-confirm', {}],
  ['61-muted-item', 'member', 'muted-item', {}],
  ['62-blocked-item', 'member', 'blocked-item', {}]
];
for (const [name, persona, state, stateCtx] of notificationShots) {
  await capturePhone(name, persona, state, stateCtx);
}

// Verified anonymous access (spec 2026-12-25, Q2/Q12/Q20/Q22/Q23): the anonymous menu re-cut, the code
// prompt, the verified hub, the scheduled sub-activity list and the media list at both budgets, and the
// honest empty hub. `63`-`67` continue the set's numbering; the `b` cuts are the Nalo-120 frames.
const accessShots = [
  ['01-anonymous-main', 'anonymous', 'main', {}],
  ['63-access-code', 'anonymous', 'access-code', {}],
  ['64-access-event', 'anonymous', 'access-event', {}],
  ['65-access-activities', 'anonymous', 'access-activities', {}],
  ['65b-access-activities-nalo', 'anonymous', 'access-activities-nalo', {}],
  ['66-access-media', 'anonymous', 'access-media', {}],
  ['66b-access-media-nalo', 'anonymous', 'access-media-nalo', {}],
  ['67-access-empty', 'anonymous', 'access-empty', {}]
];
for (const [name, persona, state, stateCtx] of accessShots) {
  await capturePhone(name, persona, state, stateCtx);
}

if (failures.length > 0) {
  await browser.close();
  console.error(`frame guard: ${failures.length} failure(s)`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}
for (const note of legacyNotes) console.log(`frame guard: ${note}`);
for (const record of records) console.log(record);

await browser.close();
console.log(
  `captured ${shots.length + tabs.length + verifyShots.length + notificationShots.length + accessShots.length} screenshots in ${resolve(out)}`
);
