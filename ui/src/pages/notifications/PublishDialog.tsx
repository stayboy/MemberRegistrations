import {
  Button,
  Label,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Spinner,
  Text,
  Textarea,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  getNotificationTemplatePublishPreview,
  publishNotificationTemplate,
  type NotificationTemplateDetail,
  type NotificationTemplatePublishPreview,
  type NotificationTemplateRevision,
} from '../../api/notification-templates';
import { writeFailure, type WriteFailure } from '../../format/write-errors';
import { schedulesDiffer } from '../../format/notification-plans';
import { DialogShell } from '../../components/DialogShell';

const useStyles = makeStyles({
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  consequence: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    padding: tokens.spacingVerticalS,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorBrandBackground2,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  changeRow: {
    display: 'grid',
    gridTemplateColumns: '120px minmax(0, 1fr)',
    gap: tokens.spacingHorizontalS,
    alignItems: 'start',
    paddingBlock: '2px',
  },
  changeLines: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    margin: 0,
    padding: 0,
    listStyleType: 'none',
  },
  sectionTitle: {
    fontWeight: tokens.fontWeightSemibold,
  },
  reason: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  reasonFoot: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  hint: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  state: {
    display: 'flex',
    justifyContent: 'center',
    padding: tokens.spacingVerticalL,
  },
});

/**
 * The consequence sentence (FR-87, AC-92's schedule-differs branch): the plans
 * that keep their frozen revision, counted by the revision they froze, and
 * whether Re-freeze alone adopts this publish or a Revise is needed as well.
 * The schedule test is `schedulesDiffer`'s - the same one EventPlanPage uses.
 */
export function publishConsequenceLine(
  preview: NotificationTemplatePublishPreview,
  detail: NotificationTemplateDetail,
  headRevision: NotificationTemplateRevision,
): string {
  if (preview.inForce.total === 0) {
    return 'No plan holds a frozen revision; publishing affects new revisions only.';
  }
  const counts = preview.inForce.byRevision
    .map((entry) => `${entry.count} at r${entry.revision}`)
    .join(', ');
  const differs = preview.inForce.byRevision.some((entry) => {
    const frozen = detail.revisions.find((revision) => revision.revision === entry.revision);
    return frozen ? schedulesDiffer(headRevision.schedule, frozen.schedule) : false;
  });
  const subject =
    preview.inForce.total === 1
      ? '1 plan keeps its frozen revision'
      : `${preview.inForce.total} plans keep their frozen revision`;
  return `${subject} until ${differs ? 're-frozen or revised' : 're-frozen'}: ${counts}.`;
}

/**
 * The publish confirmation (FR-87; drawing 69): the compiled change summary the
 * publish freezes, the plans that keep their frozen revision, the officer's
 * required reason, and Cancel · Publish.
 *
 * The dialog publishes the **saved** head the page read: its `If-Match` is that
 * read's token and the page's Publish verb is disabled while the form is dirty.
 * A refusal keeps the dialog and the typed reason; a stale token re-reads the
 * draft through the page, refreshes the preview and says so, so the officer
 * reviews the changed summary before publishing again.
 */
