import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

/**
 * The in-memory handoff between a guided flow and the owning surface (AC-23).
 * Nothing about it is persisted: no URL, no `location.state`, no storage.
 *
 * `peek` deliberately does not consume the record: React StrictMode mounts the
 * owning page twice, and both mounts must see the same prefill. The record is
 * cleared by `consume` after a successful create, or by `clear` when the flow
 * is cancelled.
 */
export interface AssistantHandoff {
  readonly token: string;
  readonly capabilityId: string;
  readonly values: Readonly<Record<string, string>>;
}

export interface AssistantHandoffApi {
  begin(capabilityId: string, values: Readonly<Record<string, string>>): string;
  peek(capabilityId: string): AssistantHandoff | null;
  consume(token: string): void;
  clear(): void;
  /** The live record, so a consumer re-renders when a provider begins one. */
  readonly current: AssistantHandoff | null;
}

const EMPTY_HANDOFF: AssistantHandoffApi = {
  begin: () => '',
  peek: () => null,
  consume: () => undefined,
  clear: () => undefined,
  current: null,
};

const AssistantHandoffContext = createContext<AssistantHandoffApi | null>(null);

let handoffSeq = 0;

export function AssistantHandoffProvider({
  children,
  initial,
}: {
  children: ReactNode;
  /** A record that already exists when the provider mounts (a test seam). */
  initial?: AssistantHandoff | null;
}) {
  const [handoff, setHandoff] = useState<AssistantHandoff | null>(initial ?? null);
  // A ref mirrors the value for an async opener that closes over it.
  const current = useRef<AssistantHandoff | null>(initial ?? null);

  const begin = useCallback((capabilityId: string, values: Readonly<Record<string, string>>) => {
    handoffSeq += 1;
    const token = `handoff-${handoffSeq}`;
    const next: AssistantHandoff = { token, capabilityId, values };
    current.current = next;
    setHandoff(next);
    return token;
  }, []);

  const peek = useCallback((capabilityId: string) => {
    const value = current.current;
    return value?.capabilityId === capabilityId ? value : null;
  }, []);

  const consume = useCallback((token: string) => {
    if (current.current?.token !== token) return;
    current.current = null;
    setHandoff(null);
  }, []);

  const clear = useCallback(() => {
    current.current = null;
    setHandoff(null);
  }, []);

  const api = useMemo<AssistantHandoffApi>(
    () => ({ begin, peek, consume, clear, current: handoff }),
    [begin, peek, consume, clear, handoff],
  );

  return (
    <AssistantHandoffContext.Provider value={api}>{children}</AssistantHandoffContext.Provider>
  );
}

/** A no-op handoff outside the provider (a page test or the flag-off shell). */
export function useAssistantHandoff(): AssistantHandoffApi {
  return useContext(AssistantHandoffContext) ?? EMPTY_HANDOFF;
}
