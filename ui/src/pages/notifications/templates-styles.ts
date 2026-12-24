import { makeStyles, shorthands, tokens } from '@fluentui/react-components';

/**
 * The templates landing's own table floor, the editor's shared chrome and the
 * editor's own styles. All are page-local (`AGENTS.md` §15).
 *
 * The landing's bar, panel and list styles were **extracted** in the round
 * `notifications-mutes-blocks` (Q13): the P-2 filter bar's second call site is
 * the Mutes & blocks landing, not Deliveries (U2), because Deliveries is
 * unbuilt and Mutes is the real second call site. The shared styles live in
 * `ui/src/components/notification-list-styles.ts`, and this file keeps what is
 * genuinely page-local: the templates table's 1040px floor, the three chrome
 * rules the editor's own pages read, and the editor's styles.
 */
export const useTemplateStyles = makeStyles({
  // The templates table's own floor: it fits the content column at 1440 px, so
  // a wider one would clip the row menu off the right edge. The shared list
  // styles carry no floor, because that floor belongs to this table.
  table: {
    minWidth: '1040px',
  },
  // The editor's chrome: the muted annotation, the loading state and the
  // scroll wrapper the editor's own pages read.
  muted: {
    color: tokens.colorNeutralForeground3,
  },
  state: {
    display: 'flex',
    justifyContent: 'center',
    padding: tokens.spacingVerticalXXL,
  },
  tableWrap: {
    overflowX: 'auto',
  },
  // The editor: details and Applies to, with the U1b regions as honest notes.
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
    maxWidth: '960px',
  },
  // The record editor is two columns: the form and the rail drawn on 39/39f.
  // The rail is 300 px because that is what the signed drawing measures, and it
  // stacks under the form below the app's narrow gate (`AppShell` 860 px).
  record: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
    maxWidth: '1280px',
  },
  editor: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) 300px',
    alignItems: 'start',
    columnGap: tokens.spacingHorizontalL,
    '@media (max-width: 860px)': {
      gridTemplateColumns: 'minmax(0, 1fr)',
      rowGap: tokens.spacingVerticalL,
    },
  },
  mainColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
    minWidth: 0,
  },
  // The rail's two panels (Q6 of the page grill): Matching events stays a
  // visible read-only preview, and In force a count-headed line that keeps its
  // rows and its prose folded until the officer opens it.
  rail: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
    minWidth: 0,
  },
  railHeader: {
    display: 'flex',
    alignItems: 'baseline',
    gap: tokens.spacingHorizontalXS,
    minWidth: 0,
    flexWrap: 'wrap',
  },
  railTitle: {
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  railHeaderNote: {
    color: tokens.colorNeutralForeground3,
  },
  railBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    paddingBlock: tokens.spacingVerticalS,
  },
  railRows: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    listStyleType: 'none',
    margin: 0,
    padding: 0,
  },
  railRow: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
    minWidth: 0,
    paddingBlock: '2px',
  },
  railRowMeta: {
    color: tokens.colorNeutralForeground3,
    whiteSpace: 'nowrap',
  },
  railNote: {
    color: tokens.colorNeutralForeground2,
    lineHeight: tokens.lineHeightBase200,
  },
  railError: {
    color: tokens.colorNeutralForeground3,
  },
  railGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  railGroupCap: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
  },
  // The page-level strip's count: the tab's cased label, a space, then the
  // count in the muted tone (P-4 - the count follows the label, never cased
  // with it).
  tabCount: {
    color: tokens.colorNeutralForeground3,
    fontWeight: tokens.fontWeightRegular,
  },
  // The card under the strip: 28's panel grammar - one hairline, an 8px radius,
  // no shadow, a 13px inset. The strip frames the pane; the card frames the
  // pane's body rather than the tabbed contents as a whole.
  paneCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    padding: '13px',
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusXLarge,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  paneFootnote: {
    color: tokens.colorNeutralForeground2,
    lineHeight: tokens.lineHeightBase200,
  },
  // The plan line under the page title (drawings 39/39f): the head's badge, the
  // serving-or-superseded clause and the frozen counts, on one wrapping row.
  planLine: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
    minWidth: 0,
  },
  planLineNote: {
    color: tokens.colorNeutralForeground2,
  },
  // The Revisions grid: four columns in the drawing's proportion - Revision 9%,
  // State 18%, Date 17%, Reason 56% - so the clamped reason and the clipped
  // description know the width they must fit.
  revisionTable: {
    tableLayout: 'fixed',
    width: '100%',
    minWidth: '560px',
    '& th:nth-child(1)': { width: '9%' },
    '& th:nth-child(2)': { width: '18%' },
    '& th:nth-child(3)': { width: '17%' },
  },
  revisionHeadRow: {
    backgroundColor: tokens.colorNeutralBackground2,
    fontWeight: tokens.fontWeightSemibold,
  },
  revisionNumber: {
    fontFamily: tokens.fontFamilyMonospace,
    whiteSpace: 'nowrap',
  },
  revisionState: {
    display: 'inline-flex',
    alignItems: 'baseline',
    gap: tokens.spacingHorizontalXS,
  },
  revisionDate: {
    color: tokens.colorNeutralForeground2,
    whiteSpace: 'nowrap',
  },
  revisionReasonCell: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0,
  },
  // The reason is one clamped line: the true prefix, ellipsised, never wrapped
  // and never an expanded row (grill Q4).
  revisionReasonClamp: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    minWidth: 0,
  },
  // The compiled description is clipped the same way, and its trigger is the
  // hover card's door: the dotted underline says the line opens.
  revisionDescriptionTrigger: {
    display: 'block',
    minWidth: 0,
    color: tokens.colorNeutralForeground3,
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
      ...shorthands.borderRadius(tokens.borderRadiusSmall),
    },
  },
  revisionDescription: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    minWidth: 0,
    textDecorationLine: 'underline',
    textDecorationStyle: 'dotted',
    textUnderlineOffset: '2px',
  },
  revisionCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    maxWidth: '452px',
    padding: tokens.spacingVerticalM,
  },
  revisionCardHead: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
  },
  revisionCardBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  revisionCardTitle: {
    fontWeight: tokens.fontWeightSemibold,
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingHorizontalL,
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  sectionHead: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
  },
  sectionTitle: {
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  fields: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    maxWidth: '560px',
  },
  scopeList: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    listStyleType: 'none',
    margin: 0,
    padding: 0,
  },
  scopeRow: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    paddingBlock: tokens.spacingVerticalXS,
    minHeight: '32px',
  },
  scopeTarget: {
    flexGrow: 1,
  },
  sideMark: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    minWidth: '48px',
  },
  note: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingVerticalM,
    ...shorthands.border('1px', 'dashed', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusMedium,
    color: tokens.colorNeutralForeground2,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  noteTitle: {
    fontWeight: tokens.fontWeightSemibold,
  },
  slotTable: {
    minWidth: '640px',
  },
  kindCell: {
    display: 'flex',
    alignItems: 'baseline',
    gap: tokens.spacingHorizontalXS,
  },
  rowMarker: {
    color: tokens.colorNeutralForeground4,
    fontSize: tokens.fontSizeBase200,
    minWidth: '14px',
  },
  scheduleCell: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  contentCell: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0,
  },
  channelLine: {
    display: 'flex',
    alignItems: 'baseline',
    gap: tokens.spacingHorizontalXS,
    minWidth: 0,
  },
  channelLabel: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    minWidth: '56px',
  },
  channelText: {
    fontSize: tokens.fontSizeBase200,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  inherits: {
    fontSize: tokens.fontSizeBase200,
    fontStyle: 'italic',
    color: tokens.colorNeutralForeground3,
  },
  composerRow: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: tokens.spacingHorizontalM,
  },
  words: {
    color: tokens.colorNeutralForeground2,
  },
  matches: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    listStyleType: 'none',
    margin: 0,
    padding: 0,
  },
  matchRow: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    minHeight: '28px',
  },
  previewBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingVerticalS,
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusMedium,
  },
  previewBody: {
    whiteSpace: 'pre-wrap',
    fontFamily: tokens.fontFamilyMonospace,
    fontSize: tokens.fontSizeBase200,
  },
  // The preview dialog (FR-78): the render takes the main column and the
  // filtering and counts sit on the rail beneath it, as signed 29 v22 draws
  // them. The surface is wide enough for the email's own measure.
  previewSurface: {
    maxWidth: '900px',
    width: '900px',
    maxHeight: '86vh',
  },
  previewIntro: {
    color: tokens.colorNeutralForeground2,
    lineHeight: tokens.lineHeightBase200,
  },
  // The signed 29 v22 layout: the block keeps the whole main column and the
  // rail holds the sample picker, the slot chooser, the channel toggles and the
  // counts. The rail is 230 px because that is what the drawing measures.
  previewLayout: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: tokens.spacingHorizontalL,
  },
  previewMainColumn: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    flexGrow: 1,
    minWidth: 0,
  },
  previewRail: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    width: '230px',
    flexShrink: 0,
    paddingInlineStart: tokens.spacingHorizontalL,
    borderInlineStartWidth: '1px',
    borderInlineStartStyle: 'solid',
    borderInlineStartColor: tokens.colorNeutralStroke2,
  },
  previewRailSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    minWidth: 0,
  },
  // The rail's own section heads: a small muted label above each control.
  previewRailLabel: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
  },
  // The counts as the rail stacks them, one reading per line, inside the one
  // bordered box the drawing draws around them.
  previewRailCounts: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusMedium,
  },
  dialogBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    maxHeight: '60vh',
    overflowY: 'auto',
  },
  dialogFields: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    minWidth: '360px',
  },
  // The Applies-to dialog: the v15 two-pane design (FR-89, AC-95). The type
  // list sits on the left in shaded chrome, the chosen type's values on the
  // right, and the drawn copy frames both.
  scopeDialogSurface: {
    maxWidth: '660px',
    width: '100%',
  },
  scopeDialogContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  scopeIntro: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  scopePanes: {
    display: 'flex',
    alignItems: 'stretch',
    height: '250px',
    overflow: 'hidden',
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusLarge,
  },
  scopeTypePane: {
    display: 'flex',
    flexDirection: 'column',
    width: '172px',
    flexShrink: 0,
    backgroundColor: tokens.colorNeutralBackground2,
    borderInlineEndWidth: '1px',
    borderInlineEndStyle: 'solid',
    borderInlineEndColor: tokens.colorNeutralStroke2,
  },
  scopeValuePane: {
    display: 'flex',
    flexDirection: 'column',
    flexGrow: 1,
    minWidth: 0,
  },
  scopePaneList: {
    flexGrow: 1,
    minHeight: 0,
    padding: tokens.spacingVerticalXS,
  },
  scopeValueHeading: {
    paddingBlock: tokens.spacingVerticalSNudge,
    paddingInline: tokens.spacingHorizontalS,
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase300,
  },
  scopeEmpty: {
    padding: tokens.spacingVerticalS,
    color: tokens.colorNeutralForeground3,
  },
  scopeTypeRow: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    flexGrow: 1,
    minWidth: 0,
    whiteSpace: 'normal',
  },
  scopeValueLabel: {
    flexGrow: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  scopeValueCheck: {
    order: 1,
  },
  // The drawing tints the chosen value row in the brand's pale fill; Fluent's
  // own selected fill is neutral, so the value list only borrows the tint.
  scopeValueOption: {
    '&[aria-selected="true"]': {
      backgroundColor: tokens.colorBrandBackground2,
    },
    '&[aria-selected="true"]:hover': {
      backgroundColor: tokens.colorBrandBackground2Hover,
    },
  },
  scopeOptionNote: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  scopeOptionMeta: {
    order: 2,
    flexShrink: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  scopeTagNote: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
  },
  // The slot wizard: a rail beside the pane it opens.
  wizardSurface: {
    maxWidth: '960px',
    width: '960px',
    maxHeight: '80vh',
  },
  wizardContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    minHeight: '420px',
  },
  wizardLayout: {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: tokens.spacingHorizontalL,
    flexGrow: 1,
    minHeight: 0,
  },
  wizardHeader: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    gap: tokens.spacingHorizontalS,
  },
  wizardRail: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    minWidth: '190px',
    paddingInlineEnd: tokens.spacingHorizontalM,
    borderInlineEndWidth: '1px',
    borderInlineEndStyle: 'solid',
    borderInlineEndColor: tokens.colorNeutralStroke2,
  },
  railStep: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: tokens.spacingHorizontalS,
    justifyContent: 'flex-start',
    textAlign: 'left',
    width: '100%',
    padding: tokens.spacingVerticalS,
  },
  railNumber: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '20px',
    height: '20px',
    borderRadius: '10px',
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
  },
  railLabel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    fontWeight: tokens.fontWeightSemibold,
  },
  railHint: {
    fontWeight: tokens.fontWeightRegular,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground3,
    whiteSpace: 'normal',
  },
  // The Preview step's dirty mark: the step carries edits the stored revision
  // does not (FR-78, AC-111).
  railDirty: {
    marginInlineStart: 'auto',
    alignSelf: 'center',
  },
  wizardPane: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    flexGrow: 1,
    minWidth: 0,
    overflowY: 'auto',
  },
  wizardFooter: {
    justifyContent: 'flex-end',
  },
  // A pane's fields.
  paneFields: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    minWidth: 0,
  },
  paneLabel: {
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase300,
  },
  paneActions: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  // The email editor's surface: a toolbar over a bordered writing area.
  editorBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  editorToolbar: {
    flexWrap: 'wrap',
    rowGap: tokens.spacingVerticalXXS,
  },
  editorSurface: {
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  editorContent: {
    padding: tokens.spacingVerticalM,
    minHeight: '160px',
    maxHeight: '320px',
    overflowY: 'auto',
    '& p': {
      margin: '0 0 8px',
    },
    '& h2': {
      fontSize: tokens.fontSizeBase500,
      fontWeight: tokens.fontWeightSemibold,
    },
    '& h3': {
      fontSize: tokens.fontSizeBase400,
      fontWeight: tokens.fontWeightSemibold,
    },
    '& ul, & ol': {
      paddingInlineStart: tokens.spacingHorizontalL,
    },
    '& a': {
      color: tokens.colorBrandForeground1,
    },
  },
  // The chip drawn over a typed `{{name}}`: presentational only, the stored
  // document keeps the literal text.
  variableChip: {
    backgroundColor: tokens.colorBrandBackground2,
    color: tokens.colorBrandForeground2,
    borderRadius: tokens.borderRadiusSmall,
    paddingInline: '2px',
    fontFamily: tokens.fontFamilyMonospace,
  },
  linkPopover: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    padding: tokens.spacingVerticalL,
    minWidth: '280px',
  },
  // The WhatsApp pane's ordered parameters.
  parameterList: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    listStyleType: 'none',
    margin: 0,
    padding: 0,
  },
  parameterRow: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  parameterSlot: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    minWidth: '18px',
  },
  // The Variables reference.
  variableBlock: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  variableGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  variableGroupTitle: {
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase300,
  },
  variableName: {
    fontFamily: tokens.fontFamilyMonospace,
    whiteSpace: 'nowrap',
  },
  // The schedule row's verbs and its channel lines.
  rowActions: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingVerticalXS,
  },
  channelButton: {
    minWidth: 0,
    fontWeight: tokens.fontWeightRegular,
    color: tokens.colorBrandForeground1,
    justifyContent: 'flex-start',
    textAlign: 'left',
  },
  channelButtonInherits: {
    minWidth: 0,
    fontWeight: tokens.fontWeightRegular,
    fontStyle: 'italic',
    color: tokens.colorBrandForeground1,
    justifyContent: 'flex-start',
    textAlign: 'left',
  },
  // Single-kind trigger preview (mock 83).
  triggerPreviewSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    padding: tokens.spacingVerticalS,
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusMedium,
  },
  kindPicker: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    flexWrap: 'wrap',
  },
  kindNote: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  triggerHead: {
    display: 'flex',
    alignItems: 'baseline',
    gap: tokens.spacingHorizontalS,
    flexWrap: 'wrap',
  },
  triggerGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalM,
  },
  triggerCell: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXXS,
    padding: tokens.spacingVerticalS,
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusMedium,
    minWidth: 0,
  },
  triggerCellLabel: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
  },
  triggerCellText: {
    fontSize: tokens.fontSizeBase200,
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
  },
});
