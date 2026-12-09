import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { ArchiveRegular } from '@fluentui/react-icons';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RowActionsMenu, type RowAction } from './RowActionsMenu';

interface MenuItemSeed {
  readonly id: string;
  readonly label: string;
  readonly destructive?: boolean;
}

/**
 * P-1's row-menu contract, asserted as accessibility and behaviour rather than
 * appearance: an icon-only trigger at row scope whose `aria-haspopup` and
 * open-state `aria-expanded` come from Fluent's own trigger, a destructive item
 * after the separator, and focus back on the trigger when the menu closes.
 */
function renderMenu(
  seeds: readonly MenuItemSeed[],
  onSelect = vi.fn(),
): { readonly trigger: HTMLElement; readonly onSelect: () => void } {
  const items: readonly RowAction[] = seeds.map((seed) => ({
    ...seed,
    icon: seed.destructive ? <ArchiveRegular /> : undefined,
    onSelect,
  }));
  render(
    <FluentProvider theme={webLightTheme}>
      <RowActionsMenu label="Actions for Sunday reminder" items={items} />
    </FluentProvider>,
  );
  return {
    trigger: screen.getByRole('button', { name: 'Actions for Sunday reminder' }),
    onSelect,
  };
}

describe('RowActionsMenu', () => {
  it('is an icon-only trigger that exposes aria-haspopup and no closed aria-expanded', () => {
    const { trigger } = renderMenu([{ id: 'archive', label: 'Archive', destructive: true }]);

    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).not.toHaveAttribute('aria-expanded');
    // Icon-only: the accessible name is the label, and no visible text repeats it.
    expect(trigger.textContent).toBe('');
  });

  it('draws the destructive item after the separator and runs it', async () => {
    const user = userEvent.setup();
    const { trigger, onSelect } = renderMenu([
      { id: 'contacts', label: 'Contacts' },
      { id: 'archive', label: 'Archive', destructive: true },
    ]);

    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const items = await screen.findAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual(['Contacts', 'Archive']);

    // The destructive group opens on a separator, and it is the preceding sibling.
    const destructive = screen.getByRole('menuitem', { name: 'Archive' });
    expect(destructive.previousElementSibling).toHaveAttribute('aria-hidden', 'true');

    await user.click(destructive);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('returns focus to the trigger when the menu closes with Escape', async () => {
    const user = userEvent.setup();
    const { trigger } = renderMenu([{ id: 'archive', label: 'Archive', destructive: true }]);

    await user.click(trigger);
    await screen.findByRole('menuitem', { name: 'Archive' });
    await user.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('menuitem', { name: 'Archive' })).toBeNull());
    expect(trigger).toHaveFocus();
  });

  it('renders nothing rather than an empty kebab', () => {
    render(
      <FluentProvider theme={webLightTheme}>
        <RowActionsMenu label="Actions for Sunday reminder" items={[]} />
      </FluentProvider>,
    );

    expect(screen.queryByRole('button', { name: 'Actions for Sunday reminder' })).toBeNull();
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
