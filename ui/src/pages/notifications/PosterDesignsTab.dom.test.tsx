import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../api/errors';
import type { NotificationPlan } from '../../api/notification-plans';
import { DEFAULT_DATE_TIME_PREFERENCE, formatInstant } from '../../format/datetime';
import { DateTimeProvider } from '../../shell/DateTimeProvider';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { renderWithProviders } from '../../test/render';
import { PosterDesignsTab } from './PosterDesignsTab';

/**
 * The Poster designs tab (AC-92, states 62-64): the default panel beside the
 * slot grid, the per-slot inherit checkbox and poster verbs, and the transitions
 * - untick confirms only under a default, a tick is a DELETE, an upload never
 * confirms, and only a removal that re-points future sends asks first.
 */
const state = vi.hoisted(() => ({
  reach: 2,
  reachFails: false,
  noneCalls: [] as string[],
  deleteCalls: [] as string[],
  uploadCalls: [] as { key: string; name: string; type: string }[],
  uploadFails: false,
  onChanged: vi.fn(async () => undefined),
}));

vi.mock('../../api/notification-plan-tabs', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notification-plan-tabs')>();
  return {
    ...actual,
    getPlanDesignReach: vi.fn(async () => {
      if (state.reachFails) throw new Error('The reach read failed');
      return { futureSendCount: state.reach };
    }),
    markPlanDesignNone: vi.fn(async (_base, _token, _eventId, key: string) => {
      state.noneCalls.push(key);
      return { revision: 5 };
    }),
    removePlanDesign: vi.fn(async (_base, _token, _eventId, key: string) => {
      state.deleteCalls.push(key);
      return { revision: 5 };
    }),
    uploadPlanDesign: vi.fn(async (_base, _token, _eventId, key: string, file: File) => {
      state.uploadCalls.push({ key, name: file.name, type: file.type });
      if (state.uploadFails) {
        throw new ApiError(422, 'The design is animated; upload a still image', {
          status: 422,
          code: 'unsupported_flier',
        });
      }
      return { revision: 5 };
    }),
  };
});

function plan(overrides: Partial<NotificationPlan> = {}): NotificationPlan {
  return {
    planId: 'plan-1',
    eventId: 'event-1',
    revision: 4,
    status: 'in_force',
    template: {
      id: 'template-1',
      revision: 7,
      name: 'Sunday announcement',
      description: 'The announcement.',
    },
    matchingTemplates: [],
    coverage: 'covered',
    coverageReason: null,
    newerReadyRevision: null,
    acknowledgement: null,
    slots: [
      {
        slotId: 'slot-announce',
        kind: 'announce',
        anchor: 'revision',
        offsetMinutes: 0,
        sortOrder: 0,
        positionInKind: 1,
        kindCount: 1,
        designKey: 'announce-1',
        designResolution: 'own',
      },
      {
        slotId: 'slot-reminder',
        kind: 'reminder',
        anchor: 'occurrence_start',
        offsetMinutes: -1440,
        sortOrder: 1,
        positionInKind: 1,
        kindCount: 1,
        designKey: 'reminder-1',
        designResolution: 'plan_default',
      },
      {
        slotId: 'slot-starts',
        kind: 'starts',
        anchor: 'occurrence_start',
        offsetMinutes: -30,
        sortOrder: 2,
        positionInKind: 1,
        kindCount: 1,
        designKey: 'starts-1',
        designResolution: 'explicit_none',
      },
    ],
    instances: [],
    designSets: [
      {
        revision: 4,
        designs: [
          {
            key: 'default',
            state: 'design',
            contentType: 'image/webp',
            byteSize: 421888,
            sha256: 'a'.repeat(64),
            url: '/fliers/default-token',
            uploadedAt: '2026-12-01T10:00:00.000Z',
          },
          {
            key: 'announce-1',
            state: 'design',
            contentType: 'image/png',
            byteSize: 90112,
            sha256: 'b'.repeat(64),
            url: '/fliers/announce-token',
            uploadedAt: '2026-12-01T10:05:00.000Z',
          },
          { key: 'starts-1', state: 'explicit_none' },
        ],
      },
    ],
    revisions: [],
    ...overrides,
  };
}

function renderTab(withPlan: NotificationPlan = plan()): void {
  renderWithProviders(
    <ThemeProvider>
      <DateTimeProvider>
        <PosterDesignsTab eventId="event-1" plan={withPlan} onChanged={state.onChanged} />
      </DateTimeProvider>
    </ThemeProvider>,
  );
}

