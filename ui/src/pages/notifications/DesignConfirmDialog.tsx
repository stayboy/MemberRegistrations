import { Text, makeStyles, tokens } from '@fluentui/react-components';
import { DialogShell } from '../../components/DialogShell';

const useStyles = makeStyles({
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  reach: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    padding: tokens.spacingVerticalS,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground3,
    fontSize: tokens.fontSizeBase200,
  },
  hint: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
});

/**
 * The design-removal confirmation (AC-92): only a write that **takes a poster
 * away from future sends** confirms - unticking under a default, a slot's own
 * removal, and a default's removal - and the reach read states the ceiling as
 * up to N future sends.
 */
export function DesignConfirmDialog({
  open,
  title,
  effect,
  reach,
  inheriting,
  confirmLabel,
  pending,
  onCancel,
  onConfirm,
}: {
  readonly open: boolean;
  readonly title: string;
  readonly effect: string;
  /** The reach read's count; undefined while it has not landed. */
  readonly reach: number | undefined;
  /** The slots a default's removal sends without one, named when there are any. */
  readonly inheriting: readonly string[];
  readonly confirmLabel: string;
  readonly pending: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}) {
  const styles = useStyles();
  return (
    <DialogShell
      open={open}
      title={title}
      confirmLabel={confirmLabel}
      pending={pending}
      onCancel={onCancel}
      onConfirm={onConfirm}
      contentClassName={styles.body}
    >
      <Text size={200}>{effect}</Text>
      {inheriting.length > 0 ? (
        <Text size={200}>The slots that inherit it: {inheriting.join(', ')}.</Text>
      ) : null}
      <div className={styles.reach}>
        <Text>
          {reach === undefined
            ? 'Checking what this removal would re-point…'
            : `Up to ${reach} future send${reach === 1 ? '' : 's'} re-point.`}
        </Text>
        <Text className={styles.hint}>
          Claimed, sending and sent instances and written inbox rows keep the poster they froze.
        </Text>
      </div>
      <Text size={200} className={styles.hint}>
        The removed object&apos;s link keeps resolving; nothing is discarded.
      </Text>
    </DialogShell>
  );
}
