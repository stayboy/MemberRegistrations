import {
  Badge,
  Button,
  Field,
  Input,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Spinner,
  Text,
  Textarea,
} from '@fluentui/react-components';
import {
  AddRegular,
  ArchiveRegular,
  DeleteRegular,
  EyeRegular,
  SaveRegular,
  SendRegular,
} from '@fluentui/react-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState, type ComponentProps } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { isUnauthorized, problemCode } from '../../api/errors';
import {
  archiveNotificationTemplate,
  createNotificationTemplate,
  getNotificationTemplate,
  listNotificationTemplateEvents,
  publishNotificationTemplate,
  saveNotificationTemplate,
  type NotificationScopeTarget,
  type NotificationTemplateDetail,
  type NotificationTemplateScope,
} from '../../api/notification-templates';
import { useSession } from '../../auth/SessionProvider';
import { PageFrame } from '../../components/PageFrame';
import type { PageAction } from '../../components/PageActions';
import { scopeSideLabel, scopeTargetLabel, scopeTargetTypeLabel } from '../../format/notifications';
import { writeFailure, type WriteFailure } from '../../format/write-errors';
import { ScopeTargetDialog } from './ScopeTargetDialog';
import { TemplatePreviewDialog } from './TemplatePreviewDialog';
import { useTemplateStyles } from './templates-styles';

type BadgeColor = ComponentProps<typeof Badge>['color'];

interface FormState {
  readonly name: string;
  readonly description: string;
  readonly scope: NotificationTemplateScope;
}

const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  scope: { include: [], exclude: [] },
};

/** The seed's identity: a new revision, a state flip or a newer edit reseeds the form. */
function seedKey(detail: NotificationTemplateDetail): string {
  return `${detail.id}:${detail.headRevision.revision}:${detail.headRevision.state}:${detail.updatedAt}`;
}

function eventStatusColor(status: 'draft' | 'active' | 'archived'): BadgeColor {
  if (status === 'active') return 'success';
  if (status === 'archived') return 'subtle';
  return 'informative';
}

/** The event's own status word; a template state is a different vocabulary. */
function eventStatusText(status: 'draft' | 'active' | 'archived'): string {
  if (status === 'active') return 'Active';
  if (status === 'archived') return 'Archived';
  return 'Draft';
}

/**
 * Notifications → Templates → the record editor (FR-76, FR-87, FR-89). One
 * editor serves `/notifications/templates/new` and `/:id`; **U1a** builds the
 * record and its **Applies to** plus the save/publish/archive verbs, and the
 * schedule, the slots and the content panes follow in U1b as an honest note
 * rather than a fake control.
 *
 * The head follows FR-9a: `Publish` is a visible primary verb and only while
 * the head is a **draft**, `Save draft` and `Archive` sit in the `Actions`
 * menu, and `Preview` is a bare-icon utility before the run.
 *
 * The save carries the `If-Match` token of the read it was authored from and
 * the **whole** revision - the contract's update replaces `scope`, `schedule`
 * and `content`, so the untouched schedule and content are echoed back rather
 * than dropped. A stale token shows a banner whose one action is **Reload**,
 * which re-reads and discards the typed edits; a save never overwrites silently.
 */
