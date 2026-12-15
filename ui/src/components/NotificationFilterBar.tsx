import { Dropdown, Option, SearchBox, ToggleButton } from '@fluentui/react-components';
import { SearchRegular } from '@fluentui/react-icons';
import type { ReactNode } from 'react';
import { useNotificationListStyles } from './notification-list-styles';

/**
 * The P-2 filter bar, shared by the Notifications grids (round
 * `notifications-mutes-blocks`, Q13; extended for Deliveries, round
 * `notifications-deliveries-drawer`).
 *
 * It is **presentation only**: the bar draws the search box, the chips and the
 * optional status select and date-range slot and reports what the officer
 * chose. Each caller owns its own query - the templates landing sends `q`
 * server-side, debounced, and filters its chips client-side; the Mutes &
 * blocks landing sends one unfiltered read and filters its search and its
 * chips client-side (N-12, OS-17); Deliveries sends the whole bar server-side.
 *
 * Call sites: `TemplatesListPage` (the first) and `MutesBlocksPage` (the
 * second, which is where the extraction trigger fired). Deliveries (`27`) is
 * the third and the only one that passes the two new slots; their omission
 * leaves the first two call sites' markup unchanged.
 */
export interface NotificationFilterOption {
  readonly id: string;
  readonly label: string;
  /** The count the chip carries; a member count over the unfiltered rows. */
  readonly count: number;
}

/** The status select's closed set: an id and the label its option reads. */
export interface NotificationStatusFilter {
  readonly value: string;
  readonly options: readonly { readonly id: string; readonly label: string }[];
  readonly onChange: (id: string) => void;
  /** The select's accessible name; the control displays its own value. */
  readonly ariaLabel: string;
  /** The value's display text when it is not one of the options. */
  readonly valueLabel?: string;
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
  /**
   * Draws the chips without their counts. A surface whose read failed claims
   * no counts (AC-106), so the bar shows the filters alone.
   */
  readonly hideCounts?: boolean;
  /** P-2's optional status select, after the chips (Deliveries only). */
  readonly statusFilter?: NotificationStatusFilter;
  /** P-2's optional date-range inputs, after the status select (Deliveries only). */
  readonly dateRange?: ReactNode;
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
  hideCounts = false,
  statusFilter,
  dateRange,
}: NotificationFilterBarProps) {
  const styles = useNotificationListStyles();
  const selectedStatus = statusFilter?.options.find((option) => option.id === statusFilter.value);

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
            {hideCounts ? null : (
              <span
                className={
                  activeFilter === filter.id
                    ? (selectedCountClassName ?? styles.chipCount)
                    : styles.chipCount
                }
              >
                {filter.count}
              </span>
            )}
          </ToggleButton>
        ))}
      </div>
      {statusFilter ? (
        <Dropdown
          className={styles.filterControl}
          aria-label={statusFilter.ariaLabel}
          value={selectedStatus?.label ?? statusFilter.valueLabel ?? statusFilter.value}
          selectedOptions={[statusFilter.value]}
          onOptionSelect={(_, data) => {
            if (data.optionValue) statusFilter.onChange(data.optionValue);
          }}
        >
          {statusFilter.options.map((option) => (
            <Option key={option.id} value={option.id}>
              {option.label}
            </Option>
          ))}
        </Dropdown>
      ) : null}
      {dateRange ? <div className={styles.rangeSlot}>{dateRange}</div> : null}
    </div>
  );
}
