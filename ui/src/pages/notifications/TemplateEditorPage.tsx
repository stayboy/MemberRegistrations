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
  Tab,
  TabList,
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
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { isUnauthorized, problemCode } from '../../api/errors';
import {
  archiveNotificationTemplate,
  createNotificationTemplate,
  getNotificationTemplate,
  getNotificationTemplateInForce,
  listNotificationTemplateEvents,
  saveNotificationTemplate,
  type NotificationChannel,
  type NotificationScopeTarget,
  type NotificationTemplateDetail,
  type NotificationTemplateScope,
  type NotificationTriggerKind,
} from '../../api/notification-templates';
import { getNotificationDefaults } from '../../api/notification-defaults';
import { useSession } from '../../auth/SessionProvider';
import { PageFrame } from '../../components/PageFrame';
import type { PageAction } from '../../components/PageActions';
import { inForceCountsByRevision } from '../../format/notification-in-force';
import { scopeSideLabel, scopeTargetLabel, scopeTargetTypeLabel } from '../../format/notifications';
import {
  notificationVariableCount,
  notificationVariableGroups,
} from '../../format/notification-variables';
import { writeFailure, type WriteFailure } from '../../format/write-errors';
import { EditorRail } from './EditorRail';
import { PublishDialog } from './PublishDialog';
import { RevisionHistoryPanel } from './RevisionHistoryPanel';
import { ScopeTargetDialog } from './ScopeTargetDialog';
import { SchedulePanel } from './SchedulePanel';
import { TemplatePlanLine } from './TemplatePlanLine';
import { TemplatePreviewDialog } from './TemplatePreviewDialog';
import { TemplateSaveFootnote } from './TemplateSaveFootnote';
import { TriggersPanel } from './TriggersPanel';
import { VariablesPanel } from './VariablesPanel';
import { useTemplateStyles } from './templates-styles';

/** The editor's strip: peer panes of comparable weight, with the trigger content (Q14). */
type EditorPane = 'schedule' | 'variables' | 'triggers' | 'revisions';

const TRIGGER_KINDS: readonly NotificationTriggerKind[] = [
  'occurrence_opened',
  'activity_start',
  'media_posted',
];

interface FormState {
  readonly name: string;
  readonly description: string;
  readonly scope: NotificationTemplateScope;
}

/** What the preview dialog opens on: the head, or the wizard door's pair. */
interface PreviewOpen {
  readonly slotId: string | null;
  readonly channel: NotificationChannel | null;
  /** The door's target, outlined in the dialog; the bare utility opens none. */
  readonly focus: boolean;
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

/**
 * The create's preset is a read of the church defaults, so its failure is named
 * apart from the save: the officer never gets a POST they did not ask for, and
 * the banner says the defaults could not be read rather than blaming the draft.
 */
class DefaultsReadError extends Error {
  constructor(cause: unknown) {
    super(
      cause instanceof Error && cause.message.trim()
        ? cause.message
        : 'The church defaults could not be read.',
    );
    this.name = 'DefaultsReadError';
  }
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
 * The record and its **Applies to** sit above the editor's own page-level strip
 * (drawings 39/39f): **Schedule**, **Content Variables** and **Revisions** are
 * three peer panes of comparable weight, each framed by one card under the
 * strip, with the rail holding Matching events and In force beside them. The
 * plan line under the title says which revision serves and how many plans hold
 * which revision, and it is drawn from the same in-force read the Revisions
 * card counts.
 *
 * The save carries the `If-Match` token of the read it was authored from and
 * the **whole** revision - the contract's update replaces `scope`, `schedule`
 * and `content`, so the untouched schedule and content are echoed back rather
 * than dropped. A stale token shows a banner whose one action is **Reload**,
 * which re-reads and discards the typed edits; a save never overwrites silently.
 *
 * A new record copies the church defaults' preset schedule into revision 1, so
 * the officer edits a real schedule in place rather than an empty draft. The
 * defaults read happens **before** the POST: if it fails, nothing is created.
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
  // The preview dialog's opening: the head by default, or the pair the wizard's
  // Full preview door handed over (FR-78).
  const [preview, setPreview] = useState<PreviewOpen | null>(null);
  /** The publish confirmation: mounted per open, only for the saved draft head. */
  const [publishOpen, setPublishOpen] = useState(false);
  /** The strip's active pane; Schedule on arrival, as the drawing opens. */
  const [pane, setPane] = useState<EditorPane>('schedule');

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