export function TemplateEditorPage() {
  const styles = useTemplateStyles();
  const navigate = useNavigate();
  const { id } = useParams();
  const templateId = id ?? null;
  const isNew = templateId === null;
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';

  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  // The seed's identity, held so a read whose seed the form already carries never
  // reseeds it (an officer's typing must survive an unchanged refetch).
  const [seededKey, setSeededKey] = useState<string | null>(null);
  const [touched, setTouched] = useState({ name: false, description: false });
  const [stale, setStale] = useState<WriteFailure | null>(null);
  const [failure, setFailure] = useState<WriteFailure | null>(null);
  const [scopeSide, setScopeSide] = useState<'include' | 'exclude' | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: ['notification-template', baseUrl, templateId],
    queryFn: ({ signal }) => getNotificationTemplate(baseUrl, token, templateId!, signal),
    enabled: Boolean(token && templateId),
  });

  const detail = detailQuery.data?.detail;
  const etag = detailQuery.data?.etag ?? null;

  useEffect(() => {
    if (isUnauthorized(detailQuery.error)) void signOut();
  }, [detailQuery.error, signOut]);

  // The seed is applied in the render that first sees the read, react.dev's
  // "adjusting state when a prop changes" idiom: the form never paints before its
  // seed, so a keystroke cannot race it and the fields are seeded once per
  // seedKey. The form sections below hold still (a spinner) until the read
  // resolves, which is what makes the seed-before-paint guarantee visible.
  if (detail) {
    const key = seedKey(detail);
    if (seededKey !== key) {
      setSeededKey(key);
      setForm({
        name: detail.name,
        description: detail.description,
        scope: detail.headRevision.scope,
      });
    }
  }

  const matchingQuery = useQuery({
    queryKey: [
      'notification-template-events',
      baseUrl,
      templateId,
      detail?.headRevision.revision,
      detail?.headRevision.state,
      detail?.updatedAt,
    ],
    queryFn: ({ signal }) => listNotificationTemplateEvents(baseUrl, token, templateId!, signal),
    enabled: Boolean(token && templateId),
  });

  const name = form.name.trim();
  const description = form.description.trim();
  const nameError =
    name.length === 0
      ? 'A name is required.'
      : name.length > 120
        ? '120 characters at most.'
        : null;
  const descriptionError =
    description.length === 0
      ? 'A description is required.'
      : description.length > 60
        ? '60 characters at most.'
        : null;
  const valid = nameError === null && descriptionError === null;

  const seededName = detail?.name.trim() ?? '';
  const seededDescription = detail?.description.trim() ?? '';
  const dirty =
    !isNew &&
    detail !== undefined &&
    (name !== seededName ||
      description !== seededDescription ||
      JSON.stringify(form.scope) !== JSON.stringify(detail.headRevision.scope));

  async function reload(): Promise<void> {
    setStale(null);
    const result = await detailQuery.refetch();
    const fresh = result.data?.detail;
    if (!fresh) return;
    // Reload is the one deliberate reseed over the officer's typing, so it seeds
    // itself rather than waiting for the render check (which a refetch that
    // returns the identical row would satisfy with no reseed at all).
    setSeededKey(seedKey(fresh));
    setForm({ name: fresh.name, description: fresh.description, scope: fresh.headRevision.scope });
  }

  const save = useMutation({
    mutationFn: async (): Promise<NotificationTemplateDetail> => {
      if (isNew) {
        return createNotificationTemplate(baseUrl, token, {
          name,
          description,
          scope: form.scope,
          schedule: [],
          content: { kinds: {} },
        });
      }
      if (!detail) throw new Error('The template has not loaded yet.');
      return saveNotificationTemplate(
        baseUrl,
        token,
        detail.id,
        {
          name,
          description,
          scope: form.scope,
          // The update replaces the whole revision: echo the untouched schedule
          // (whose `slotId` is server-assigned) and content so a details-only
          // save never wipes them (FR-87, contract `NotificationTemplateUpdate`).
          schedule: detail.headRevision.schedule.map(({ kind, anchor, offsetMinutes }) => ({
            kind,
            anchor,
            offsetMinutes,
          })),
          content: detail.headRevision.content,
        },
        etag ?? '',
      );
    },
    onSuccess: async (saved) => {
      setFailure(null);
      setStale(null);
      if (isNew) {
        navigate(`/notifications/templates/${encodeURIComponent(saved.id)}`, { replace: true });
        return;
      }
      await detailQuery.refetch();
    },
    onError: (error) => {
      const code = problemCode(error);
      if (code === 'template_revision_stale' || code === 'if_match_required') {
        setFailure(null);
        setStale(writeFailure(error, 'This template needs a fresh read'));
        return;
      }
      setStale(null);
      setFailure(writeFailure(error, 'The template could not be saved'));
    },
  });

  const publish = useMutation({
    mutationFn: () => publishNotificationTemplate(baseUrl, token, templateId!),
    onSuccess: async () => {
      setFailure(null);
      await detailQuery.refetch();
    },
    onError: (error) => {
      setFailure(writeFailure(error, 'The template could not be published'));
    },
  });

  const archive = useMutation({
    mutationFn: () => archiveNotificationTemplate(baseUrl, token, templateId!),
    onSuccess: async () => {
      setFailure(null);
      await detailQuery.refetch();
    },
    onError: (error) => {
      setFailure(writeFailure(error, 'The template could not be archived'));
    },
  });

  const isDraftHead = detail?.headRevision.state === 'draft';
  const archived = Boolean(detail?.archivedAt);

  /**
   * The client refuses what the contract refuses (FR-88's spirit: never send a
   * write the API is certain to reject). The messages appear on the first
   * attempt, not on a blank first paint.
   */
  function submitSave(): void {
    setTouched({ name: true, description: true });
    if (!valid) return;
    save.mutate();
  }

  function submitPublish(): void {
    setTouched({ name: true, description: true });
    if (!valid || dirty) return;
    publish.mutate();
  }

  const verbs: PageAction[] = [];
  if (isNew) {
    verbs.push({
      id: 'save',
      kind: 'verb',
      label: 'Save draft',
      icon: <SaveRegular />,
      onSelect: submitSave,
      disabled: save.isPending,
    });
  } else {
    if (isDraftHead) {
      verbs.push({
        id: 'publish',
        kind: 'verb',
        label: 'Publish',
        primary: true,
        icon: <SendRegular />,
        onSelect: submitPublish,
        // Publish flips the *saved* draft; unsaved edits would be silently left out.
        disabled: publish.isPending || dirty,
      });
    }
    verbs.push({
      id: 'save',
      kind: 'verb',
      label: 'Save draft',
      icon: <SaveRegular />,
      onSelect: submitSave,
      disabled: save.isPending,
    });
    verbs.push({
      id: 'archive',
      kind: 'verb',
      label: 'Archive',
      icon: <ArchiveRegular />,
      destructive: true,
      onSelect: () => archive.mutate(),
      disabled: archived || archive.isPending,
    });
  }

  const actions: PageAction[] = [
    ...verbs,
    ...(isNew
      ? []
      : [
          {
            id: 'preview',
            kind: 'utility' as const,
            label: 'Preview',
            icon: <EyeRegular />,
            onSelect: () => setPreviewOpen(true),
            disabled: dirty,
          },
        ]),
  ];

  const scopeRows = [
    ...form.scope.include.map((target, index) => ({ side: 'include' as const, target, index })),
    ...form.scope.exclude.map((target, index) => ({ side: 'exclude' as const, target, index })),
  ];

  function addTarget(target: NotificationScopeTarget): void {
    if (scopeSide === null) return;
    setForm((current) => ({
      ...current,
      scope: {
        ...current.scope,
        [scopeSide]: [...current.scope[scopeSide], target],
      },
    }));
  }

  function removeTarget(side: 'include' | 'exclude', index: number): void {
    setForm((current) => ({
      ...current,
      scope: {
        ...current.scope,
        [side]: current.scope[side].filter((_, position) => position !== index),
      },
    }));
  }

  const title = isNew ? 'New template' : (detail?.name ?? 'Template');

  return (
    <PageFrame
      sectionId="notifications"
      title={title}
      submenu="Templates"
      description="One editor for the record, its Applies to and the revision Publish makes ready."
      actions={actions}
      titleAddon={
        archived
          ? {
              trailing: (
                <Badge appearance="tint" color="subtle" size="medium">
                  Archived
                </Badge>
              ),
            }
          : undefined
      }
    >
      <div className={styles.form}>
        {detailQuery.isPending && !isNew ? (
          <div className={styles.state}>
            <Spinner label="Loading the template…" />
          </div>
        ) : null}

        {detailQuery.isError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>The template could not be loaded</MessageBarTitle>
              {detailQuery.error instanceof Error
                ? detailQuery.error.message
                : 'Check the API connection and try again.'}
            </MessageBarBody>
            <MessageBarActions
              containerAction={
                <Button
                  size="small"
                  appearance="transparent"
                  onClick={() => {
                    void detailQuery.refetch();
                  }}
                >
                  Retry
                </Button>
              }
            />
          </MessageBar>
        ) : null}

        {stale ? (
          <MessageBar intent="warning">
            <MessageBarBody>
              <MessageBarTitle>{stale.title}</MessageBarTitle>
              {stale.message} Reload reads the template again and discards what you have typed.
            </MessageBarBody>
            <MessageBarActions
              containerAction={
                <Button size="small" appearance="transparent" onClick={() => void reload()}>
                  Reload
                </Button>
              }
            />
          </MessageBar>
        ) : null}

        {failure ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>{failure.title}</MessageBarTitle>
              {failure.message}
            </MessageBarBody>
            <MessageBarActions
              containerAction={
                <Button size="small" appearance="transparent" onClick={() => setFailure(null)}>
                  Dismiss
                </Button>
              }
            />
          </MessageBar>
        ) : null}

        {isNew || detail ? (
          <>
            <section className={styles.section} aria-label="Template record">
              <div className={styles.fields}>
                <Field
                  label="Name"
                  required
                  validationState={touched.name && nameError ? 'error' : 'none'}
                  validationMessage={touched.name ? (nameError ?? undefined) : undefined}
                  hint="Unique across the library, 1-120 characters."
                >
                  <Input
                    value={form.name}
                    maxLength={120}
                    onBlur={() => setTouched((current) => ({ ...current, name: true }))}
                    onChange={(_, data) => setForm({ ...form, name: data.value })}
                  />
                </Field>
                <Field
                  label="Description"
                  required
                  validationState={touched.description && descriptionError ? 'error' : 'none'}
                  validationMessage={
                    touched.description ? (descriptionError ?? undefined) : undefined
                  }
                  hint={`${description.length}/60 characters.`}
                >
                  <Textarea
                    value={form.description}
                    maxLength={60}
                    resize="vertical"
                    onBlur={() => setTouched((current) => ({ ...current, description: true }))}
                    onChange={(_, data) => setForm({ ...form, description: data.value })}
                  />
                </Field>
              </div>
            </section>

            <section className={styles.section} aria-label="Applies to">
              <div className={styles.sectionHead}>
                <Text className={styles.sectionTitle}>Applies to</Text>
                <div>
                  <Button
                    size="small"
                    icon={<AddRegular />}
                    onClick={() => setScopeSide('include')}
                  >
                    Add include
                  </Button>{' '}
                  <Button
                    size="small"
                    icon={<AddRegular />}
                    onClick={() => setScopeSide('exclude')}
                  >
                    Add except
                  </Button>
                </div>
              </div>

              {scopeRows.length === 0 ? (
                <Text size={200} className={styles.muted}>
                  Global: no include row, so this template applies to every event. It never filters
                  the event&apos;s own audience.
                </Text>
              ) : (
                <ul className={styles.scopeList}>
                  {scopeRows.map((row) => (
                    <li
                      key={`${row.side}-${row.target.type}-${row.target.id}`}
                      className={styles.scopeRow}
                    >
                      <span className={styles.sideMark}>{scopeSideLabel(row.side)}</span>
                      <Text className={styles.scopeTarget}>
                        {`${scopeTargetTypeLabel(row.target.type)}: ${scopeTargetLabel(row.target)}`}
                      </Text>
                      <Button
                        size="small"
                        appearance="subtle"
                        icon={<DeleteRegular />}
                        aria-label={`Remove ${scopeTargetLabel(row.target)} from Applies to`}
                        onClick={() => removeTarget(row.side, row.index)}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {isNew ? null : (
              <section className={styles.section} aria-label="Matching events">
                <div className={styles.sectionHead}>
                  <Text className={styles.sectionTitle}>Matching events</Text>
                  <Text size={200} className={styles.muted}>
                    Read-only: matching is the scope, never a plan in force.
                  </Text>
                </div>
                {matchingQuery.isPending ? (
                  <Spinner size="tiny" label="Reading the matching events…" />
                ) : matchingQuery.isError ? (
                  <Text size={200} className={styles.muted}>
                    The matching events could not be read.
                  </Text>
                ) : (matchingQuery.data?.items.length ?? 0) === 0 ? (
                  <Text size={200} className={styles.muted}>
                    No event matches this Applies to yet.
                  </Text>
                ) : (
                  <ul className={styles.matches}>
                    {matchingQuery.data?.items.map((event) => (
                      <li key={event.id} className={styles.matchRow}>
                        <Text>{`${event.eventNo ? `${event.eventNo} · ` : ''}${event.name}`}</Text>
                        <Badge
                          appearance="tint"
                          color={eventStatusColor(event.status)}
                          size="small"
                        >
                          {eventStatusText(event.status)}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            <section className={styles.section} aria-label="Schedule and slots">
              <Text className={styles.sectionTitle}>Schedule and slots</Text>
              <div className={styles.note}>
                <Text className={styles.noteTitle}>Arrives with the next slice</Text>
                <Text size={200}>
                  The slots, their offsets in words, each row&apos;s resolved instant against a real
                  event, and the slot editor open with the next slice (U1b). This region is a note
                  until then, not a control.
                </Text>
              </div>
            </section>

            <section className={styles.section} aria-label="Content by kind and channel">
              <Text className={styles.sectionTitle}>Content by kind and channel</Text>
              <div className={styles.note}>
                <Text className={styles.noteTitle}>Arrives with the next slice</Text>
                <Text size={200}>
                  Each kind&apos;s Email, SMS, WhatsApp and inbox bodies, the inherited body beside
                  an override, and the Variables tab open with the next slice (U1b).
                </Text>
              </div>
            </section>
          </>
        ) : null}
      </div>

      {/* Mounted per open: the type and value reset on every opening without an
          effect, so the dialog never carries the last target's choice forward. */}
      {scopeSide ? (
        <ScopeTargetDialog
          key={scopeSide}
          side={scopeSide}
          open
          existing={form.scope[scopeSide]}
          onClose={() => setScopeSide(null)}
          onAdd={addTarget}
        />
      ) : null}

      {isNew ? null : (
        <TemplatePreviewDialog
          open={previewOpen}
          templateId={templateId}
          headRevision={detail?.headRevision.revision}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </PageFrame>
  );
}
