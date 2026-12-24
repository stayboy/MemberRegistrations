import { useQuery } from '@tanstack/react-query';
import { getOccurrenceOpen } from '../api/occurrence-media';
import { useSession } from '../auth/SessionProvider';

/**
 * The occurrence's opened facts (`GET …/occurrences/:id/open`). One cache entry
 * per occurrence is shared by the row's marker and its opening dialogs, so the
 * menu, the marker and the dialog cannot disagree about whether an opening was
 * recorded.
 */
export function useOccurrenceOpenState(eventId: string, occurrenceId: string, enabled = true) {
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';
  return useQuery({
    queryKey: ['occurrence-open', baseUrl, eventId, occurrenceId],
    queryFn: ({ signal }) => getOccurrenceOpen(baseUrl, token, eventId, occurrenceId, signal),
    enabled: enabled && Boolean(token) && Boolean(eventId) && Boolean(occurrenceId),
    retry: false,
  });
}
