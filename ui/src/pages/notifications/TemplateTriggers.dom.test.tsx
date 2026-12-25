import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/errors';
import type {
  NotificationTemplateDetail,
  NotificationTemplatePreview,
  NotificationTemplateRevision,
} from '../../api/notification-templates';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { TemplateEditorPage } from './TemplateEditorPage';
import { TemplatePreviewDialog } from './TemplatePreviewDialog';

function emailDoc(text: string) {
  return { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
}

function triggerPayloads() {
  return {
    occurrence_opened: {
      email: {
        subject: 'Sunday Service is open',
        body: emailDoc('Sunday Service is open — join us at {{startTime}} in {{venue}}.'),
        bodyText: 'Sunday Service is open — join us at 09:00 in the Auditorium.',
        bodyTextGenerated: false,
      },
      sms: { bodyText: '{{eventName}} has started. Join us at {{venue}}.' },
      whatsapp: {
        templateName: 'service_opened_v1',
        parameterMap: { eventName: 1, eventDate: 2, venue: 3 },
      },
      ussd: { bodyText: 'Sunday Service has started. Join us at the Auditorium.' },
    },
    activity_start: {
      email: {
        subject: '{{subActivityName}} begins now',
        body: emailDoc('{{subActivityName}} begins now, in {{venue}}.'),
        bodyText: 'Bible study begins now, in the Auditorium.',
        bodyTextGenerated: true,
      },
      sms: { bodyText: '{{subActivityName}} starts now at {{venue}}.' },
      whatsapp: {
        templateName: 'study_start_v1',
        parameterMap: { subActivityName: 1, eventName: 2, startTime: 3 },
      },
    },
    media_posted: {
      email: {
        subject: '{{mediaTitle}} is ready',
        body: emailDoc('{{mediaTitle}} is ready · {{mediaUrl}}'),
        bodyText: 'Order of service is ready · bit.ly/9c1e4a7b2d',
        bodyTextGenerated: true,
      },
      sms: { bodyText: '{{mediaTitle}}: {{mediaUrl}}' },
      whatsapp: {
        templateName: 'media_post_v1',
        parameterMap: { mediaTitle: 1, subActivityName: 2 },
      },
      ussd: { bodyText: '{{mediaTitle}}: {{mediaUrl}}' },
    },
  };
}

function revision(
  overrides: Partial<NotificationTemplateRevision> = {},
): NotificationTemplateRevision {
  return {
    revision: 4,
    state: 'draft',
    scope: { include: [], exclude: [] },
    schedule: [
      { slotId: 'slot_announce', kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
      {
        slotId: 'slot_reminder_1',
        kind: 'reminder',
        anchor: 'occurrence_start',
        offsetMinutes: -2880,
      },
      {
        slotId: 'slot_reminder_2',
        kind: 'reminder',
        anchor: 'occurrence_start',
        offsetMinutes: -1440,
      },
      { slotId: 'slot_starts', kind: 'starts', anchor: 'occurrence_start', offsetMinutes: -30 },
    ],
    content: {
      kinds: {
        announce: { sms: { bodyText: 'Announce' } },
        reminder: { sms: { bodyText: 'Reminder' } },
        starts: { sms: { bodyText: 'Starts' } },
        ...triggerPayloads(),
      },
    },
    createdBy: 'officer-1',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer-1',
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
    description: 'The weekly Sunday invite',
    archivedAt: null,
    archivedBy: null,
    createdBy: 'officer-1',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer-1',
    updatedAt: '2026-12-05T10:20:00.000Z',
    revisionCount: 4,
    headRevision: head,
    readyRevision: null,
    revisions: [head],
    ...overrides,
  };
}

function previewWithTriggers(): NotificationTemplatePreview {
  return {
    revision: 4,
    sampleEventId: 'event-1',
    sampleEventTimezone: 'Africa/Lagos',
    slots: [],
    blocks: [],
    triggers: [
      {
        kind: 'occurrence_opened',
        channel: 'email',
        subject: 'Sunday Service is open',
        body: 'Sunday Service is open — join us at 09:00 in the Auditorium.',
        screens: [],
        html: null,
        templateName: null,
      },
      {
        kind: 'occurrence_opened',
        channel: 'sms',
        body: 'Sunday Service has started. Join us at the Auditorium.',
        subject: null,
        screens: [],
        html: null,
        templateName: null,
      },
      {
        kind: 'occurrence_opened',
        channel: 'whatsapp',
        body: 'Sunday Service · 6 Dec 2026 · Auditorium',
        subject: null,
        screens: [],
        html: null,
        templateName: 'service_opened_v1',
      },
      {
        kind: 'activity_start',
        channel: 'sms',
        body: 'Bible study starts now at the Auditorium.',
        subject: null,
        screens: [],
        html: null,
        templateName: null,
      },
      {
        kind: 'media_posted',
        channel: 'whatsapp',
        body: 'Order of service · Bible study',
        subject: null,
        screens: [],
        html: null,
        templateName: 'media_post_v1',
      },
      {
        kind: 'media_posted',
        channel: 'sms',
        body: 'Order of service: bit.ly/9c1e4a7b2d',
        subject: null,
        screens: [],
        html: null,
        templateName: null,
      },
    ],
    counts: { audience: 128, email: 97, whatsapp: 54, sms: 128, ussd: 128 },
    smsSegmentRange: { min: 1, max: 2 },
  };
}

const state = vi.hoisted(() => ({
  current: null as unknown as NotificationTemplateDetail,
  etag: '"etag-4"' as string | null,
  saveCalls: [] as unknown[][],
  saveError: null as unknown,
  saveHook: null as null | ((body: Record<string, unknown>, ifMatch: string) => void),
  preview: null as unknown as NotificationTemplatePreview,
  previewCalls: [] as unknown[],
}));

vi.mock('../../api/notification-templates', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-templates')>();
  return {
    ...actual,
    getNotificationTemplate: vi.fn(async () => ({ detail: state.current, etag: state.etag })),
    listNotificationTemplateEvents: vi.fn(async () => ({ items: [], total: 0 })),
    getNotificationTemplateInForce: vi.fn(async () => ({
      items: [],
      total: 0,
      olderRevisionCount: 0,
    })),
    saveNotificationTemplate: vi.fn(async (...args: unknown[]) => {
      state.saveCalls.push(args);
      if (state.saveError) {
        const error = state.saveError;
        state.saveError = null;
        throw error;
      }
      state.saveHook?.(args[3] as Record<string, unknown>, args[4] as string);
      const body = args[3] as {
        name: string;
        description: string;
        scope: NotificationTemplateDetail['headRevision']['scope'];
        schedule: NotificationTemplateRevision['schedule'];
        content: NotificationTemplateRevision['content'];
      };
      const nextHead = {
        ...state.current.headRevision,
        content: body.content,
      };
      state.current = { ...state.current, headRevision: nextHead, revisions: [nextHead] };
      return state.current;
    }),
    archiveNotificationTemplate: vi.fn(async () => state.current),
    previewNotificationTemplate: vi.fn(async (...args: unknown[]) => {
      state.previewCalls.push(args);
      return state.preview;
    }),
  };
});

vi.mock('../../api/notification-defaults', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-defaults')>();
  return {
    ...actual,
    getNotificationDefaults: vi.fn(async () => ({
      churchName: 'Grace Chapel',
      whatsappTemplates: {
        occurrence_opened: 'service_opened_v1',
        activity_start: 'study_start_v1',
        media_posted: 'media_post_v1',
      },
      slots: [],
      smsConfirmThreshold: 100,
      smsMaxSegments: 3,
    })),
  };
});