export function PublishDialog({
  templateId,
  templateName,
  detail,
  headRevision,
  etag,
  baseUrl,
  token,
  onClose,
  onPublished,
  onRefreshDraft,
}: {
  readonly templateId: string;
  readonly templateName: string;
  readonly detail: NotificationTemplateDetail;
  readonly headRevision: NotificationTemplateRevision;
  readonly etag: string;
  readonly baseUrl: string;
  readonly token: string;
  readonly onClose: () => void;
  /** The publish landed: refetch the detail so the rail shows the new ready row. */
  readonly onPublished: () => void;
  /** A stale token: re-read the draft and return its fresh `If-Match` token. */
  readonly onRefreshDraft: () => Promise<string | null>;
}) {
  const styles = useStyles();
  const [reason, setReason] = useState('');
  const [failure, setFailure] = useState<WriteFailure | null>(null);
  const [staleNotice, setStaleNotice] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  // The token this dialog publishes with starts as the page's read and follows
  // the fresh read a stale refusal forces, so the preview and the write never
  // disagree about which draft is being confirmed.
  const [currentEtag, setCurrentEtag] = useState(etag);

  const previewQuery = useQuery({
    queryKey: ['notification-template-publish-preview', baseUrl, templateId, currentEtag],
    queryFn: ({ signal }) =>
      getNotificationTemplatePublishPreview(baseUrl, token, templateId, signal),
    enabled: Boolean(token),
  });

  const publish = useMutation({
    mutationFn: () =>
      publishNotificationTemplate(
        baseUrl,
        token,
        templateId,
        { publishReason: reason.trim() },
        currentEtag,
      ),
    onSuccess: () => {
      onPublished();
      onClose();
    },
    onError: async (error) => {
      const written = writeFailure(error, 'The template could not be published');
      if (written.code === 'template_revision_stale' || written.code === 'if_match_required') {
        setRefreshing(true);
        try {
          const fresh = await onRefreshDraft();
          if (fresh) {
            setCurrentEtag(fresh);
            setStaleNotice(true);
            setFailure(null);
          } else {
            // The forced re-read answered nothing: no fresh token arrived, so the
            // dialog names that instead of claiming a refresh it did not get.
            setStaleNotice(false);
            setFailure({
              title: 'The draft could not be re-read',
              message:
                'The draft changed since this dialog opened and the fresh read failed. Close the dialog and open it again.',
            });
          }
        } catch (refreshError) {
          setStaleNotice(false);
          setFailure(writeFailure(refreshError, 'The draft could not be re-read'));
        } finally {
          setRefreshing(false);
        }
        return;
      }
      setFailure(written);
    },
  });

  const preview = previewQuery.data;
  const trimmed = reason.trim();
  const ready = previewQuery.isSuccess && preview !== undefined;
  const canPublish = trimmed.length > 0 && ready && !publish.isPending && !refreshing;
  const draftRevision = preview?.draftRevision ?? headRevision.revision;
  // While the preview is in flight the read's own ready revision is the baseline,
  // so the subline never flashes the first-publish wording.
  const baselineRevision = preview?.baselineRevision ?? detail.readyRevision?.revision ?? null;

  const consequence = preview ? publishConsequenceLine(preview, detail, headRevision) : null;
  const heading =
    baselineRevision === null
      ? 'What the first publish sets'
      : `What changed since r${baselineRevision}`;

  return (
    <DialogShell
      open
      title={`Publish r${draftRevision}?`}
      confirmLabel="Publish"
      pending={publish.isPending}
      confirmDisabled={!canPublish}
      closeBlocked={publish.isPending}
      onConfirm={() => {
        if (canPublish) publish.mutate();
      }}
      onCancel={onClose}
      contentClassName={styles.body}
    >
      <Text size={200}>
        {baselineRevision === null
          ? `${templateName} · r${draftRevision} is the first publish`
          : `${templateName} · r${draftRevision} supersedes r${baselineRevision}`}
      </Text>

      {previewQuery.isPending ? (
        <div className={styles.state}>
          <Spinner size="tiny" label="Reading what changed…" />
        </div>
      ) : previewQuery.isError ? (
        <MessageBar intent="error">
          <MessageBarBody>
            <MessageBarTitle>The publish summary could not be read</MessageBarTitle>
            {previewQuery.error instanceof Error
              ? previewQuery.error.message
              : 'Check the API connection and try again.'}
          </MessageBarBody>
          <MessageBarActions
            containerAction={
              <Button
                size="small"
                appearance="transparent"
                onClick={() => {
                  void previewQuery.refetch();
                }}
              >
                Retry
              </Button>
            }
          />
        </MessageBar>
      ) : preview ? (
        <>
          <div className={styles.consequence}>
            <Text weight="semibold">Publishing affects new revisions and re-freezes.</Text>
            <Text size={200}>{consequence}</Text>
          </div>

          <div>
            <Text className={styles.sectionTitle}>{heading}</Text>
            {preview.unchanged ? (
              <Text size={200}>{preview.summary}</Text>
            ) : (
              preview.sections.map((section) => (
                <div key={section.id} className={styles.changeRow}>
                  <Text className={styles.sectionTitle}>{section.title}</Text>
                  <ul className={styles.changeLines}>
                    {section.lines.map((line, index) => (
                      <li key={index}>
                        <Text size={200}>{line}</Text>
                      </li>
                    ))}
                  </ul>
                </div>
              ))
            )}
          </div>
        </>
      ) : null}

      {staleNotice ? (
        <MessageBar intent="warning">
          <MessageBarBody>
            The draft changed since this dialog opened. The summary and the token were refreshed -
            review them again before publishing.
          </MessageBarBody>
        </MessageBar>
      ) : null}

      {failure ? (
        <MessageBar intent="error">
          <MessageBarBody>
            <MessageBarTitle>{failure.title}</MessageBarTitle>
            {failure.message}
          </MessageBarBody>
        </MessageBar>
      ) : null}

      <div className={styles.reason}>
        <Label htmlFor="publish-reason">Why this revision? — required</Label>
        <Textarea
          id="publish-reason"
          aria-label="Why this revision?"
          value={reason}
          maxLength={500}
          resize="vertical"
          onChange={(_, data) => {
            setReason(data.value);
            setFailure(null);
          }}
        />
        <div className={styles.reasonFoot}>
          <span>{`Stored with r${draftRevision} and read back on its history row.`}</span>
          <span>{`${trimmed.length}/500`}</span>
        </div>
      </div>
    </DialogShell>
  );
}
