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
  scheduleControls: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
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
});