describe('PosterDesignsTab', () => {
  beforeEach(() => {
    state.reach = 2;
    state.reachFails = false;
    state.noneCalls = [];
    state.deleteCalls = [];
    state.uploadCalls = [];
    state.uploadFails = false;
    state.onChanged.mockClear();
  });

  it('draws the grid and the default panel with the three resolutions', async () => {
    renderTab();

    expect(
      await screen.findByText('3 slots · 1 own · 1 inheriting · 1 without a poster'),
    ).toBeInTheDocument();
    expect(screen.getByText('Default poster')).toBeInTheDocument();
    expect(screen.getByText('1 slot inherits it')).toBeInTheDocument();
    expect(
      screen.getByText(
        `WebP · 412 KB · ${formatInstant('2026-12-01T10:00:00.000Z', DEFAULT_DATE_TIME_PREFERENCE)}`,
      ),
    ).toBeInTheDocument();

    // Own: unticked and disabled; inheriting: ticked; marker: unticked, enabled.
    const boxes = screen.getAllByRole('checkbox', { name: /Inherit the default poster/ });
    expect(boxes[0]).not.toBeChecked();
    expect(boxes[0]).toBeDisabled();
    expect(boxes[1]).toBeChecked();
    expect(boxes[1]).toBeEnabled();
    expect(boxes[2]).not.toBeChecked();
    expect(boxes[2]).toBeEnabled();

    // A poster button per row, and the default panel's own Replace.
    expect(screen.getAllByRole('button', { name: /Upload a poster/ })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: /Replace poster/ })).toHaveLength(2);
    expect(screen.getByLabelText('Starts poster: no poster, text only')).toBeInTheDocument();
  });

  it('unticking under a default confirms against the reach, and cancelling writes nothing', async () => {
    renderTab();
    const boxes = await screen.findAllByRole('checkbox', { name: /Inherit the default poster/ });
    await userEvent.click(boxes[1]!);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Send Reminder without a poster?')).toBeInTheDocument();
    expect(within(dialog).getByText('Up to 2 future sends re-point.')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(state.noneCalls).toHaveLength(0);

    await userEvent.click(boxes[1]!);
    const confirmed = await screen.findByRole('dialog');
    await userEvent.click(within(confirmed).getByRole('button', { name: 'Send without a poster' }));
    await waitFor(() => {
      expect(state.noneCalls).toEqual(['reminder-1']);
    });
  });

  it('ticking a marker returns the slot to inheritance with a DELETE, never a confirm', async () => {
    renderTab();
    const boxes = await screen.findAllByRole('checkbox', { name: /Inherit the default poster/ });
    await userEvent.click(boxes[2]!);

    await waitFor(() => {
      expect(state.deleteCalls).toEqual(['starts-1']);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(state.onChanged).toHaveBeenCalled();
  });

  it('uploads a replacement for an own poster with the file as the body', async () => {
    renderTab();
    const replace = (await screen.findAllByRole('button', { name: /Replace poster/ }))[0]!;
    await userEvent.click(replace);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText("Replace Announce's poster")).toBeInTheDocument();
    expect(within(dialog).getByText('Announce holds its own poster.')).toBeInTheDocument();

    const file = new File(['png-bytes'], 'poster.png', { type: 'image/png' });
    fireEvent.change(within(dialog).getByLabelText('Poster file'), { target: { files: [file] } });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Upload poster' }));

    await waitFor(() => {
      expect(state.uploadCalls).toEqual([
        { key: 'announce-1', name: 'poster.png', type: 'image/png' },
      ]);
    });
    expect(await screen.findByText('Revision r5 is in force.')).toBeInTheDocument();
    expect(state.onChanged).toHaveBeenCalled();
  });

  it('removes an own poster without a confirm when the reach is zero', async () => {
    state.reach = 0;
    renderTab();
    const links = await screen.findAllByRole('button', { name: /Remove poster/ });
    // The first Remove is the own row's; the default panel's is the second.
    await userEvent.click(links[0]!);
    await waitFor(() => {
      expect(state.noneCalls).toEqual(['announce-1']);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('confirms an own poster’s removal when it re-points future sends', async () => {
    renderTab();
    const links = await screen.findAllByRole('button', { name: /Remove poster/ });
    await userEvent.click(links[0]!);
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Announce · remove its poster?')).toBeInTheDocument();
    // The marker is what the removal writes: the slot sends without a poster,
    // not inheriting the default.
    expect(
      within(dialog).getByText(
        'The slot stops sending its own poster and sends without one on every date; the marker keeps it from inheriting the default.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: /Remove poster/ }));
    await waitFor(() => {
      expect(state.noneCalls).toEqual(['announce-1']);
    });
  });

  it('unticking with no default writes the marker at once, with no confirm', async () => {
    renderTab(
      plan({
        designSets: [
          {
            revision: 4,
            designs: [
              {
                key: 'announce-1',
                state: 'design',
                contentType: 'image/png',
                byteSize: 90112,
                sha256: 'b'.repeat(64),
                url: '/fliers/announce-token',
              },
              { key: 'starts-1', state: 'explicit_none' },
            ],
          },
        ],
        slots: [
          ...plan().slots.slice(0, 1),
          {
            slotId: 'slot-reminder',
            kind: 'reminder',
            anchor: 'occurrence_start',
            offsetMinutes: -1440,
            sortOrder: 1,
            positionInKind: 1,
            kindCount: 1,
            designKey: 'reminder-1',
            designResolution: 'text_only',
          },
          plan().slots[2]!,
        ],
      }),
    );
    const boxes = await screen.findAllByRole('checkbox', { name: /Inherit the default poster/ });
    // No default exists, so the reminder's key holds no entry: it starts ticked.
    expect(boxes[1]).toBeChecked();
    await userEvent.click(boxes[1]!);

    await waitFor(() => {
      expect(state.noneCalls).toEqual(['reminder-1']);
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('surfaces a reach-read failure and writes nothing', async () => {
    state.reachFails = true;
    renderTab();
    const links = await screen.findAllByRole('button', { name: /Remove poster/ });
    await userEvent.click(links[0]!);

    expect(await screen.findByText(/The reach could not be read/)).toBeInTheDocument();
    expect(state.noneCalls).toHaveLength(0);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('confirms the default’s removal naming its inheriting slots', async () => {
    state.reach = 3;
    renderTab();
    const links = await screen.findAllByRole('button', { name: /Remove poster/ });
    await userEvent.click(links[1]!);

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Remove the default poster?')).toBeInTheDocument();
    expect(within(dialog).getByText('The slots that inherit it: Reminder.')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: /Remove poster/ }));
    await waitFor(() => {
      expect(state.deleteCalls).toEqual(['default']);
    });
  });

  it('stages a dropped file through the same checks as Browse…', async () => {
    renderTab();
    const panel = await screen.findByRole('region', { name: 'Poster designs' });
    await userEvent.click(within(panel).getAllByRole('button', { name: /Upload a poster/ })[0]!);
    const dialog = await screen.findByRole('dialog');

    const dropZone = within(dialog).getByText('Drag a poster here, or choose a file');
    const file = new File(['png-bytes'], 'dropped.png', { type: 'image/png' });
    fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });

    expect(await within(dialog).findByText('dropped.png')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Upload poster' })).toBeEnabled();

    // A refused type takes the same staging path and refusal grammar.
    fireEvent.drop(dropZone, {
      dataTransfer: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] },
    });
    expect(
      await within(dialog).findByText('Choose a WebP, JPEG or PNG image.'),
    ).toBeInTheDocument();
  });

  it('marks a refused upload: the bar, the refused row, nothing written, the verb disabled', async () => {
    state.uploadFails = true;
    renderTab();
    const replace = (await screen.findAllByRole('button', { name: /Replace poster/ }))[0]!;
    await userEvent.click(replace);
    const dialog = await screen.findByRole('dialog');

    const file = new File(['gif-bytes'], 'motion.webp', { type: 'image/webp' });
    fireEvent.change(within(dialog).getByLabelText('Poster file'), { target: { files: [file] } });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Upload poster' }));

    expect(
      await within(dialog).findByText('Animated file refused. Pick a still image.'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('refused')).toBeInTheDocument();
    expect(
      within(dialog).getByText(/Nothing written — plan revision r4 stands/),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Upload poster' })).toBeDisabled();
    expect(state.onChanged).not.toHaveBeenCalled();
  });

  it('reads the empty default panel and opens its upload', async () => {
    renderTab(
      plan({
        designSets: [
          {
            revision: 4,
            designs: [
              {
                key: 'announce-1',
                state: 'design',
                contentType: 'image/png',
                byteSize: 90112,
                sha256: 'b'.repeat(64),
                url: '/fliers/announce-token',
              },
              { key: 'starts-1', state: 'explicit_none' },
            ],
          },
        ],
        slots: plan().slots,
      }),
    );

    expect(
      await screen.findByText(
        'No default poster yet — a slot that inherits sends without one until you upload it.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Upload a default poster' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Upload a default poster')).toBeInTheDocument();
  });

  it('shows no controls when nothing is in force', async () => {
    renderTab(plan({ status: 'cancelled', coverage: null, planId: 'plan-1' }));
    expect(await screen.findByText('The plan must be revised first')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /poster/i })).not.toBeInTheDocument();
  });
});