  /**
   * The plans in force (FR-82): **one** read feeds all three of the page's
   * consumers - the plan line's frozen clause, the Revisions card's `frozen by`
   * line and the rail's In force disclosure - so no two of them can disagree.
   */
  const inForceQuery = useQuery({
    queryKey: ['notification-template-in-force', baseUrl, templateId],
    queryFn: ({ signal }) =>
      getNotificationTemplateInForce(baseUrl, token, templateId!, undefined, signal),
    enabled: Boolean(token && templateId),
  });

  // Counted per revision, and **null** unless the read landed: the plan line and
  // the Revisions card both draw nothing from an unread or failed list rather
  // than a zero they cannot prove.
  const inForceCountByRevision = inForceQuery.isSuccess
    ? inForceCountsByRevision(inForceQuery.data?.items ?? [])
    : null;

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
        // The create copies the church's preset schedule (FR-70): read the
        // defaults first, so a failed read aborts before any POST and the
        // officer lands the existing record page with its slots in place.
        let defaults: Awaited<ReturnType<typeof getNotificationDefaults>>;
        try {
          defaults = await getNotificationDefaults(baseUrl, token);
        } catch (error) {
          throw new DefaultsReadError(error);
        }
        return createNotificationTemplate(baseUrl, token, {
          name,
          description,
          scope: form.scope,
          schedule: defaults.slots.map(({ kind, anchor, offsetMinutes }) => ({
            kind,
            anchor,
            offsetMinutes,
          })),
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
      if (isNew && error instanceof DefaultsReadError) {
        setStale(null);
        setFailure(writeFailure(error, 'The church defaults could not be read'));
        return;
      }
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
    setFailure(null);
    setPublishOpen(true);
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
        disabled: dirty,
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
            onSelect: () => setPreview({ slotId: null, channel: null, focus: false }),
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

  // The strip's counts and the variables card's head: the slots the head
  // revision carries, the body names those kinds can use, and the revision
  // history the read returned (the pane shows exactly those rows).
  const schedule = detail?.headRevision.schedule ?? [];
  const kinds = [...new Set(schedule.map((slot) => slot.kind))];
  const triggerKinds = TRIGGER_KINDS.filter(
    (kind) => detail?.headRevision.content.kinds[kind] !== undefined,
  );
  const variableCount = notificationVariableCount(kinds, triggerKinds);
  const variableGroupCount = notificationVariableGroups(kinds, triggerKinds).length;
  const revisionCount = detail?.revisions.length ?? 0;
  const variablesMeta = `${variableCount} ${variableCount === 1 ? 'name' : 'names'} · ${variableGroupCount} ${variableGroupCount === 1 ? 'group' : 'groups'}`;
  const editorDescription =
    !isNew && detail
      ? `Template · revision ${detail.headRevision.revision} · ${detail.headRevision.state} · ${schedule.length} slot${schedule.length === 1 ? '' : 's'} · ${triggerKinds.length} trigger${triggerKinds.length === 1 ? '' : 's'}`
      : 'One editor for the record, its Applies to and the revision Publish makes ready.';

  return (
    <PageFrame
      sectionId="notifications"
      title={title}
      submenu="Templates"
      description={editorDescription}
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
      <div className={isNew ? styles.form : styles.record}>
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
          <div className={isNew ? styles.form : styles.record}>
            {!isNew && detail ? (
              <TemplatePlanLine detail={detail} inForceCountByRevision={inForceCountByRevision} />
            ) : null}
            <div className={isNew ? styles.mainColumn : styles.editor}>
              <div className={styles.mainColumn}>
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
                      Global: no include row, so this template applies to every event. It never
                      filters the event&apos;s own audience.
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

                {isNew ? (
                  <section className={styles.section} aria-label="Schedule and content">
                    <Text className={styles.sectionTitle}>Schedule &amp; content</Text>
                    <div className={styles.note}>
                      <Text className={styles.noteTitle}>Save the draft first</Text>
                      <Text size={200}>
                        Slots and matching events hang off the saved revision, so there is nothing
                        to add before its first save. Saving opens the record here, where its slots,
                        their offsets and their content live (FR-76).
                      </Text>
                    </div>
                  </section>
                ) : detail ? (
                  <>
                    {/* The strip is the page's, not a panel's (grill round 2, Q1): three
                      peer panes of comparable weight, each framed by one card under it. */}
                    <TabList
                      selectedValue={pane}
                      onTabSelect={(_, data) => setPane(data.value as EditorPane)}
                      aria-label="Schedule, content, triggers and revisions"
                    >
                      <Tab value="schedule" id="tab-schedule">
                        Schedule <span className={styles.tabCount}>{schedule.length}</span>
                      </Tab>
                      <Tab value="variables" id="tab-variables">
                        Content Variables <span className={styles.tabCount}>{variableCount}</span>
                      </Tab>
                      <Tab value="triggers" id="tab-triggers">
                        Triggers <span className={styles.tabCount}>{triggerKinds.length}</span>
                      </Tab>
                      <Tab value="revisions" id="tab-revisions">
                        Revisions <span className={styles.tabCount}>{revisionCount}</span>
                      </Tab>
                    </TabList>

                    {pane === 'schedule' ? (
                      <div role="tabpanel" id="pane-schedule" aria-labelledby="tab-schedule">
                        <SchedulePanel
                          templateId={detail.id}
                          detail={detail}
                          etag={etag ?? ''}
                          draft={{
                            name: form.name,
                            description: form.description,
                            scope: form.scope,
                          }}
                          events={matchingQuery.data?.items ?? []}
                          onSaved={() => detailQuery.refetch()}
                          onOpenFullPreview={(target) => setPreview({ ...target, focus: true })}
                        />
                      </div>
                    ) : null}

                    {pane === 'variables' ? (
                      <div role="tabpanel" id="pane-variables" aria-labelledby="tab-variables">
                        <section className={styles.paneCard} aria-label="Content Variables">
                          <div className={styles.sectionHead}>
                            <Text size={200} className={styles.muted}>
                              {variablesMeta}
                            </Text>
                          </div>
                          <VariablesPanel kinds={kinds} triggerKinds={triggerKinds} />
                          <TemplateSaveFootnote head={detail.headRevision} />
                        </section>
                      </div>
                    ) : null}

                    {pane === 'triggers' ? (
                      <div role="tabpanel" id="pane-triggers" aria-labelledby="tab-triggers">
                        <TriggersPanel
                          templateId={detail.id}
                          detail={detail}
                          etag={etag ?? ''}
                          draft={{
                            name: form.name,
                            description: form.description,
                            scope: form.scope,
                          }}
                          onSaved={() => detailQuery.refetch()}
                        />
                      </div>
                    ) : null}

                    {pane === 'revisions' ? (
                      <div role="tabpanel" id="pane-revisions" aria-labelledby="tab-revisions">
                        <RevisionHistoryPanel
                          revisions={detail.revisions}
                          headRevision={detail.headRevision}
                          readyRevision={detail.readyRevision}
                          inForceCountByRevision={inForceCountByRevision}
                        />
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
              {isNew || !detail ? null : (
                <EditorRail
                  readyRevision={detail.readyRevision?.revision ?? null}
                  matching={{
                    items: matchingQuery.data?.items ?? [],
                    pending: matchingQuery.isPending,
                    error: matchingQuery.isError,
                  }}
                  inForce={{
                    read: inForceQuery.data ?? null,
                    pending: inForceQuery.isPending,
                    error: inForceQuery.isError,
                  }}
                />
              )}
            </div>
          </div>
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

      {/* Mounted per opening: the reason and the refresh state reset with it. The
          dialog publishes only the saved head the page read (its `If-Match`). */}
      {publishOpen && detail && etag ? (
        <PublishDialog
          templateId={detail.id}
          templateName={detail.name}
          detail={detail}
          headRevision={detail.headRevision}
          etag={etag}
          baseUrl={baseUrl}
          token={token}
          onClose={() => setPublishOpen(false)}
          onPublished={() => {
            void detailQuery.refetch();
          }}
          onRefreshDraft={async () => {
            const result = await detailQuery.refetch();
            return result.data?.etag ?? null;
          }}
        />
      ) : null}

      {/* Mounted per opening: the pair, the picker and the outline reset with it. */}
      {isNew || preview === null ? null : (
        <TemplatePreviewDialog
          key={`${preview.slotId ?? 'head'}:${preview.channel ?? 'first'}`}
          open
          templateId={templateId}
          headRevision={detail?.headRevision.revision}
          events={matchingQuery.data?.items ?? []}
          initialSlotId={preview.slotId}
          initialChannel={preview.channel}
          focusSlotId={preview.focus ? preview.slotId : null}
          onRefreshEvents={async () => {
            const result = await matchingQuery.refetch();
            return result.data?.items ?? [];
          }}
          onClose={() => setPreview(null)}
        />
      )}
    </PageFrame>
  );
}
