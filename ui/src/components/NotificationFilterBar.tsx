import { SearchBox, ToggleButton } from '@fluentui/react-components';
import { SearchRegular } from '@fluentui/react-icons';
import { useNotificationListStyles } from './notification-list-styles';

/**
 * The P-2 filter bar, shared by the Notifications grids (round
 * `notifications-mutes-blocks`, Q13).
 *
 * It is **presentation only**: the bar draws the search box and the chips and
 * reports what the officer chose. Each caller owns its own query - the
 * templates landing sends `q` server-side, debounced, and filters its chips
 * client-side; the Mutes & blocks landing sends one unfiltered read and
 * filters its search and its chips client-side (N-12, OS-17).
 *
 * Call sites: `TemplatesListPage` (the first) and `MutesBlocksPage` (the
 * second, which is where the extraction trigger fired).
 */
export interface NotificationFilterOption {
  readonly id: string;
  readonly label: string;
  /** The count the chip carries; a member count over the unfiltered rows. */
  readonly count: number;
}

export interface NotificationFilterBarProps {
  readonly searchValue: string;
  readonly onSearchChange: (value: string) => void;
  readonly searchPlaceholder: string;
  readonly searchAriaLabel: string;
  readonly filters: readonly NotificationFilterOption[];
  readonly activeFilter: string;
  readonly onFilterChange: (id: string) => void;
  /** The chips group's accessible name, e.g. `Filter by state`. */
  readonly filterGroupLabel: string;
  /**
   * The **selected** chip's count class. The muted count is the shared default;
   * a landing whose counts are long enough for the contrast rule to read them
   * as text passes a class that inherits the chip's own foreground, because the
   * muted grey does not contrast on the brand fill.
   */
  readonly selectedCountClassName?: string;
}

export function NotificationFilterBar({
  searchValue,
  onSearchChange,
  searchPlaceholder,
  searchAriaLabel,
  filters,
  activeFilter,
  onFilterChange,
  filterGroupLabel,
  selectedCountClassName,
}: NotificationFilterBarProps) {
  const styles = useNotificationListStyles();

  return (
    <div className={styles.bar}>
      <SearchBox
        className={styles.search}
        value={searchValue}
        placeholder={searchPlaceholder}
        aria-label={searchAriaLabel}
        contentBefore={<SearchRegular />}
        onChange={(_, data) => onSearchChange(data.value)}
      />
      <div className={styles.chips} role="group" aria-label={filterGroupLabel}>
        {filters.map((filter) => (
          <ToggleButton
            key={filter.id}
            size="small"
            checked={activeFilter === filter.id}
            appearance={activeFilter === filter.id ? 'primary' : 'outline'}
            onClick={() => onFilterChange(filter.id)}
          >
            {filter.label}
            <span
              className={
                activeFilter === filter.id
                  ? (selectedCountClassName ?? styles.chipCount)
                  : styles.chipCount
              }
            >
              {filter.count}
            </span>
          </ToggleButton>
        ))}
      </div>
    </div>
  );
}
