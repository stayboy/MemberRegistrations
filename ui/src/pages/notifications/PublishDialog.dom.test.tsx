import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/errors';
import type {
  NotificationTemplateDetail,
  NotificationTemplatePublishPreview,
  NotificationTemplateRevision,
} from '../../api/notification-templates';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { PublishDialog } from './PublishDialog';

/**
 * The publish confirmation (FR-87, drawing 69): the compiled summary and the
 * consequence counts from the preview read, the required reason, and the
 * Cancel · Publish foot. A refusal keeps the dialog and the typed reason; a
 * stale token re-reads the draft, refreshes the preview and says so.
 */
const state = vi.hoisted(() => ({
  preview: null as unknown as NotificationTemplatePublishPreview,
  previewError: null as unknown,
  previewCalls: 0,
  publishArgs: [] as unknown[][],
  publishError: null as unknown,
  refreshCalls: 0,
  refreshedEtag: '"etag-4"',
}));

vi.mock('../../api/notification-templates', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-templates')>();
  return {
    ...actual,
    getNotificationTemplatePublishPreview: vi.fn(async () => {
      state.previewCalls += 1;
      if (state.previewError) {
        const failure = state.previewError;
        state.previewError = null;
        throw failure;
      }
      return state.preview;
    }),
    publishNotificationTemplate: vi.fn(async (...args: unknown[]) => {
      state.publishArgs.push(args);
      if (state.publishError) {
        const failure = state.publishError;
        state.publishError = null;
        throw failure;
      }
      return {} as NotificationTemplateDetail;
    }),
  };
});

