import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { SessionProvider } from '../auth/SessionProvider';
import { SESSION_STORAGE_KEY } from '../auth/session';
import { DateTimeProvider } from '../shell/DateTimeProvider';
import { ThemeProvider } from '../theme/ThemeProvider';
import { AssistantProvider } from '../assistant/AssistantProvider';
import { AssistantHandoffProvider } from '../assistant/handoff';
import { PageContextProvider } from '../assistant/page-context';

/**
 * Every component in this app is mounted under a session and a query cache, so a
 * DOM test that renders a bare element does not test the app — it tests whether the
 * component happens to use neither. One helper, used everywhere, is what makes the
 * DOM lane worth having.
 */
export interface RenderWithProvidersOptions {
  /** Seed a usable session in storage; defaults to true. */
  readonly signedIn?: boolean;
  /** A client the test owns, so it can invalidate a query or read the cache. */
  readonly client?: QueryClient;
}

export function seedSession(expiresInMinutes = 15): void {
  const expiresAt = new Date(Date.now() + expiresInMinutes * 60_000).toISOString();
  window.sessionStorage.setItem(
    SESSION_STORAGE_KEY,
    JSON.stringify({ token: 'dom-lane-session', expiresAt }),
  );
}

/** A fresh cache per test: no query result can leak between them. */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

export function renderWithProviders(
  ui: ReactElement,
  { signedIn = true, client = createTestQueryClient() }: RenderWithProvidersOptions = {},
): RenderResult {
  if (signedIn) seedSession();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <SessionProvider>{children}</SessionProvider>
    </QueryClientProvider>
  );
  return render(ui, { wrapper });
}

/** The optional assistant wrapper for a DOM test, without changing existing call sites. */
export interface RenderWithAssistantOptions extends RenderWithProvidersOptions {
  readonly route?: string;
  readonly sidebarOrder?: Readonly<Record<string, readonly string[]>>;
}

/**
 * Mounts a component under the assistant's shell providers and an in-memory
 * router, so a block or the panel can call `useLocation`, `useNavigate`, the
 * session and the query cache exactly as it does inside `AppShell`.
 */
export function renderWithAssistant(
  ui: ReactElement,
  {
    signedIn = true,
    client = createTestQueryClient(),
    route = '/members',
    sidebarOrder,
  }: RenderWithAssistantOptions = {},
): RenderResult {
  if (signedIn) seedSession();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <SessionProvider>
        <ThemeProvider>
          <DateTimeProvider>
            <MemoryRouter initialEntries={[route]}>
              <PageContextProvider>
                <AssistantHandoffProvider>
                  <AssistantProvider enabled sidebarOrder={sidebarOrder}>
                    {children}
                  </AssistantProvider>
                </AssistantHandoffProvider>
              </PageContextProvider>
            </MemoryRouter>
          </DateTimeProvider>
        </ThemeProvider>
      </SessionProvider>
    </QueryClientProvider>
  );
  return render(ui, { wrapper });
}
