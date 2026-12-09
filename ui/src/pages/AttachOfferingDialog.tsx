import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Dropdown,
  Field,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Option,
  Spinner,
  Text,
} from '@fluentui/react-components';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError, isUnauthorized, problemCode } from '../api/errors';
import { attachOffering, listOfferings, type OfferingDefinitionItem } from '../api/offerings';
import { useSession } from '../auth/SessionProvider';
import { utcToday } from '../format/member-form';
import { offeringKindLabel } from '../format/offerings';
import { writeFailure, type WriteFailure } from '../format/write-errors';
import { useDateTimeFormat } from '../shell/DateTimeProvider';
import { useEventStyles } from './events-styles';

export interface AttachOfferingDialogProps {
  readonly eventId: string;
  /** The ids the event already carries; their definitions are not offered. */
  readonly attachedOfferingIds: readonly string[];
  readonly onClose: () => void;
  /** `201`: the page closes this dialog and refreshes the event read. */
  readonly onAttached: () => void;
  /**
   * A `409` refuses the attachment (`offering_already_attached` or
   * `event_not_active`): the page closes this dialog, refreshes the read and
   * shows the reason in the panel's MessageBar (FR-39).
   */
  readonly onRefused: (failure: WriteFailure) => void;
}

/**
 * The definition's display name (spec, Attachment/Name): the catalogue has no
 * event to compose `${event.name} · ${kindLabel}` against, so an unnamed
 * definition falls back to its **kind label**, never its purpose.
 */
function definitionName(definition: OfferingDefinitionItem): string {
  const name = definition.terms.name?.trim();
  return name || offeringKindLabel(definition.terms.kind);
}

/** The option line: `name · Kind · Currency · vN`, never an amount (FR-39). */
function optionLabel(
  definition: OfferingDefinitionItem,
  endedOn: string | null,
  formatDate: (value: string) => string,
): string {
  const base = `${definitionName(definition)} · ${offeringKindLabel(
    definition.terms.kind,
  )} · ${definition.terms.currency} · v${definition.terms.version}`;
  return endedOn ? `${base} · Terms ended ${formatDate(endedOn)}` : base;
}

/**
 * Call site: EventDetailPage's **Active offerings** panel (FR-39). One
 * `GET /v1/offerings` reads the definition catalogue once; the options are the
 * definitions this event does not already carry. A definition whose terms have
 * ended is shown disabled with the date, and the body sends no `availableUntil`
 * - attaching takes the current terms as they stand. There is no create verb:
 * the catalogue is defined on the Offerings landing.
 */
export function AttachOfferingDialog({
  eventId,
  attachedOfferingIds,
  onClose,
  onAttached,
  onRefused,
}: AttachOfferingDialogProps) {
  const styles = useEventStyles();
  const { baseUrl, session, signOut } = useSession();
  const { formatDate } = useDateTimeFormat();
  const token = session?.token ?? '';
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [failure, setFailure] = useState<WriteFailure | null>(null);

  const catalogue = useQuery({
    queryKey: ['offerings', baseUrl, 'catalogue'],
    queryFn: ({ signal }) => listOfferings(baseUrl, token, signal),
    enabled: Boolean(token),
  });

  const mutation = useMutation({
    mutationFn: (offeringId: string) => attachOffering(baseUrl, token, eventId, offeringId),
  });

  const attached = new Set(attachedOfferingIds);
  const definitions = catalogue.data ?? [];
  const options = definitions.filter((definition) => !attached.has(definition.id));
  const today = utcToday();
  const endedOn = (definition: OfferingDefinitionItem): string | null => {
    const date = definition.terms.availableUntil?.trim();
    return date && date < today ? date : null;
  };
  const selected = options.find((definition) => definition.id === selectedId) ?? null;

  function submit(): void {
    if (!selected || mutation.isPending) return;
    setFailure(null);
    mutation.mutate(selected.id, {
      onSuccess: () => onAttached(),
      onError: (error: unknown) => {
        if (isUnauthorized(error)) {
          void signOut();
          return;
        }
        const code = problemCode(error);
        // Both `409`s close the dialog and message the panel with the server's
        // own reason: the map in `write-errors` owns the title, the detail the body.
        if (code === 'offering_already_attached' || code === 'event_not_active') {
          onRefused(writeFailure(error, 'The offering was not attached'));
          return;
        }
        // A stale definition is a `422`: the dialog stays open with the
        // MessageBar, and the catalogue is re-read so the stale option leaves.
        if (error instanceof ApiError && error.status === 422) void catalogue.refetch();
        setFailure(writeFailure(error, 'The offering was not attached'));
      },
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label="Attach offering">
        <DialogBody>
          <DialogTitle>Attach offering</DialogTitle>
          <DialogContent className={styles.dialogContent}>
            {catalogue.isPending ? (
              <Spinner label="Loading the offering definitions…" />
            ) : catalogue.isError ? (
              <MessageBar intent="error">
                <MessageBarBody>
                  <MessageBarTitle>The offering definitions could not be loaded</MessageBarTitle>
                  <Button
                    size="small"
                    appearance="transparent"
                    onClick={() => {
                      void catalogue.refetch();
                    }}
                  >
                    Retry
                  </Button>
                </MessageBarBody>
              </MessageBar>
            ) : definitions.length === 0 ? (
              <div className={styles.empty}>
                <Text className={styles.emptyTitle}>No offering definitions exist yet.</Text>
                <Text size={200} className={styles.muted}>
                  Define one on the Offerings landing; attaching is not creating.
                </Text>
              </div>
            ) : options.length === 0 ? (
              <div className={styles.empty}>
                <Text className={styles.emptyTitle}>
                  Every active offering is already attached to this event.
                </Text>
              </div>
            ) : (
              <Field
                label="Offering"
                required
                hint="Each option carries the definition's name, kind, currency and current terms version."
              >
                <Dropdown
                  aria-label="Offering"
                  value={selected ? optionLabel(selected, endedOn(selected), formatDate) : ''}
                  selectedOptions={selected ? [selected.id] : []}
                  onOptionSelect={(_, data) => {
                    setSelectedId(data.optionValue ?? null);
                    setFailure(null);
                  }}
                >
                  {options.map((definition) => {
                    const ended = endedOn(definition);
                    return (
                      <Option key={definition.id} value={definition.id} disabled={ended !== null}>
                        {optionLabel(definition, ended, formatDate)}
                      </Option>
                    );
                  })}
                </Dropdown>
              </Field>
            )}

            {failure ? (
              <MessageBar intent="error">
                <MessageBarBody>
                  <MessageBarTitle>{failure.title}</MessageBarTitle>
                  {failure.message}
                </MessageBarBody>
              </MessageBar>
            ) : null}
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button
              appearance="primary"
              onClick={submit}
              disabled={!selected || mutation.isPending || endedOn(selected) !== null}
            >
              {mutation.isPending ? 'Attaching…' : 'Attach offering'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