function revision(
  overrides: Partial<NotificationTemplateRevision> = {},
): NotificationTemplateRevision {
  return {
    revision: 3,
    state: 'draft',
    scope: { include: [], exclude: [] },
    schedule: [{ slotId: 'slot_announce', kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
    content: { kinds: { announce: { sms: { bodyText: 'Hello {{firstName}}' } } } },
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-05T10:20:00.000Z',
    publishedBy: null,
    publishedAt: null,
    publishSummary: null,
    publishReason: null,
    frozenAt: null,
    ...overrides,
  };
}

function detail(overrides: Partial<NotificationTemplateDetail> = {}): NotificationTemplateDetail {
  const head = revision();
  return {
    id: 'template-1',
    name: 'Sunday announcement',
    description: 'Sunday service',
    archivedAt: null,
    archivedBy: null,
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: '2026-12-05T10:20:00.000Z',
    revisionCount: 3,
    headRevision: head,
    readyRevision: null,
    revisions: [head],
    ...overrides,
  };
}

function preview(
  overrides: Partial<NotificationTemplatePublishPreview> = {},
): NotificationTemplatePublishPreview {
  return {
    templateId: 'template-1',
    draftRevision: 3,
    baselineRevision: 2,
    unchanged: false,
    summary:
      'Applies to\n- Weekday Sunday — added\n\nSchedule\n- Reminder, 2 days before each occurrence — added\n- Reminder messages now owned by the 2-day slot\n\nMessages\n- Reminder, 1 day before each occurrence — message changed through the first Reminder',
    sections: [
      { id: 'applies-to', title: 'Applies to', lines: ['Weekday Sunday — added'] },
      {
        id: 'schedule',
        title: 'Schedule',
        lines: [
          'Reminder, 2 days before each occurrence — added',
          'Reminder messages now owned by the 2-day slot',
        ],
      },
      {
        id: 'messages',
        title: 'Messages',
        lines: [
          'Reminder, 1 day before each occurrence — message changed through the first Reminder',
        ],
      },
    ],
    inForce: {
      total: 4,
      byRevision: [
        { revision: 2, count: 3 },
        { revision: 1, count: 1 },
      ],
    },
    ...overrides,
  };
}

const onClose = vi.fn();
const onPublished = vi.fn();
const onRefreshDraft = vi.fn(async (): Promise<string | null> => state.refreshedEtag);

function renderDialog(withDetail: NotificationTemplateDetail = detail()): void {
  renderWithProviders(
    <ThemeProvider>
      <DateTimeProvider>
        <PublishDialog
          templateId="template-1"
          templateName={withDetail.name}
          detail={withDetail}
          headRevision={withDetail.headRevision}
          etag='"etag-3"'
          baseUrl="http://api.test"
          token="session"
          onClose={onClose}
          onPublished={onPublished}
          onRefreshDraft={onRefreshDraft}
        />
      </DateTimeProvider>
    </ThemeProvider>,
  );
}

describe('PublishDialog', () => {
  beforeEach(() => {
    state.preview = preview();
    state.previewError = null;
    state.previewCalls = 0;
    state.publishArgs = [];
    state.publishError = null;
    state.refreshCalls = 0;
    onClose.mockClear();
    onPublished.mockClear();
    onRefreshDraft.mockClear();
  });

  it('draws the compiled sections and the consequence counts', async () => {
    renderDialog();
    const dialog = await screen.findByRole('dialog', { name: 'Publish r3?' });

    expect(await within(dialog).findByText('Sunday announcement · r3 supersedes r2')).toBeVisible();
    expect(
      within(dialog).getByText('Publishing affects new revisions and re-freezes.'),
    ).toBeVisible();
    expect(
      within(dialog).getByText(
        '4 plans keep their frozen revision until re-frozen: 3 at r2, 1 at r1.',
      ),
    ).toBeVisible();
    expect(within(dialog).getByText('What changed since r2')).toBeVisible();
    expect(within(dialog).getByText('Weekday Sunday — added')).toBeVisible();
    expect(within(dialog).getByText('Reminder messages now owned by the 2-day slot')).toBeVisible();
    expect(
      within(dialog).getByText(
        'Reminder, 1 day before each occurrence — message changed through the first Reminder',
      ),
    ).toBeVisible();
  });

  it('uses the singular grammar and the schedule-differs branch when it applies', async () => {
    const frozen = revision({
      revision: 2,
      state: 'ready',
      schedule: [
        { slotId: 'slot_announce', kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
        {
          slotId: 'slot_reminder_1',
          kind: 'reminder',
          anchor: 'occurrence_start',
          offsetMinutes: -2880,
        },
      ],
    });
    state.preview = preview({
      inForce: { total: 1, byRevision: [{ revision: 2, count: 1 }] },
    });
    renderDialog(detail({ revisions: [revision(), frozen] }));
    const dialog = await screen.findByRole('dialog', { name: 'Publish r3?' });
    expect(
      await within(dialog).findByText(
        '1 plan keeps its frozen revision until re-frozen or revised: 1 at r2.',
      ),
    ).toBeVisible();
  });

  it('takes the revised branch when only a slot id moved', async () => {
    // A delete-and-re-add at the same instant moves only the slot id, which the
    // server's revise path compares; the shared schedule test does too (FR-87,
    // AC-92), so the dialog must not promise a plain Re-freeze.
    const frozen = revision({
      revision: 2,
      state: 'ready',
      schedule: [
        { slotId: 'slot_announce_v2', kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
      ],
    });
    state.preview = preview({
      inForce: { total: 1, byRevision: [{ revision: 2, count: 1 }] },
    });
    renderDialog(detail({ revisions: [revision(), frozen] }));
    const dialog = await screen.findByRole('dialog', { name: 'Publish r3?' });
    expect(
      await within(dialog).findByText(
        '1 plan keeps its frozen revision until re-frozen or revised: 1 at r2.',
      ),
    ).toBeVisible();
  });

  it('keeps the re-frozen branch when a frozen row is present with the same schedule', async () => {
    const frozen = revision({
      revision: 2,
      state: 'superseded',
      publishedAt: '2026-11-26T09:00:00.000Z',
    });
    state.preview = preview({
      inForce: { total: 2, byRevision: [{ revision: 2, count: 2 }] },
    });
    renderDialog(detail({ revisions: [revision(), frozen] }));
    const dialog = await screen.findByRole('dialog', { name: 'Publish r3?' });
    expect(
      await within(dialog).findByText(
        '2 plans keep their frozen revision until re-frozen: 2 at r2.',
      ),
    ).toBeVisible();
  });

  it('reads the no-plan consequence and the first-publish copy', async () => {
    state.preview = preview({
      baselineRevision: null,
      unchanged: false,
      inForce: { total: 0, byRevision: [] },
    });
    renderDialog();
    const dialog = await screen.findByRole('dialog', { name: 'Publish r3?' });
    expect(
      await within(dialog).findByText('Sunday announcement · r3 is the first publish'),
    ).toBeVisible();
    expect(await within(dialog).findByText('What the first publish sets')).toBeVisible();
    expect(
      within(dialog).getByText(
        'No plan holds a frozen revision; publishing affects new revisions only.',
      ),
    ).toBeVisible();
  });

  it('renders the no-change sentence when the resolved content did not move', async () => {
    state.preview = preview({
      unchanged: true,
      summary: 'No content changed since revision 2.',
      sections: [],
    });
    renderDialog();
    const dialog = await screen.findByRole('dialog', { name: 'Publish r3?' });
    expect(await within(dialog).findByText('No content changed since revision 2.')).toBeVisible();
    expect(within(dialog).queryByText('Applies to')).toBeNull();
  });

  it('keeps Publish disabled until the reason is non-blank', async () => {
    renderDialog();
    const dialog = await screen.findByRole('dialog', { name: 'Publish r3?' });
    const confirm = within(dialog).getByRole('button', { name: 'Publish' });
    const reason = within(dialog).getByLabelText('Why this revision?');

    expect(confirm).toBeDisabled();
    await userEvent.type(reason, '   ');
    expect(confirm).toBeDisabled();
    await userEvent.type(reason, 'Why this revision');
    expect(confirm).toBeEnabled();
    // The counter is trim-aware.
    expect(within(dialog).getByText('17/500')).toBeVisible();
  });

  it('publishes the trimmed reason with the read’s If-Match', async () => {
    renderDialog();
    const dialog = await screen.findByRole('dialog', { name: 'Publish r3?' });
    await userEvent.type(
      within(dialog).getByLabelText('Why this revision?'),
      '  A reason for r3  ',
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Publish' }));

    await waitFor(() => expect(state.publishArgs).toHaveLength(1));
    expect(state.publishArgs[0]![3]).toEqual({ publishReason: 'A reason for r3' });
    expect(state.publishArgs[0]![4]).toBe('"etag-3"');
    expect(onPublished).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps the dialog and the typed reason on a refusal', async () => {
    state.publishError = new ApiError(422, 'no_content: the announce kind carries no body', {
      status: 422,
      code: 'no_content',
    });
    renderDialog();
    const dialog = await screen.findByRole('dialog', { name: 'Publish r3?' });
    const reason = within(dialog).getByLabelText('Why this revision?');
    await userEvent.type(reason, 'A reason');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Publish' }));

    expect(await within(dialog).findByText('This template has no message to send')).toBeVisible();
    expect(within(dialog).getByText(/no_content/)).toBeVisible();
    expect(reason).toHaveValue('A reason');
    expect(within(dialog).getByRole('button', { name: 'Publish' })).toBeEnabled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('re-reads the draft on a stale token, keeps the reason and publishes with the fresh token', async () => {
    state.publishError = new ApiError(409, 'The draft moved past the token in If-Match', {
      status: 409,
      code: 'template_revision_stale',
    });
    renderDialog();
    const dialog = await screen.findByRole('dialog', { name: 'Publish r3?' });
    const reason = within(dialog).getByLabelText('Why this revision?');
    await userEvent.type(reason, 'A reason that survives');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Publish' }));

    expect(
      await within(dialog).findByText(/The draft changed since this dialog opened/),
    ).toBeVisible();
    expect(onRefreshDraft).toHaveBeenCalledTimes(1);
    expect(reason).toHaveValue('A reason that survives');

    // The preview is re-read for the fresh token and the next publish carries it.
    await waitFor(() => expect(state.previewCalls).toBeGreaterThanOrEqual(2));
    await waitFor(() =>
      expect(within(dialog).getByRole('button', { name: 'Publish' })).toBeEnabled(),
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Publish' }));
    await waitFor(() => expect(state.publishArgs).toHaveLength(2));
    expect(state.publishArgs[1]![4]).toBe('"etag-4"');
    expect(state.publishArgs[1]![3]).toEqual({ publishReason: 'A reason that survives' });
  });

  it('names a failed re-read instead of claiming a refreshed summary, keeping the reason', async () => {
    state.publishError = new ApiError(409, 'The draft moved past the token in If-Match', {
      status: 409,
      code: 'template_revision_stale',
    });
    onRefreshDraft.mockImplementationOnce(async () => null);
    renderDialog();
    const dialog = await screen.findByRole('dialog', { name: 'Publish r3?' });
    const reason = within(dialog).getByLabelText('Why this revision?');
    await userEvent.type(reason, 'A reason that must survive');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Publish' }));

    expect(await within(dialog).findByText('The draft could not be re-read')).toBeVisible();
    expect(within(dialog).queryByText(/The summary and the token were refreshed/)).toBeNull();
    expect(reason).toHaveValue('A reason that must survive');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('shows a retryable error state when the preview read fails, with Publish disabled', async () => {
    state.previewError = new Error('The gateway refused the read');
    renderDialog();
    const dialog = await screen.findByRole('dialog', { name: 'Publish r3?' });
    expect(await within(dialog).findByText('The publish summary could not be read')).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Retry' })).toBeVisible();
    await userEvent.type(within(dialog).getByLabelText('Why this revision?'), 'A reason');
    expect(within(dialog).getByRole('button', { name: 'Publish' })).toBeDisabled();
  });
});
