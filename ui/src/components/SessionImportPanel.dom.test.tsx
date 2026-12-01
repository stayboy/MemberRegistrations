import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { dateInZone } from '../format/capture';
import { DateTimeProvider } from '../shell/DateTimeProvider';
import { renderWithProviders } from '../test/render';
import { SessionImportPanel } from './SessionImportPanel';

/** The end-only batch the API answers for a close; `createdAt` is the capture instant it records. */
const ENDED_BATCH = {
  id: 'batch-1',
  kind: 'attendance' as const,
  actor: 'officer-1',
  rowCount: 0,
  checksum: 'sha256:e2e-attendance',
  createdAt: '2026-01-05T10:00:00.000Z',
};

vi.mock('../api/imports', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/imports')>();
  return {
    ...actual,
    getImportFormats: vi.fn(async () => [
      {
        kind: 'attendance',
        filename: 'attendance.xlsx',
        columns: [{ name: 'memberNo', required: true, type: 'text', example: 'M-1001' }],
      },
    ]),
    downloadImportTemplate: vi.fn(),
    postAttendanceImport: vi.fn(async () => ENDED_BATCH),
  };
});

const importsApi = await import('../api/imports');

const occurrence = {
  eventId: 'event-1',
  eventNo: 'EVT-2026-001',
  eventName: 'Sunday Service',
  date: '2026-01-04',
  startTime: '09:00',
  endTime: '11:00',
  timezone: 'UTC',
  sessionStatus: 'held' as const,
  capture: null,
};

/** A session dated today inside a whole-day window, so the state matrix reads it as `live`. */
const liveOccurrence = {
  ...occurrence,
  date: dateInZone(new Date(), 'UTC'),
  startTime: '00:00',
  endTime: '23:59',
};

function renderPanel(target: typeof occurrence) {
  return renderWithProviders(
    <MemoryRouter>
      <DateTimeProvider>
        <SessionImportPanel
          open
          occurrence={target}
          onClose={vi.fn()}
          onImported={vi.fn()}
          onSessionEnded={vi.fn()}
        />
      </DateTimeProvider>
    </MemoryRouter>,
  );
}

