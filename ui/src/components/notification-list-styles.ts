import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/**
 * The shared notification list styles (round `notifications-mutes-blocks`,
 * Q13). The P-2 bar's second call site is the Mutes & blocks landing, so the
 * bar and the list styles are extracted here and the templates landing is
 * switched onto them.
 *
 * The seam is **presentation only**: the bar carries the search box and the
 * chips, and each caller owns its own query - Templates sends `q` server-side
 * and filters its chips client-side, Mutes sends one unfiltered read and
 * filters both client-side (N-12, OS-17).
 *
 * The styles carry **no table floor**: the templates table's 1040px minimum
 * stays page-local, because that floor belongs to that table's columns and not
 * to the shared rhythm.
 */
export const useNotificationListStyles = makeStyles({
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
  },
  // P-2: one bar between the page head and the panel it filters.
  bar: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
  },
  search: {
    flexGrow: 1,
    minWidth: '260px',
    maxWidth: '420px',
  },
  chips: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
  },
  chipCount: {
    marginInlineStart: tokens.spacingHorizontalXS,
    color: tokens.colorNeutralForeground3,
  },
  /**
   * The count on a **selected** chip: it inherits the chip's own foreground, so
   * it contrasts on the brand background (the muted grey does not - it is 1.27:1
   * on the brand fill). A caller whose chip counts are long enough for the
   * contrast rule to read them as text passes this class; the templates
   * landing's single-digit counts are not read as text, and its capture is
   * pinned, so it keeps the muted default.
   */
  chipCountSelected: {
    marginInlineStart: tokens.spacingHorizontalXS,
    color: 'inherit',
  },
  filterControl: {
    minWidth: '190px',
    maxWidth: '240px',
  },
  rangeSlot: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    minWidth: 0,
    maxWidth: '100%',
  },
  panel: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingHorizontalL,
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  panelHead: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
  },
  panelTitle: {
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  muted: {
    color: tokens.colorNeutralForeground3,
  },
  tableWrap: {
    overflowX: 'auto',
  },
  identity: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: '190px',
    maxWidth: '320px',
  },
  name: {
    color: tokens.colorBrandForeground1,
    fontWeight: tokens.fontWeightSemibold,
    textDecoration: 'none',
    ':hover': { textDecoration: 'underline' },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  // FR-77: the description sits beneath the name in one cell and clips to two
  // lines; the editor's field is where the whole text is read.
  description: {
    display: '-webkit-box',
    overflow: 'hidden',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
  },
  footnote: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.spacingVerticalS,
    minHeight: '220px',
    padding: tokens.spacingHorizontalXXL,
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
  },
  state: {
    display: 'flex',
    justifyContent: 'center',
    padding: tokens.spacingVerticalXXL,
  },
});