vi.mock('../../api/gateway', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/gateway')>();
  return {
    ...actual,
    fetchMe: vi.fn(async () => ({
      id: 'officer-1',
      name: 'Ama Mensah',
      email: 'ama@example.test',
      actorId: 'ama',
    })),
    probeGateway: vi.fn(async () => true),
  };
});

function renderEditor() {
  return renderWithProviders(
    <MemoryRouter initialEntries={['/notifications/templates/template-1']}>
      <ThemeProvider>
        <DateTimeProvider>
          <Routes>
            <Route path="/notifications/templates/:id" element={<TemplateEditorPage />} />
          </Routes>
        </DateTimeProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}

function renderPreview() {
  return renderWithProviders(
    <DateTimeProvider>
      <TemplatePreviewDialog
        open
        templateId="template-1"
        headRevision={4}
        events={[
          {
            id: 'event-1',
            eventNo: 'EVT-2026-001',
            name: 'Sunday Service',
            status: 'active',
            nextOccurrence: '2026-12-06',
          },
        ]}
        onRefreshEvents={async () => []}
        onClose={() => undefined}
      />
    </DateTimeProvider>,
  );
}

beforeEach(() => {
  state.current = detail();
  state.etag = '"etag-4"';
  state.saveCalls = [];
  state.saveError = null;
  state.saveHook = null;
  state.preview = previewWithTriggers();
  state.previewCalls = [];
});

describe('template editor triggers', () => {
  it('adds the Triggers tab and the trigger-kind meta line', async () => {
    renderEditor();
    expect(await screen.findByRole('tab', { name: 'Schedule 4' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('tab', { name: 'Content Variables 19' })).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Triggers 3' })).toBeVisible();
    expect(screen.getByText(/4 slots · 3 triggers/)).toBeVisible();

    const user = userEvent.setup();
    await user.click(screen.getByRole('tab', { name: 'Triggers 3' }));
    const pane = await screen.findByRole('tabpanel', { name: 'Triggers 3' });
    expect(within(pane).getByText('3 trigger kinds · no schedule')).toBeVisible();
    expect(within(pane).getAllByText('Occurrence opened').length).toBeGreaterThan(0);
    expect(within(pane).getAllByText('Sub-activity start').length).toBeGreaterThan(0);
    expect(within(pane).getAllByText('Media live').length).toBeGreaterThan(0);
    expect(
      within(pane).getByRole('button', { name: /^SMS: \{\{mediaTitle\}\}: \{\{mediaUrl\}\}/ }),
    ).toBeVisible();
  });

  it('saves a trigger edit by echoing the whole revision with the If-Match token', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(await screen.findByRole('tab', { name: 'Triggers 3' }));
    const pane = await screen.findByRole('tabpanel', { name: 'Triggers 3' });
    await user.click(
      within(pane).getByRole('button', { name: /^SMS: \{\{mediaTitle\}\}: \{\{mediaUrl\}\}/ }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'Media live · SMS' });
    const body = within(dialog).getByRole('textbox', { name: 'Body' });
    fireEvent.change(body, { target: { value: '{{mediaTitle}} is live: {{mediaUrl}}' } });
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(state.saveCalls).toHaveLength(1));
    const [baseUrl, token, id, payload, ifMatch] = state.saveCalls[0] as [
      string,
      string,
      string,
      Record<string, unknown>,
      string,
    ];
    expect(baseUrl).toBeTruthy();
    expect(token).toBe('dom-lane-session');
    expect(id).toBe('template-1');
    expect(ifMatch).toBe('"etag-4"');
    expect((payload.schedule as unknown[]).length).toBe(4);
    const kinds = (payload.content as { kinds: Record<string, Record<string, unknown>> }).kinds;
    expect(kinds.media_posted?.sms).toEqual({
      bodyText: '{{mediaTitle}} is live: {{mediaUrl}}',
    });
    expect(kinds.media_posted?.email).toBeDefined();
    expect(kinds.media_posted?.whatsapp).toBeDefined();
    expect(kinds.occurrence_opened).toBeDefined();
    // The save advances to the Preview step with the single-kind sample.
    expect(await within(dialog).findByText(/No file is attached on any channel/)).toBeVisible();
    expect(within(dialog).getByRole('button', { name: /^Preview/ })).toHaveAttribute(
      'aria-current',
      'step',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('uses the shared Message / Content / Preview stepper and opens on Content', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(await screen.findByRole('tab', { name: 'Triggers 3' }));
    const pane = await screen.findByRole('tabpanel', { name: 'Triggers 3' });
    await user.click(within(pane).getByRole('button', { name: /^SMS: \{\{mediaTitle\}\}/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Media live · SMS' });
    expect(within(dialog).getByRole('button', { name: /^Content/ })).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(within(dialog).getByRole('button', { name: /^Message/ })).toBeVisible();
    expect(within(dialog).getByRole('button', { name: /^Preview/ })).toBeVisible();
    expect(within(dialog).getByRole('tab', { name: 'SMS', selected: true })).toBeVisible();

    await user.click(within(dialog).getByRole('button', { name: /^Message/ }));
    expect(within(dialog).getByRole('button', { name: /^Message/ })).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(within(dialog).getByDisplayValue('Media live (media_posted)')).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Next' }));
    expect(within(dialog).getByRole('button', { name: /^Content/ })).toHaveAttribute(
      'aria-current',
      'step',
    );

    await user.click(within(dialog).getByRole('button', { name: /^Preview/ }));
    expect(
      await within(dialog).findByText(/media_post_v1 · Order of service · Bible study/),
    ).toBeVisible();
    expect(within(dialog).getByText('Order of service: bit.ly/9c1e4a7b2d')).toBeVisible();
    expect(within(dialog).getByText(/No file is attached on any channel/)).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
  });

  it('refuses {{mediaUrl}} in WhatsApp trigger parameters and keeps Save unavailable', async () => {
    const head = state.current.headRevision;
    const media = head.content.kinds.media_posted as Record<string, unknown>;
    state.current = detail({
      headRevision: {
        ...head,
        content: {
          ...head.content,
          kinds: {
            ...head.content.kinds,
            media_posted: {
              ...media,
              whatsapp: {
                templateName: 'media_post_v1',
                parameterMap: { mediaTitle: 1, subActivityName: 2, mediaUrl: 3 },
              },
            },
          },
        },
      },
    });
    const user = userEvent.setup();
    renderEditor();
    await user.click(await screen.findByRole('tab', { name: 'Triggers 3' }));
    const pane = await screen.findByRole('tabpanel', { name: 'Triggers 3' });
    await user.click(within(pane).getByRole('button', { name: /^WhatsApp: media_post_v1/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Media live · WhatsApp' });
    expect(within(dialog).getByRole('button', { name: /^Content/ })).toHaveAttribute(
      'aria-current',
      'step',
    );
    expect(
      (await within(dialog).findAllByText(/\{\{mediaUrl\}\} is not allowed on WhatsApp/)).length,
    ).toBeGreaterThan(0);
    expect(within(dialog).getByText(/refused — WhatsApp has no URL parameter/)).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Save' })).toBeDisabled();
    expect(state.saveCalls).toHaveLength(0);
  });

  it('surfaces the API refusal in-dialog when the server rejects a trigger save', async () => {
    state.saveError = new ApiError(
      422,
      'mediaUrl is not allowed in WhatsApp parameters; use subActivityName or mediaTitle',
      { code: 'media_url_not_allowed' },
    );
    const user = userEvent.setup();
    renderEditor();
    await user.click(await screen.findByRole('tab', { name: 'Triggers 3' }));
    const pane = await screen.findByRole('tabpanel', { name: 'Triggers 3' });
    await user.click(within(pane).getByRole('button', { name: /^SMS: \{\{mediaTitle\}\}/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Media live · SMS' });
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(
      await within(dialog).findByText('The link parameter is refused on WhatsApp'),
    ).toBeVisible();
    expect(
      within(dialog).getByText(/mediaUrl is not allowed in WhatsApp parameters/),
    ).toBeVisible();
    expect(screen.getByRole('dialog')).toBeVisible();
  });

  it('lists the closed trigger variable group and pages the reference at 20 per page', async () => {
    const user = userEvent.setup();
    renderEditor();
    await user.click(await screen.findByRole('tab', { name: 'Content Variables 19' }));
    const pane = await screen.findByRole('tabpanel', { name: 'Content Variables 19' });
    expect(within(pane).getByText('19 names · 3 groups')).toBeVisible();
    expect(within(pane).getByText('Trigger content · 3 closed')).toBeVisible();
    expect(within(pane).getByText('{{subActivityName}}')).toBeVisible();
    expect(within(pane).getByText('{{mediaTitle}}')).toBeVisible();
    expect(within(pane).getByText('{{mediaUrl}}')).toBeVisible();
    expect(within(pane).getAllByText(/refused on WhatsApp/).length).toBeGreaterThan(0);
    expect(within(pane).getByText('Showing 1–19 of 19 · 20 per page')).toBeVisible();
    expect(within(pane).getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(within(pane).getByRole('button', { name: 'Next' })).toBeDisabled();
  });
});

describe('single-kind trigger preview', () => {
  it('picks one trigger kind at a time and draws its per-channel blocks with the v1 notes', async () => {
    const user = userEvent.setup();
    renderPreview();
    const picker = await screen.findByRole('tablist', { name: 'Trigger kind' });
    expect(within(picker).getByRole('tab', { name: 'Occurrence opened' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(within(picker).getByRole('tab', { name: 'Sub-activity start' })).toBeVisible();
    expect(within(picker).getByRole('tab', { name: 'Media live' })).toBeVisible();
    expect(await screen.findByText('Sunday Service is open')).toBeVisible();
    expect(screen.getByText(/join us at 09:00 in the Auditorium/)).toBeVisible();
    expect(
      screen.getByText('service_opened_v1 · Sunday Service · 6 Dec 2026 · Auditorium'),
    ).toBeVisible();
    expect(screen.getByText(/No file is attached on any channel/)).toBeVisible();

    await user.click(within(picker).getByRole('tab', { name: 'Media live' }));
    expect(await screen.findByText('media_post_v1 · Order of service · Bible study')).toBeVisible();
    expect(screen.getByText('Order of service: bit.ly/9c1e4a7b2d')).toBeVisible();
    expect(screen.queryByText('Sunday Service is open')).toBeNull();
  });
});
