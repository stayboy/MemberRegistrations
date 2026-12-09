import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { DateTimeProvider } from './DateTimeProvider';
import { Sidebar } from './Sidebar';
import { TopNav } from './TopNav';
import { SECTIONS, sectionForPath, visibleNavItems } from './navigation';
import { ThemeProvider } from '../theme/ThemeProvider';

function ussdSection() {
  const section = SECTIONS.find((candidate) => candidate.id === 'ussd');
  if (!section) throw new Error('The USSD section is missing.');
  return section;
}

function notificationsSection() {
  const section = SECTIONS.find((candidate) => candidate.id === 'notifications');
  if (!section) throw new Error('The Notifications section is missing.');
  return section;
}

describe('USSD section render', () => {
  it('renders one USSD top-level link between Shepherding and Admin', () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <TopNav activeSection={ussdSection()} isNarrow={false} />
      </MemoryRouter>,
    );

    expect(markup).toContain('>USSD<');
    expect(markup).toContain('href="/ussd/codes"');
    expect(markup).toContain('aria-current="page"');
    expect(markup.indexOf('Shepherding')).toBeLessThan(markup.indexOf('>USSD<'));
    expect(markup.indexOf('>USSD<')).toBeLessThan(markup.indexOf('Admin'));
  });

  it('renders the USSD submenu in the shared sidebar', () => {
    const markup = renderToStaticMarkup(
      <ThemeProvider>
        <DateTimeProvider>
          <MemoryRouter>
            <Sidebar
              section={ussdSection()}
              collapsed={false}
              showToggle={false}
              onToggle={() => {}}
            />
          </MemoryRouter>
        </DateTimeProvider>
      </ThemeProvider>,
    );

    for (const label of [
      'Codes',
      'Registrations',
      'Clocking',
      'Activities',
      'Products',
      'Claims',
      'Simulator',
    ]) {
      expect(markup).toContain(`>${label}<`);
    }
    expect(markup).not.toContain('href="/ussd/headcount"');
    expect(markup).toContain('href="/ussd/simulator"');
    expect(markup).toContain('aria-label="USSD navigation"');
  });

  it('resolves every USSD route to the USSD section', () => {
    for (const item of ussdSection().items) {
      expect(sectionForPath(item.path).id).toBe('ussd');
      expect(sectionForPath(`${item.path}/detail`).id).toBe('ussd');
    }
  });

  it('drops the development-only Simulator in a deployed build but keeps every other item', () => {
    const deployedItems = visibleNavItems(ussdSection(), false).map((item) => item.label);

    expect(deployedItems).not.toContain('Simulator');
    expect(deployedItems).toEqual([
      'Codes',
      'Registrations',
      'Clocking',
      'Offerings count',
      'Activities',
      'Products',
      'Claims',
    ]);

    const localItems = visibleNavItems(ussdSection(), true).map((item) => item.label);
    expect(localItems).toContain('Simulator');
  });
});

describe('Notifications section render', () => {
  it('renders one top-level link after Events and before Imports', () => {
    const markup = renderToStaticMarkup(
      <MemoryRouter>
        <TopNav activeSection={notificationsSection()} isNarrow={false} />
      </MemoryRouter>,
    );

    expect(markup).toContain('href="/notifications/templates"');
    expect(markup).toContain('aria-current="page"');
    expect(markup.indexOf('>Events<')).toBeLessThan(markup.indexOf('>Notifications<'));
    expect(markup.indexOf('>Notifications<')).toBeLessThan(markup.indexOf('>Imports<'));
  });

  it("renders FR-49's six sub-nav items, in its order, with the Defaults hand-off", () => {
    const markup = renderToStaticMarkup(
      <ThemeProvider>
        <DateTimeProvider>
          <MemoryRouter>
            <Sidebar
              section={notificationsSection()}
              collapsed={false}
              showToggle={false}
              onToggle={() => {}}
            />
          </MemoryRouter>
        </DateTimeProvider>
      </ThemeProvider>,
    );

    const labels = [
      'Templates',
      'Deliveries',
      'Plans',
      'Mutes &amp; blocks',
      'Reasons',
      'Defaults',
    ];
    let previous = -1;
    for (const label of labels) {
      const at = markup.indexOf(`>${label}<`);
      expect(at, `${label} is missing from the sub-nav`).toBeGreaterThan(previous);
      previous = at;
    }

    expect(markup).toContain('href="/notifications/templates"');
    expect(markup).toContain('href="/notifications/deliveries"');
    expect(markup).toContain('href="/notifications/plans"');
    expect(markup).toContain('href="/notifications/mutes-blocks"');
    expect(markup).toContain('href="/notifications/reasons"');
    expect(markup).toContain('href="/admin/defaults"');
    expect(markup).toContain('aria-label="Notifications navigation"');
  });

  it('resolves every Notifications route to the section, except Defaults to Admin', () => {
    for (const item of notificationsSection().items) {
      if (item.path === '/admin/defaults') {
        expect(sectionForPath(item.path).id).toBe('admin');
        continue;
      }
      expect(sectionForPath(item.path).id).toBe('notifications');
      expect(sectionForPath(`${item.path}/detail`).id).toBe('notifications');
    }

    expect(sectionForPath('/notifications').id).toBe('notifications');
  });
});
