import {
  Badge,
  Button,
  MessageBar,
  MessageBarBody,
  Link,
  Text,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { useQuery } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { getPlanDesignReach, uploadPlanDesign } from '../../api/notification-plan-tabs';
import type { NotificationPlan } from '../../api/notification-plans';
import { useSession } from '../../auth/SessionProvider';
import { DialogShell } from '../../components/DialogShell';
import { formatBytes, nextRevisionLabel } from '../../format/notification-plan-tabs';
import { writeFailure } from '../../format/write-errors';

const useStyles = makeStyles({
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  dropZone: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    padding: tokens.spacingVerticalM,
    border: `${tokens.strokeWidthThin} dashed ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  dropZoneActive: {
    border: `${tokens.strokeWidthThin} dashed ${tokens.colorBrandStroke1}`,
    backgroundColor: tokens.colorBrandBackground2,
  },
  dropText: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  hint: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  staged: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    padding: tokens.spacingVerticalS,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusMedium,
  },
  stagedFacts: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    minWidth: 0,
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
  warning: {
    padding: tokens.spacingVerticalS,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorPaletteMarigoldBorderActive}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorPaletteMarigoldBackground1,
    fontSize: tokens.fontSizeBase200,
  },
  refused: {
    color: tokens.colorPaletteRedForeground1,
  },
});

const ACCEPTED = 'image/webp,image/jpeg,image/png';
const MAX_BYTES = 2 * 1024 * 1024;

export interface DesignTarget {
  /** The design key written: `default` or `<kind>-<position>`. */
  readonly key: string;
  readonly title: string;
  /** The head line: whether the slot inherits, holds its own, or sends none. */
  readonly head: string;
}

/**
 * The design upload dialog (AC-92, states 63 and 64): a drop zone or Browse…,
 * the staged file's facts, the reach line, the no-member-data warning and the
 * animated-refusal sentence. The POST is the plan detail, so the caller names
 * the new revision from the response.
 *
 * Client-side checks are the two the surface can honestly make - the accepted
 * types and the 2 MiB cap; animation is refused by the server, and the refusal
 * states it. Dimensions are read when the platform can decode the file and
 * omitted otherwise; the drawing's still/animated tag before a write is not
 * invented here.
 */
export function DesignUploadDialog({
  open,
  eventId,
  plan,
  target,
  onClose,
  onWritten,
}: {
  readonly open: boolean;
  readonly eventId: string;
  readonly plan: NotificationPlan;
  readonly target: DesignTarget | null;
  readonly onClose: () => void;
  readonly onWritten: (plan: NotificationPlan) => void;
}) {
  const styles = useStyles();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dimensions, setDimensions] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);
  const [pending, setPending] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const reachQuery = useQuery({
    queryKey: ['plan-design-reach', baseUrl, eventId, target?.key],
    queryFn: ({ signal }) => getPlanDesignReach(baseUrl, token, eventId, target!.key, signal),
    enabled: open && Boolean(token) && target !== null,
  });

  function reset(): void {
    setFile(null);
    setDimensions(null);
    setError(null);
    setRefused(false);
  }

  async function stage(chosen: File | undefined): Promise<void> {
    if (!chosen) return;
    reset();
    if (!ACCEPTED.split(',').includes(chosen.type)) {
      setError('Choose a WebP, JPEG or PNG image.');
      return;
    }
    if (chosen.size > MAX_BYTES) {
      setError('The file is above 2 MiB. Pick a smaller poster.');
      return;
    }
    setFile(chosen);
    // The platform decodes the file when it can; jsdom and older browsers do
    // not, and the row then states the facts it has.
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(chosen);
        setDimensions(`${bitmap.width} × ${bitmap.height}`);
        bitmap.close();
      } catch {
        setDimensions(null);
      }
    }
  }

  async function upload(): Promise<void> {
    if (!file || !target) return;
    setPending(true);
    setError(null);
    setRefused(false);
    try {
      const written = await uploadPlanDesign(baseUrl, token, eventId, target.key, file);
      onWritten(written);
      reset();
      onClose();
    } catch (failure) {
      const written = writeFailure(failure, 'The poster was refused');
      const animated = /animated/i.test(written.message);
      setRefused(animated);
      setError(animated ? 'Animated file refused. Pick a still image.' : written.message);
    } finally {
      setPending(false);
    }
  }

  const format = file
    ? file.type === 'image/webp'
      ? 'WebP'
      : file.type === 'image/png'
        ? 'PNG'
        : 'JPEG'
    : '';
  const reach = reachQuery.data?.futureSendCount;

  return (
    <DialogShell
      open={open}
      title={target?.title ?? 'Upload a poster'}
      confirmLabel="Upload poster"
      confirmDisabled={!file || refused}
      pending={pending}
      pendingLabel="Uploading…"
      onConfirm={() => {
        void upload();
      }}
      onCancel={() => {
        reset();
        onClose();
      }}
      contentClassName={styles.body}
    >
      {target ? <Text size={200}>{target.head}</Text> : null}

      <Text weight="semibold">Poster file</Text>
      <div
        className={`${styles.dropZone} ${dragActive ? styles.dropZoneActive : ''}`}
        onDragEnter={() => {
          setDragActive(true);
        }}
        onDragOver={(event) => {
          // A drop only lands when the dragover event cancels the default.
          event.preventDefault();
        }}
        onDragLeave={() => {
          setDragActive(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragActive(false);
          // The dropped file takes the same staging path as Browse…: the same
          // type and size checks, the same refusal grammar.
          void stage(event.dataTransfer.files?.[0]);
        }}
      >
        <div className={styles.dropText}>
          <Text>Drag a poster here, or choose a file</Text>
          <Text className={styles.hint}>
            WebP, JPEG or PNG · up to 2 MiB · 1200 × 630 recommended
          </Text>
        </div>
        <Button
          onClick={() => {
            inputRef.current?.click();
          }}
        >
          Browse…
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          hidden
          aria-label="Poster file"
          onChange={(event) => {
            void stage(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </div>

      {file ? (
        <div className={styles.staged}>
          <div className={styles.stagedFacts}>
            <Text>{file.name}</Text>
            <Text className={styles.hint}>
              {[dimensions, formatBytes(file.size), format, refused ? 'animated' : null]
                .filter((part): part is string => Boolean(part))
                .join(' · ')}
            </Text>
            {refused ? (
              <Badge appearance="tint" size="small" color="danger">
                refused
              </Badge>
            ) : null}
          </div>
          <Link
            as="button"
            onClick={() => {
              reset();
            }}
          >
            Remove
          </Link>
        </div>
      ) : null}

      <div className={styles.reach}>
        <Text>
          {reach === undefined
            ? 'Checking what this poster would re-point…'
            : `Re-points up to ${reach} future send${reach === 1 ? '' : 's'}.`}
        </Text>
        <Text className={styles.hint}>
          {refused
            ? `Nothing written — plan revision r${plan.revision} stands`
            : `Writes plan revision ${nextRevisionLabel(plan)}`}
        </Text>
      </div>

      {error ? (
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      ) : null}

      <div className={styles.warning}>
        <b>No member data</b> — no name, number, address or photograph.
      </div>
      <Text size={200} className={styles.hint}>
        Animated WebP and APNG are refused by the server.
      </Text>
    </DialogShell>
  );
}