describe('SessionImportPanel', () => {
  it('opens on its fixed session and offers no occurrence picker', async () => {
    renderWithProviders(
      <MemoryRouter>
        <DateTimeProvider>
          <SessionImportPanel
            open
            occurrence={occurrence}
            onClose={vi.fn()}
            onImported={vi.fn()}
            onSessionEnded={vi.fn()}
          />
        </DateTimeProvider>
      </MemoryRouter>,
    );

    const dialogs = await screen.findAllByRole('dialog');
    const dialog = dialogs[dialogs.length - 1];
    expect(dialog).toBeVisible();
    // The session the row named, and no picker: the panel is for that occurrence only.
    expect(screen.getAllByText('Sunday Service').length).toBeGreaterThan(0);
    // The picker card itself, not one of its controls: the panel never offers a session choice.
    expect(screen.queryByText('Choose the event session')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Change occurrence' })).toBeNull();
  });

  it('confirms before it ends the session, and Cancel sends nothing', async () => {
    const post = vi.mocked(importsApi.postAttendanceImport);
    post.mockClear();
    renderPanel(liveOccurrence);

    // Scoped by name: a closed Fluent surface stays in the jsdom tree, so the element order of the two
    // dialogs is not a contract and a screen-wide query would find the confirmation's own button.
    const panel = await screen.findByRole('dialog', { name: 'Import attendance' });
    const endButton = () => within(panel).getByRole('button', { name: 'End of session' });

    expect(endButton()).toBeEnabled();
    await userEvent.click(endButton());

    // FR-6f/AC-7a: the close is irreversible, so the click asks first and sends nothing.
    expect(post).not.toHaveBeenCalled();
    const confirm = await screen.findByRole('dialog', { name: 'End this session?' });
    expect(within(confirm).getByText('End this session?')).toBeVisible();
    expect(within(confirm).getByText(/Further captures will be refused/)).toBeVisible();

    // Cancel leaves the panel untouched: no request, no state change, the action still live.
    await userEvent.click(within(confirm).getByRole('button', { name: 'Cancel' }));
    expect(post).not.toHaveBeenCalled();
    expect(screen.getByText('End this session?')).not.toBeVisible();
    expect(endButton()).toBeEnabled();

    await userEvent.click(endButton());
    await userEvent.click(
      within(await screen.findByRole('dialog', { name: 'End this session?' })).getByRole('button', {
        name: 'End of session',
      }),
    );

    // Confirmed once, with the end-only body: no rows, `ended: true`, the session the panel names.
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(expect.anything(), expect.anything(), {
      eventId: 'event-1',
      sessionDate: liveOccurrence.date,
      rows: [],
      ended: true,
    });

    // AC-7a: the panel now reads End of session and offers the action disabled, not removed.
    expect(await within(panel).findByText(/End of session · recorded/)).toBeVisible();
    // A closed Fluent surface keeps tabster's `aria-hidden` on the panel in jsdom, which a role query
    // honours; the element and its `disabled` attribute are what the state matrix actually controls.
    expect(
      within(panel).getByText('End of session', { exact: true }).closest('button'),
    ).toBeDisabled();
  });
  it('shows the import contract, the template and the file limits', async () => {
    const download = vi.mocked(importsApi.downloadImportTemplate);
    download.mockClear();
    renderPanel(occurrence);

    const panel = await screen.findByRole('dialog', { name: 'Import attendance' });

    // FR-34/FR-36a: the expected columns are the API's published contract, not a client guess.
    const columns = await within(panel).findByRole('table', { name: 'Expected import columns' });
    expect(within(columns).getByText('memberNo')).toBeVisible();
    expect(within(columns).getByText('Required')).toBeVisible();
    expect(
      within(panel).getByText('.csv or .xlsx · up to 10,000 rows · 1 MB of serialised JSON'),
    ).toBeVisible();
    expect(within(panel).getByText('Choose a CSV or the Excel template')).toBeVisible();

    // The template is the same contract with an example row; downloading it is the panel's own call.
    await userEvent.click(within(panel).getByRole('button', { name: 'Download Excel template' }));
    expect(download).toHaveBeenCalled();
    expect(download.mock.calls[0]?.[2]).toBe('attendance');
  });

  it('parses the chosen file and commits its rows for the fixed session', async () => {
    const post = vi.mocked(importsApi.postAttendanceImport);
    post.mockClear();
    post.mockResolvedValueOnce({ ...ENDED_BATCH, rowCount: 2, written: 2 });

    renderPanel(occurrence);
    const panel = await screen.findByRole('dialog', { name: 'Import attendance' });

    // A local parse only: choosing the file sends nothing (FR-34).
    // The picker is a hidden input behind a button, so the change is fired on it directly.
    const input = await within(panel).findByTestId('import-file');
    fireEvent.change(input, {
      target: {
        files: [new File(['memberNo\nM-1001\nM-1002\n'], 'attendance.csv', { type: 'text/csv' })],
      },
    });
    expect(await within(panel).findByText(/2 rows parsed · no request/)).toBeVisible();
    expect(post).not.toHaveBeenCalled();

    // The commit is the panel's own attendance write, for the session the row named.
    const commit = within(panel).getByRole('button', { name: 'Import 2 rows' });
    expect(commit).toBeEnabled();
    await userEvent.click(commit);

    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith(expect.anything(), expect.anything(), {
      eventId: 'event-1',
      sessionDate: occurrence.date,
      rows: [
        expect.objectContaining({ memberNo: 'M-1001' }),
        expect.objectContaining({ memberNo: 'M-1002' }),
      ],
    });
  });
});
