import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { recordMock } from '../../scripts/mock/record.mjs';
import { checkShell } from '../../scripts/mock/shell-check.mjs';

/*
 * Captures the shell states from `01-shell-expanded-light.html` IN PLACE, one live file per state.
 *
 * The page is the Members screen inside the shell that `08-shepherding-roster.html` defines, and it is
 * built from the spec rather than from the retired prototype capture:
 *   - nav map 4.3 -> Members, Events, Imports, Shepherding, USSD, Admin
 *   - AC-50 -> Refresh leads the action row, one verb ("Add member") is visible, no menu
 *   - FR-9a -> Import attendance belongs to the event and series detail, never this page
 *   - AC-11a -> identity reads `FullName (F, 34y)`; AC-47 -> `Contacts · n`, never a value
 *
 * States: expanded-light (Fluent), expanded-dark (data-theme="dark"), meadow-accent (the Meadow brand
 * ramp on the same page). The collapsed rail and the 360 px shell are separate cuts, because each needs
 * its own layout rules rather than a colour swap.
 */

const here = dirname(fileURLToPath(import.meta.url));
const set = 'v2-shell';
const source = '01-shell-expanded-light.html';

const html = readFileSync(join(here, source), 'utf8');
const { failures } = checkShell(html);
if (failures.length > 0) {
  console.error(`${set}/${source}: the shell is incomplete`);
  for (const failure of failures) console.error(`  ${failure}`);
  process.exit(1);
}

// The Meadow ramp's light-theme brand steps (ui/src/theme/brand.ts).
const MEADOW = { brand: '#1C7B37', brandBg: '#196C30', brandSoft: '#D1F5DB' };

const states = [
  { state: '01-shell-expanded-light', theme: null, meadow: false, accentLabel: 'Fluent', note: 'rebuilt from the spec on the shared shell: nav is Members, Events, Imports, Shepherding, USSD, Admin; one visible verb with Refresh leading; the build toolbar' },
  { state: '02-shell-collapsed-light', theme: null, meadow: false, accentLabel: 'Fluent', collapsed: true, note: 'rebuilt from the spec on the shared shell, sidebar collapsed to the 56 px rail (spec 4.2 rules 4 and 5)' },
  { state: '03-shell-expanded-dark', theme: 'dark', meadow: false, accentLabel: 'Fluent', note: 'rebuilt from the spec on the shared shell, dark theme' },
  { state: '05-meadow-accent', theme: null, meadow: true, accentLabel: 'Meadow', note: 'rebuilt from the spec on the shared shell, Meadow accent' },
  { state: '06-mobile', theme: null, meadow: false, accentLabel: 'Fluent', mobile: true, note: 'rebuilt from the spec at 360 px: the top cluster becomes Sections, the sidebar is a rail (AC-23)' },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });

const errors = [];
page.on('pageerror', (error) => errors.push(`page error: ${error.message}`));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(`console error: ${message.text()}`);
});

for (const { state, theme, meadow, accentLabel, collapsed, mobile, note } of states) {
  await page.setViewportSize(
    mobile ? { width: 360, height: 800 } : { width: 1440, height: 900 },
  );
  await page.goto(pathToFileURL(join(here, source)).href, { waitUntil: 'load' });
  await page.evaluate(
    ({ theme, meadow, brand, accentLabel, collapsed }) => {
      if (theme) document.documentElement.setAttribute('data-theme', theme);
      else document.documentElement.removeAttribute('data-theme');
      const root = document.documentElement;
      if (meadow) {
        root.style.setProperty('--brand', brand.brand);
        root.style.setProperty('--brand-bg', brand.brandBg);
        root.style.setProperty('--brand-soft', brand.brandSoft);
      } else {
        root.style.removeProperty('--brand');
        root.style.removeProperty('--brand-bg');
        root.style.removeProperty('--brand-soft');
      }
      // The appearance control names the accent the page is drawn in.
      for (const select of document.querySelectorAll('.select-mini')) {
        if (select.firstChild && select.firstChild.nodeType === Node.TEXT_NODE) {
          select.firstChild.textContent = `${accentLabel} `;
        }
      }
      // The collapsed state is the same page in its rail layout, with the toggle announcing Expand.
      const wrapper = document.querySelector('[data-state~="shell"]');
      if (collapsed && wrapper) {
        wrapper.classList.add('shell-collapsed');
        wrapper.querySelector('.side-toggle')?.setAttribute('aria-label', 'Expand sidebar');
      }
    },
    { theme, meadow, brand: MEADOW, accentLabel, collapsed },
  );
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
    await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  });

  const result = await recordMock({
    set,
    state,
    note,
    capture: async (file) => {
      await page.locator('[data-state~="shell"]').screenshot({ path: file });
    },
  });
  console.log(
    result.changed
      ? `recorded ${state}.png v${result.version} sha256 ${result.sha256}`
      : `${state}.png unchanged (sha256 ${result.sha256})`,
  );
}

await browser.close();
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}
