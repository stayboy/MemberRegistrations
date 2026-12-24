import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type {
  NotificationTemplateContent,
  NotificationTemplateDetail,
  NotificationTemplateEvent,
  NotificationTemplatePreview,
  NotificationTemplateScheduleSlot,
} from '../../api/notification-templates';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { renderWithProviders } from '../../test/render';
import {
  SlotWizardDialog,
  type SlotWizardFullPreview,
  type SlotWizardStoredPreview,
} from './SlotWizardDialog';
import { TemplatePreviewDialog } from './TemplatePreviewDialog';

/**
 * The wizard's **Full preview** door (FR-78, AC-111): the wizard hands the page
 * dialog the pair the officer was looking at and closes; the dialog owns the
 * fallback to the first channel the slot carries, and its caption.
 *
 * This is the seam the two components share, so it is tested where it lives - a
 * callback alone would pass while the caption could never render.
 */

const SCHEDULE: readonly NotificationTemplateScheduleSlot[] = [
  { slotId: 'slot_reminder_1', kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
];

const CONTENT: NotificationTemplateContent = {
  kinds: { reminder: { sms: { bodyText: 'A reminder.' } } },
};

const EVENTS: readonly NotificationTemplateEvent[] = [
  {
    id: 'event-1',
    eventNo: 'EVT-2026-001',
    name: 'Sunday Service',
    status: 'active',
    nextOccurrence: '2026-01-04',
  },
];

const HEAD = { revision: 3, updatedAt: '2026-12-05T10:20:00.000Z' };
const SAVED = { revision: 4, updatedAt: '2026-12-15T10:00:00.000Z' };

function detailAt(identity: { revision: number; updatedAt: string }): NotificationTemplateDetail {
  const revision = {
    revision: identity.revision,
    state: 'draft' as const,
    scope: { include: [], exclude: [] },
    schedule: SCHEDULE,
    content: CONTENT,
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: identity.updatedAt,
    publishedBy: null,
    publishedAt: null,
    publishSummary: null,
    publishReason: null,
    frozenAt: null,
  };
  return {
    id: 'template-1',
    name: 'Sunday reminder',
    description: 'Sunday service run-up',
    archivedAt: null,
    archivedBy: null,
    createdBy: 'officer_ada',
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedBy: 'officer_ada',
    updatedAt: identity.updatedAt,
    revisionCount: identity.revision,
    headRevision: revision,
    readyRevision: null,
    revisions: [revision],
  };
}

/** The stored revision's read: the slot carries Email and SMS, never WhatsApp. */
const STORED: SlotWizardStoredPreview = {
  preview: {
    revision: 4,
    sampleEventId: 'event-1',
    sampleEventTimezone: 'Africa/Lagos',
    slots: [
      { slotId: 'slot_reminder_1', resolvedAt: '2026-01-04T09:00:00.000Z', occurrenceCount: 1 },
    ],
    blocks: [
      {
        slotId: 'slot_reminder_1',
        kind: 'reminder',
        anchor: 'occurrence_start',
        offsetMinutes: -1440,
        channel: 'email',
        subject: 'A reminder',
        body: 'The stored email body.',
        screens: [],
        headerMediaUrl: null,
        html: '<p>The stored email body.</p>',
        templateName: null,
      },
      {
        slotId: 'slot_reminder_1',
        kind: 'reminder',
        anchor: 'occurrence_start',
        offsetMinutes: -1440,
        channel: 'sms',
        subject: null,
        body: 'The stored SMS body.',
        screens: [],
        headerMediaUrl: null,
        html: null,
        templateName: null,
      },
    ],
    counts: { audience: 120, email: 64, whatsapp: 88, sms: 120, ussd: 118 },
    smsSegmentRange: { min: 1, max: 2 },
  },
  sampleName: 'Sunday Service · Jan 4, 2026',
};

/** The page dialog's own read of the same slot: Email and SMS, no WhatsApp. */
const PAGE_READ: NotificationTemplatePreview = STORED.preview;

vi.mock('../../api/gateway', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/gateway')>();
  return {
    ...actual,
    fetchMe: vi.fn(async () => ({
      id: 'officer-1',
      name: 'Efua Boateng',
      email: 'efua@example.test',
      actorId: 'efua',
    })),
    probeGateway: vi.fn(async () => true),
  };
});

vi.mock('../../api/notification-templates', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-templates')>();
  return {
    ...actual,
    previewNotificationTemplate: vi.fn(async () => PAGE_READ),
  };
});

function DoorHarness() {
  const [fullPreview, setFullPreview] = useState<SlotWizardFullPreview | null>(null);
  const [head, setHead] = useState(HEAD);

  if (fullPreview) {
    return (
      <DateTimeProvider>
        <TemplatePreviewDialog
          open
          templateId="template-1"
          headRevision={head.revision}
          events={EVENTS}
          initialSlotId={fullPreview.slotId}
          initialChannel={fullPreview.channel}
          focusSlotId={fullPreview.slotId}
          onRefreshEvents={async () => EVENTS}
          onClose={() => setFullPreview(null)}
        />
      </DateTimeProvider>
    );
  }

  return (
    <DateTimeProvider>
      <SlotWizardDialog
        open
        target={{ slotId: 'slot_reminder_1', channel: 'whatsapp' }}
        schedule={SCHEDULE}
        content={CONTENT}
        defaults={{
          churchName: 'Grace Chapel',
          whatsappTemplates: {},
          slots: [],
          smsConfirmThreshold: 250,
          smsMaxSegments: 3,
        }}
        resolvedText="resolves 2026-01-04 09:00 for Sunday Service"
        openedFrom="opened from the WhatsApp line"
        initialStep="content"
        storedHead={head}
        onSave={async () => {
          const saved = detailAt(SAVED);
          setHead(SAVED);
          return saved;
        }}
        loadPreview={async () => STORED}
        onFullPreview={setFullPreview}
        onReload={async () => undefined}
        onClose={() => undefined}
      />
    </DateTimeProvider>
  );
}

describe('the Full preview door', () => {
  it('closes the wizard onto the page dialog, which falls back and captions', async () => {
    const user = userEvent.setup();
    renderWithProviders(<DoorHarness />);

    await user.click(screen.getByRole('button', { name: 'Save and preview' }));
    await screen.findByText('This slot carries no WhatsApp block.');

    await user.click(screen.getByRole('button', { name: 'Full preview' }));

    // The wizard is gone and the page dialog is open on the same slot.
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Full preview' })).toBeNull());
    // WhatsApp is not carried, so the dialog falls to the first it does carry -
    // and says so in its own caption.
    expect(await screen.findByText('This slot carries no WhatsApp - showing Email.')).toBeVisible();
    expect(screen.getByRole('tab', { name: 'Email' })).toHaveAttribute('aria-selected', 'true');
  });
});
