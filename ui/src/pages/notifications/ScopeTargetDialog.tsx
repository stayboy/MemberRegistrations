import {
  Button,
  Combobox,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Dropdown,
  Field,
  Option,
  Text,
} from '@fluentui/react-components';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { listAudiences } from '../../api/audiences';
import { listEventPeriods, listEvents } from '../../api/events';
import {
  NOTIFICATION_TEMPLATE_SCOPE_TYPES,
  type NotificationScopeTarget,
  type NotificationScopeTargetType,
} from '../../api/notification-templates';
import { useSession } from '../../auth/SessionProvider';
import {
  scopeTargetTypeLabel,
  VENUE_TYPE_TARGETS,
  WEEKDAY_TARGETS,
} from '../../format/notifications';
import { useTemplateStyles } from './templates-styles';

/** The event picker's window: the library read has no "all events" shape, so a
 * target is chosen from the events around today. A wider reach is U1b's. */
const EVENT_WINDOW_DAYS = 180;

function eventWindow(): { from: string; to: string } {
  const now = new Date();
  const day = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const dayMs = 86_400_000;
  return {
    from: new Date(day - EVENT_WINDOW_DAYS * dayMs).toISOString().slice(0, 10),
    to: new Date(day + EVENT_WINDOW_DAYS * dayMs).toISOString().slice(0, 10),
  };
}

interface Choice {
  readonly id: string;
  readonly label: string;
}

/**
 * FR-89's target picker: the **type first**, then its value, because the six
 * types do not share one list - and nothing starts chosen, so the dialog never
 * implies a default. `tag` is refused at save until its entity exists
 * (`422 unknown_target`), so the option is present and disabled rather than
 * silently missing.
 */
export function ScopeTargetDialog({
  side,
  open,
  existing,
  onClose,
  onAdd,
}: {
  side: 'include' | 'exclude';
  open: boolean;
  existing: readonly NotificationScopeTarget[];
  onClose(): void;
  onAdd(target: NotificationScopeTarget): void;
}) {
  const styles = useTemplateStyles();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';

  // No type starts chosen: the picker reads each type's values only once the
  // officer has named it.
  const [type, setType] = useState<NotificationScopeTargetType | null>(null);
  const [picked, setPicked] = useState<Choice | null>(null);

  // Each type's values are read only while that type is the one chosen.
  const audiences = useQuery({
    queryKey: ['audiences', baseUrl],
    queryFn: ({ signal }) => listAudiences(baseUrl, token, { signal }),
    enabled: open && type === 'audience' && Boolean(token),
  });
  const periods = useQuery({
    queryKey: ['event-periods', baseUrl],
    queryFn: ({ signal }) => listEventPeriods(baseUrl, token, signal),
    enabled: open && type === 'period' && Boolean(token),
  });
  const events = useQuery({
    queryKey: ['notification-scope-events', baseUrl],
    queryFn: ({ signal }) => listEvents(baseUrl, token, { ...eventWindow(), limit: 100, signal }),
    enabled: open && type === 'event' && Boolean(token),
  });

  const choices = useMemo<readonly Choice[]>(() => {
    if (type === 'venueType') return VENUE_TYPE_TARGETS.map((entry) => ({ ...entry }));
    if (type === 'weekday') return WEEKDAY_TARGETS.map((entry) => ({ ...entry }));
    if (type === 'audience') {
      return (audiences.data ?? []).map((audience) => ({
        id: audience.id,
        label: audience.name,
      }));
    }
    if (type === 'period') {
      return (periods.data ?? []).map((period) => ({ id: period.id, label: period.name }));
    }
    if (type === 'event') {
      return (events.data ?? []).map((event) => ({
        id: event.id,
        label: `${event.eventNo ? `${event.eventNo} · ` : ''}${event.name}`,
      }));
    }
    return [];
  }, [type, audiences.data, periods.data, events.data]);

  const isLoading =
    (type === 'audience' && audiences.isPending) ||
    (type === 'period' && periods.isPending) ||
    (type === 'event' && events.isPending);

  const alreadyThere =
    picked !== null && existing.some((target) => target.type === type && target.id === picked.id);

  function add(): void {
    if (type === null || !picked || alreadyThere) return;
    onAdd({ type, id: picked.id, label: picked.label });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(_, data) => (data.open ? undefined : onClose())}>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>{side === 'include' ? 'Add a target' : 'Except a target'}</DialogTitle>
          <DialogContent>
            <div className={styles.dialogFields}>
              <Field
                label="Type"
                hint="The type first: the six target types do not share one list."
              >
                <Dropdown
                  aria-label="Target type"
                  value={type === null ? '' : scopeTargetTypeLabel(type)}
                  selectedOptions={type === null ? [] : [type]}
                  onOptionSelect={(_, data) => {
                    if (!data.optionValue) return;
                    setType(data.optionValue as NotificationScopeTargetType);
                    setPicked(null);
                  }}
                >
                  {NOTIFICATION_TEMPLATE_SCOPE_TYPES.map((candidate) => (
                    <Option
                      key={candidate}
                      value={candidate}
                      disabled={candidate === 'tag'}
                      text={scopeTargetTypeLabel(candidate)}
                    >
                      {candidate === 'tag'
                        ? 'Tag — arrives with a separate round'
                        : scopeTargetTypeLabel(candidate)}
                    </Option>
                  ))}
                </Dropdown>
              </Field>

              {type === null ? null : type === 'tag' ? (
                <Text size={200} className={styles.muted}>
                  A tag target cannot be authored yet: the tag entity arrives with its own round, so
                  save refuses it until then.
                </Text>
              ) : type === 'event' ? (
                <Field label="Event" hint="The events within 180 days of today.">
                  <Combobox
                    aria-label="Event"
                    freeform={false}
                    placeholder={isLoading ? 'Loading events…' : 'Choose an event'}
                    selectedOptions={picked ? [picked.id] : []}
                    value={picked?.label ?? ''}
                    onOptionSelect={(_, data) => {
                      if (!data.optionValue) return;
                      setPicked({
                        id: data.optionValue,
                        label: data.optionText ?? data.optionValue,
                      });
                    }}
                  >
                    {choices.map((choice) => (
                      <Option key={choice.id} value={choice.id} text={choice.label}>
                        {choice.label}
                      </Option>
                    ))}
                  </Combobox>
                </Field>
              ) : (
                <Field label={scopeTargetTypeLabel(type)}>
                  <Dropdown
                    aria-label={scopeTargetTypeLabel(type)}
                    value={picked?.label ?? (isLoading ? 'Loading…' : 'Choose a value')}
                    selectedOptions={picked ? [picked.id] : []}
                    onOptionSelect={(_, data) => {
                      if (!data.optionValue) return;
                      const choice = choices.find((entry) => entry.id === data.optionValue);
                      setPicked({
                        id: data.optionValue,
                        label: data.optionText ?? choice?.label ?? data.optionValue,
                      });
                    }}
                  >
                    {choices.map((choice) => (
                      <Option key={choice.id} value={choice.id} text={choice.label}>
                        {choice.label}
                      </Option>
                    ))}
                  </Dropdown>
                </Field>
              )}

              {alreadyThere ? (
                <Text size={200} className={styles.muted}>
                  That target is already on this side of Applies to.
                </Text>
              ) : null}
            </div>
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              appearance="primary"
              disabled={!picked || alreadyThere || type === 'tag'}
              onClick={add}
            >
              {side === 'include' ? 'Add include' : 'Add except'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
