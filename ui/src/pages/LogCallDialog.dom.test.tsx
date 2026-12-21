import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DateTimeProvider } from '../shell/DateTimeProvider';
import { ThemeProvider } from '../theme/ThemeProvider';
import { renderWithProviders } from '../test/render';
import { LogCallDialog } from './LogCallDialog';

const logCallMock = vi.fn(async (..._args: unknown[]) => ({
  id: 'call-1',
  assignmentId: 'assignment-1',
  calledOn: '2026-01-05',
  outcome: 'reached',
  stillInChurch: 'yes',
  feedback: 'Encouraged',
  issue: null,
  recordedBy: 'officer-1',
  createdAt: '2026-01-05T12:00:00.000Z',
}));

vi.mock('../api/shepherding', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/shepherding')>();
  return {
    ...actual,
    logCall: (...args: Parameters<typeof actual.logCall>) => logCallMock(...args),
  };
});

/** The assistant's guided answers mount the owning dialog directly (decision 19). */
describe('LogCallDialog prefill', () => {
  it('merges the optional initial answers and submits the owning dialog body', async () => {
    const user = userEvent.setup();
    const onLogged = vi.fn();
    const onClose = vi.fn();

    renderWithProviders(
      <ThemeProvider>
        <DateTimeProvider>
          <LogCallDialog
            assignmentId="assignment-1"
            memberName="Ama Mensah (Female, 41y)"
            assignedOn="2026-01-01"
            initial={{
              calledOn: '2026-01-05',
              outcome: 'reached',
              stillInChurch: 'yes',
              feedback: 'Encouraged',
            }}
            onClose={onClose}
            onLogged={onLogged}
          />
        </DateTimeProvider>
      </ThemeProvider>,
    );

    expect(screen.getByLabelText('Called on')).toHaveValue('2026-01-05');
    expect(screen.getByText('Reached')).toBeVisible();
    expect(screen.getByLabelText('Feedback')).toHaveValue('Encouraged');

    await user.click(screen.getByRole('button', { name: 'Log call' }));
    await waitFor(() => expect(logCallMock).toHaveBeenCalledTimes(1));
    expect(logCallMock.mock.calls[0]?.slice(0, 3)).toEqual([
      expect.any(String),
      expect.any(String),
      'assignment-1',
    ]);
    expect(logCallMock.mock.calls[0]?.[3]).toMatchObject({
      calledOn: '2026-01-05',
      outcome: 'reached',
      stillInChurch: 'yes',
      feedback: 'Encouraged',
    });
    await waitFor(() => expect(onLogged).toHaveBeenCalled());
    expect(onClose).toHaveBeenCalled();
  });
});
