import { screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from './AppShell';
import { DateTimeProvider } from './DateTimeProvider';
import { ThemeProvider } from '../theme/ThemeProvider';
import { renderWithProviders } from '../test/render';

/** AC-1/AC-21: the shell mounts the assistant only behind the build flag, and never on Connect. */
function renderShell(route: string): void {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: <AppShell />,
        children: [
          { path: 'members', element: <div>Members page</div> },
          { path: 'connect', element: <div>Connect page</div> },
        ],
      },
    ],
    { initialEntries: [route] },
  );
  renderWithProviders(
    <ThemeProvider>
      <DateTimeProvider>
        <RouterProvider router={router} />
      </DateTimeProvider>
    </ThemeProvider>,
  );
}

beforeEach(() => {
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('the assistant shell gate', () => {
  it('renders nothing assistant-shaped when the flag is off and issues no request', async () => {
    vi.stubEnv('VITE_ASSISTANT', 'false');
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderShell('/members');

    expect(await screen.findByText('Members page')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Open Assistant' })).not.toBeInTheDocument();
    expect(screen.queryByText('Suggested Workflows')).not.toBeInTheDocument();
    const assistantCalls = fetchMock.mock.calls.filter(([input]) =>
      String(input).includes('/assistant'),
    );
    expect(assistantCalls).toHaveLength(0);
  });

  it('renders the launcher and the sidebar block when the flag is on', async () => {
    vi.stubEnv('VITE_ASSISTANT', 'true');
    renderShell('/members');

    expect(await screen.findByRole('button', { name: 'Open Assistant' })).toBeVisible();
    expect(screen.getByRole('region', { name: 'Assistant' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Find a Member' })).toBeVisible();
  });

  it('is absent on the session-less Connect page even with the flag on', async () => {
    vi.stubEnv('VITE_ASSISTANT', 'true');
    renderShell('/connect');

    expect(await screen.findByText('Connect page')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Open Assistant' })).not.toBeInTheDocument();
    expect(screen.queryByText('Suggested Workflows')).not.toBeInTheDocument();
  });
});
