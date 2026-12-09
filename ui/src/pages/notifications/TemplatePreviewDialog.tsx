import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Spinner,
  Text,
} from '@fluentui/react-components';
import { useQuery } from '@tanstack/react-query';
import { previewNotificationTemplate } from '../../api/notification-templates';
import { useSession } from '../../auth/SessionProvider';
import { channelLabel, slotKindLabel } from '../../format/notifications';
import { useTemplateStyles } from './templates-styles';

/**
 * FR-78's read-only preview, opened from the editor's bare-icon utility. U1a
 * shows the blocks the read returns - one per slot per channel - and writes
 * nothing; the resolved-instant line and the sample-event picker are U1b's
 * additive read.
 */
export function TemplatePreviewDialog({
  open,
  templateId,
  headRevision,
  onClose,
}: {
  open: boolean;
  templateId: string;
  /** The head revision the read carries: each revision's blocks live under their
   * own query entry, so a preview re-opened after a save cannot serve the
   * previous revision's cached render. */
  headRevision: number | undefined;
  onClose(): void;
}) {
  const styles = useTemplateStyles();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';

  const previewQuery = useQuery({
    queryKey: ['notification-template-preview', baseUrl, templateId, headRevision],
    queryFn: ({ signal }) =>
      previewNotificationTemplate(baseUrl, token, templateId, undefined, signal),
    enabled: open && Boolean(token && templateId),
  });

  const preview = previewQuery.data;

  return (
    <Dialog open={open} onOpenChange={(_, data) => (data.open ? undefined : onClose())}>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>
            {preview ? `Preview · revision ${preview.revision}` : 'Preview'}
          </DialogTitle>
          <DialogContent>
            {previewQuery.isPending ? (
              <div className={styles.state}>
                <Spinner label="Rendering the preview…" />
              </div>
            ) : previewQuery.isError ? (
              <Text size={200}>
                {previewQuery.error instanceof Error
                  ? previewQuery.error.message
                  : 'The preview could not be rendered.'}
              </Text>
            ) : preview && preview.blocks.length === 0 ? (
              <Text size={200} className={styles.muted}>
                The revision carries nothing to render yet.
              </Text>
            ) : preview ? (
              <div className={styles.dialogBody}>
                <Text size={200} className={styles.muted}>
                  {`${preview.counts.audience} recipients · SMS ${preview.counts.sms} · Email ${preview.counts.email} · WhatsApp ${preview.counts.whatsapp} · Inbox ${preview.counts.ussd} · ${preview.smsSegmentRange.min}–${preview.smsSegmentRange.max} SMS segments`}
                </Text>
                {preview.blocks.map((block) => (
                  <div key={`${block.slotId}-${block.channel}`} className={styles.previewBlock}>
                    <Text size={200} className={styles.muted}>
                      {`${slotKindLabel(block.kind)} · ${channelLabel(block.channel)}`}
                    </Text>
                    {block.subject ? <Text weight="semibold">{block.subject}</Text> : null}
                    <Text className={styles.previewBody}>{block.body}</Text>
                    {block.screens.length > 1 ? (
                      <Text size={200} className={styles.muted}>
                        {`${block.screens.length} handset screens`}
                      </Text>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onClose}>
              Close
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
