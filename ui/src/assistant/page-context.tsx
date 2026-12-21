import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AssistantPageContext, AssistantSurfaceOpeners, PublishedPageContext } from './types';

interface PageContextStore {
  published: PublishedPageContext | null;
  setPublished(value: PublishedPageContext | null): void;
}

const PageContextStoreContext = createContext<PageContextStore | null>(null);

/**
 * The shell-level store a page publishes its typed minimal context into
 * (decision 13). The store clears on unmount and on a path/member change, so a
 * stale record never feeds the selector.
 */
export function PageContextProvider({ children }: { children: ReactNode }) {
  const [published, setPublished] = useState<PublishedPageContext | null>(null);
  const store = useMemo<PageContextStore>(() => ({ published, setPublished }), [published]);
  return (
    <PageContextStoreContext.Provider value={store}>{children}</PageContextStoreContext.Provider>
  );
}

export function usePagePublishedContext(): PublishedPageContext | null {
  return useContext(PageContextStoreContext)?.published ?? null;
}

/**
 * Publishes a page's context and the openers for the dialogs it owns. The
 * effect is keyed on the context's values, so a StrictMode double mount
 * publishes, clears and re-publishes idempotently; unmounting clears it.
 */
export function usePublishPageContext(
  context: AssistantPageContext | null,
  openers: AssistantSurfaceOpeners,
): void {
  const store = useContext(PageContextStoreContext);
  const setPublished = store?.setPublished;
  const openersRef = useRef(openers);

  useEffect(() => {
    openersRef.current = openers;
  });

  const key = context
    ? [
        context.routePattern,
        context.memberNo ?? '',
        context.displayLabel ?? '',
        context.verification ?? 'null',
        String(context.archived),
        String(context.hasUnprovenContact),
        String(context.confirmed),
      ].join('|')
    : '';

  useEffect(() => {
    if (!setPublished) return undefined;
    if (!context) {
      setPublished(null);
      return undefined;
    }
    setPublished({ context, openers: openersRef.current });
    return () => {
      setPublished(null);
    };
    // `key` is the value signature; `context` is read from this render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, setPublished]);
}
