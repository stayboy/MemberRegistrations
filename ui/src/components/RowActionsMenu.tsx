import {
  Button,
  Menu,
  MenuDivider,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
} from '@fluentui/react-components';
import { MoreHorizontalRegular } from '@fluentui/react-icons';
import type { ReactElement, ReactNode } from 'react';

export interface RowAction {
  readonly id: string;
  readonly label: string;
  readonly icon?: ReactElement;
  readonly onSelect: () => void;
  readonly disabled?: boolean;
  /** Rendered after the separator, and last, as P-1's destructive group requires. */
  readonly destructive?: boolean;
}

/**
 * P-1's trailing row menu (`documents/specs/ui-patterns.md`, FR-9a's row-scope
 * clause). One data row's secondary verbs: an **icon-only** trigger at row scope,
 * which is correct here and forbidden at page scope, and Fluent's own `Menu`
 * beneath it - so the trigger's `aria-haspopup` and its open-state
 * `aria-expanded` come from the library, never from a hand-set attribute
 * (AGENTS §16). The destructive item follows a separator and sits last; focus
 * returns to the trigger when the menu closes.
 *
 * A row with no items renders nothing rather than an empty kebab (P-1's
 * anti-pattern), so a caller can pass the list a row produced.
 *
 * The notifications templates landing (`TemplatesListPage`) is the first call
 * site. The next two - `MembersPage`'s inline row menu and the roster's
 * (`ShepherdingRosterPage`) - wait for the UI round that touches either surface,
 * as the backlog row "`RowActionsMenu` rewiring for the members and roster rows"
 * records; this component rewires nothing itself (round `notifications-ui-shell`,
 * the component-first plan).
 */
export function RowActionsMenu({
  label,
  items,
}: {
  /** The trigger's accessible name, which names the row it acts on. */
  label: string;
  items: readonly RowAction[];
}) {
  if (items.length === 0) return null;

  // The separator opens the destructive group, and is drawn only when a
  // non-destructive item precedes it: a leading divider above an only item is
  // not a group boundary (the same rule `PageActions` applies, FR-9a).
  const dividerAt = items.findIndex((item) => item.destructive);

  const nodes: ReactNode[] = [];
  items.forEach((item, index) => {
    if (index === dividerAt && index > 0) {
      nodes.push(<MenuDivider key={`${item.id}-divider`} />);
    }
    nodes.push(
      <MenuItem key={item.id} icon={item.icon} disabled={item.disabled} onClick={item.onSelect}>
        {item.label}
      </MenuItem>,
    );
  });

  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        <Button
          size="small"
          appearance="subtle"
          icon={<MoreHorizontalRegular />}
          aria-label={label}
        />
      </MenuTrigger>
      <MenuPopover>
        <MenuList>{nodes}</MenuList>
      </MenuPopover>
    </Menu>
  );
}
