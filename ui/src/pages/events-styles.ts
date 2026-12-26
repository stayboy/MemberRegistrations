import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/**
 * Shared styling for the events and series screens. Styles are not components:
 * the list and detail screens use the same panel, table and metadata shapes, so
 * one module keeps Fluent tokens consistent without duplicating Griffel rules.
 */
export const useEventStyles = makeStyles({
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
    width: '100%',
  },
  toolbar: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
    flexWrap: 'wrap',
  },
  // The audience is a server-rendered sentence, so the tag can outgrow its column. It truncates at
  // a fixed width with the full sentence kept in the DOM (and as the hover title).
  audienceTag: {
    maxWidth: '220px',
    overflow: 'hidden',
  },
  audienceTagText: {
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  panel: {
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
    overflow: 'hidden',
    // The panels are grid children of the body's pair: a grid item's automatic
    // minimum size is its min-content, so a panel would refuse to shrink below a
    // table's floor and push the track (and the page) wider. The wrapper's own
    // scroll already caps that; this keeps the item inside the track regardless.
    minWidth: 0,
  },
  // The detail's body (mock v8): the books in the main column and the indirect
  // facts - the window summary - in a 320 px rail, with the drawing's 24 px
  // gutter. Below 1100 px the rail drops under the column, because a 320 px rail
  // beside a narrow column leaves neither enough width for its table.
  detailBody: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) 320px',
    gap: tokens.spacingHorizontalXXL,
    alignItems: 'start',
    '@media (max-width: 1100px)': {
      gridTemplateColumns: 'minmax(0, 1fr)',
    },
  },
  detailColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
    minWidth: 0,
  },
  detailRail: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
    minWidth: 0,
  },
  // Recurrence and Active offerings are both thin, so they share one row of equal
  // columns rather than two half-empty full-width panels. The pair stacks at the
  // same 1100 px the rail does.
  detailPair: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalL,
    alignItems: 'stretch',
    '@media (max-width: 1100px)': {
      gridTemplateColumns: 'minmax(0, 1fr)',
    },
  },
  // One survivor - a period event has no recurrence, an archived event no
  // offerings - keeps the row's shape and takes the column whole.
  detailSingle: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    gap: tokens.spacingHorizontalL,
    alignItems: 'stretch',
  },
  // The one wrapper around every floor-bearing child - the occurrence table
  // (1180 px), the recurrence grid (480 px) and the offerings list (720 px): the
  // floor scrolls inside the panel instead of widening the page. `position:
  // relative` is containment, not decoration: an offering row's values carry
  // absolutely positioned visually-hidden labels, and with no positioned ancestor
  // their containing block is the document, so they escaped this clip and set the
  // page's scrollWidth to 673 px at a 360 px viewport.
  tableWrap: {
    position: 'relative',
    maxWidth: '100%',
    overflowX: 'auto',
  },
  table: {
    minWidth: '1040px',
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    flexWrap: 'wrap',
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
    ...shorthands.borderBottom('1px', 'solid', tokens.colorNeutralStroke2),
  },
  panelTitle: {
    margin: 0,
    fontSize: tokens.fontSizeBase400,
    lineHeight: tokens.lineHeightBase400,
    fontWeight: tokens.fontWeightSemibold,
  },
  // The session table has eight columns at 1440 px; the status pill was painting over the source
  // label beside it. The cell refuses to shrink and the table scrolls instead of colliding.
  statusCell: {
    whiteSpace: 'nowrap',
  },
  statusStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    // A Badge stretches to its flex container unless it is told otherwise, which drew a 150px pill
    // around a four-letter word.
    alignItems: 'flex-start',
  },
  sessionTable: {
    minWidth: '1180px',
  },
  state: {
    display: 'flex',
    justifyContent: 'center',
    padding: tokens.spacingVerticalXXL,
    ...shorthands.border('1px', 'dashed', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingVerticalXXL,
    textAlign: 'center',
  },
  emptyTitle: {
    fontWeight: tokens.fontWeightSemibold,
  },
  muted: {
    color: tokens.colorNeutralForeground3,
  },
  link: {
    color: tokens.colorNeutralForeground1,
    fontWeight: tokens.fontWeightSemibold,
    textDecoration: 'none',
    ':hover': { textDecoration: 'underline', color: tokens.colorBrandForeground1 },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  identity: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    minWidth: '180px',
  },
  venue: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: tokens.spacingVerticalXXS,
  },
  counts: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
  },
  when: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
  },
  listFooter: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    flexWrap: 'wrap',
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
    ...shorthands.borderTop('1px', 'solid', tokens.colorNeutralStroke2),
  },
  meta: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingVerticalL,
  },
  metaRows: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: tokens.spacingVerticalM,
    margin: 0,
  },
  metaRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    minWidth: 0,
  },
  metaLabel: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  metaValue: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    flexWrap: 'wrap',
    minWidth: 0,
  },
  description: {
    margin: 0,
    whiteSpace: 'pre-wrap',
    color: tokens.colorNeutralForeground2,
  },
  // The period's block at the foot of the identity card: its label, the name with
  // its info glyph, and the catalogue's definition beneath (owner, 2026-11-26).
  periodBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    minWidth: 0,
  },
  periodNameRow: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    minWidth: 0,
  },
  periodName: {
    color: tokens.colorNeutralForeground1,
    fontSize: tokens.fontSizeBase300,
  },
  periodDefinition: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  dialogSurface: {
    maxWidth: '760px',
  },
  dialogContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
  },
  // The recurrence panel's own failure banner, between the panel header and the
  // tables: it belongs to the surface the write acted on (FR-42g).
  panelBanner: {
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
  },
  // The one recurrence grid carries the recurrence only; it is narrower than the
  // occurrence table and scrolls inside its panel when it has to. It now sits in
  // the pair's half column (mock v8), where the drawing's four columns have no
  // floor at all; this build's grid carries a fifth, the per-row Remove, so the
  // floor drops to what the four content columns plus that control actually need.
  recurrenceTable: {
    minWidth: '480px',
  },
  // An exception's reason is a second line under its rule, as the landing's
  // when-sub sits under when-main.
  ruleStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    minWidth: 0,
  },
  // "The schedule's generated dates stand as they are." - a sub-line under the
  // grid, not the panel's centred empty block (FR-6).
  recurrenceFootnote: {
    display: 'block',
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
  },
  panelVerbs: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    flexWrap: 'wrap',
    marginLeft: 'auto',
  },
  // The Active offerings list (FR-39): a semantic list in a grid, never a table.
  offeringGrid: {
    display: 'grid',
    gridTemplateColumns: 'minmax(180px, 1.4fr) 140px 90px 130px 70px auto',
    gap: tokens.spacingHorizontalM,
    alignItems: 'center',
    minWidth: '720px',
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
  },
  offeringHeader: {
    ...shorthands.borderBottom('1px', 'solid', tokens.colorNeutralStroke2),
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  offeringList: {
    display: 'flex',
    flexDirection: 'column',
    margin: 0,
    padding: 0,
    listStyleType: 'none',
    minWidth: '720px',
  },
  offeringRow: {
    ...shorthands.borderBottom('1px', 'solid', tokens.colorNeutralStroke2),
    ':last-child': { borderBottomWidth: 0 },
  },
  // The column head is aria-hidden (the grid is a list, not a table), so each
  // row's values carry their own label for a screen reader: "Kind: Tithe".
  visuallyHidden: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    margin: '-1px',
    padding: 0,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
    border: 0,
  },
  offeringName: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    flexWrap: 'wrap',
    minWidth: 0,
  },
  offeringLastCell: {
    justifySelf: 'end',
  },
  // A row's controls: View rows and, where the parent allows it, Cancel. The
  // draft reason sits beside the disabled button and wraps under it on a narrow
  // table rather than stretching the cell (AC-62).
  rowActions: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    flexWrap: 'wrap',
    maxWidth: '220px',
  },
  metrics: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    gap: tokens.spacingHorizontalL,
  },
  metric: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    minWidth: 0,
  },
  metricLabel: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  metricValue: {
    fontSize: tokens.fontSizeBase600,
    fontWeight: tokens.fontWeightSemibold,
    lineHeight: tokens.lineHeightBase600,
  },
  // The window summary in the detail's rail (mock v8): four facts as a vertical
  // list - label above value, the caption under it, a hairline between - and no
  // tile chrome. The `dl` carries the pairs; each row is one `div` grouping, which
  // the HTML content model allows inside a description list.
  railFacts: {
    display: 'flex',
    flexDirection: 'column',
    margin: 0,
    padding: 0,
  },
  railFact: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
    ...shorthands.borderBottom('1px', 'solid', tokens.colorNeutralStroke2),
    ':last-child': { borderBottomWidth: 0 },
  },
  railFactLabel: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  // `dd` carries a 40 px inline start margin by default; the row owns its inset.
  railFactValue: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    margin: 0,
  },
  railFactFigure: {
    color: tokens.colorNeutralForeground1,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    fontWeight: tokens.fontWeightSemibold,
  },
  railFactNote: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  // --- occurrence-media portal (round 2) ------------------------------------
  // The occurrence grid's window bar: presets, editable From/To, UTC hint.
  gridFilter: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalSNudge,
    flexWrap: 'wrap',
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    ...shorthands.borderBottom('1px', 'solid', tokens.colorNeutralStroke2),
  },
  filterSeg: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
  },
  filterField: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
  },
  filterLabel: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  filterHint: {
    marginInlineStart: 'auto',
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
  },
  // Status pills in grids: one width (the widest label), centred semibold,
  // 1px status-colour border and a soft tint. Header badges stay fit-to-text.
  statusPill: {
    width: '8.5rem',
    maxWidth: '100%',
    justifyContent: 'center',
    textAlign: 'center',
    fontWeight: tokens.fontWeightSemibold,
    border: '1px solid currentColor',
    whiteSpace: 'nowrap',
  },
  // The rail's dashboard: four KPI tiles, two a row, no visible heading.
  kpiGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalSNudge,
  },
  kpiCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1px',
    padding: '9px 11px',
    minWidth: 0,
    height: '98px',
    overflow: 'hidden',
  },
  kpiLabel: {
    color: tokens.colorNeutralForeground3,
    fontSize: '11.5px',
    lineHeight: '15px',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  kpiValue: {
    marginTop: 'auto',
    fontSize: '16px',
    lineHeight: '21px',
    fontWeight: tokens.fontWeightSemibold,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  kpiCaption: {
    color: tokens.colorNeutralForeground3,
    fontSize: '10.5px',
    lineHeight: '14px',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    overflow: 'hidden',
  },
  // The date cell as the row's navigation to the attendance rows.
  dateLink: {
    color: tokens.colorBrandForeground1,
    textDecoration: 'none',
    fontWeight: tokens.fontWeightSemibold,
    ':hover': { textDecoration: 'underline' },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  rowMenuCell: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    justifyContent: 'flex-end',
  },
  rowNote: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
    lineHeight: tokens.lineHeightBase100,
  },
  tableNote: {
    display: 'block',
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    ...shorthands.borderTop('1px', 'solid', tokens.colorNeutralStroke2),
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  paneScope: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    flexWrap: 'wrap',
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    ...shorthands.borderBottom('1px', 'solid', tokens.colorNeutralStroke2),
  },
  paneScopeGrow: {
    marginInlineStart: 'auto',
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  occurrencePicker: {
    minWidth: '240px',
  },
  emptyPane: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    padding: tokens.spacingVerticalXXL,
    textAlign: 'center',
  },
  dialogBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  dialogPair: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalM,
  },
  dialogNotice: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
  },
  dialogHint: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  dialogCount: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  dropzone: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    padding: tokens.spacingVerticalM,
    ...shorthands.border('1px', 'dashed', tokens.colorNeutralStroke1),
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  dropzoneInput: {
    display: 'none',
  },
  mono: {
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
  },
  triggerBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  triggerReach: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
  },
  triggerChannels: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  itemStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    minWidth: 0,
  },
  itemTitle: {
    fontWeight: tokens.fontWeightSemibold,
  },
  itemMeta: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  // The media table lives in the ~800 px main column beside the summary rail:
  // eight columns including Verified access and the row kebab. It shares the
  // column widths of mock 47/54 through its colgroup instead of the 1180 px
  // occurrence-session floor, so every column is visible at 1440 without a
  // horizontal scroll; narrower viewports still scroll inside the wrap.
  mediaTable: {
    width: '100%',
    minWidth: '720px',
    tableLayout: 'fixed',
  },
  accessPanelBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    padding: tokens.spacingVerticalL,
  },
  accessCodeLine: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    flexWrap: 'wrap',
  },
  accessCodeValue: {
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase600,
    fontWeight: tokens.fontWeightSemibold,
    letterSpacing: '0.25em',
  },
});
