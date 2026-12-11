import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Listbox,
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
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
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

/** The Tag row's subtext, drawn under the label in the type pane. */
const TAG_ROW_NOTE = 'Not available yet - the tag catalogue lands in its own round';

/** The value pane's heading per type, the same words the old field labels used. */
const VALUE_PANE_HEADINGS: Readonly<Record<NotificationScopeTargetType, string>> = {
  event: 'Choose an event',
  period: 'Choose a period',
  audience: 'Choose an audience',
  venueType: 'Choose a venue type',
  weekday: 'Choose a weekday',
  tag: 'Choose a tag',
};

interface Choice {
  readonly id: string;
  readonly label: string;
  /** A trailing fact drawn at the row's right edge; only events carry one today. */
  readonly meta?: string;
}

/**
 * FR-89's target picker: the **type first**, then its value, because the six
 * types do not share one list. It is the v15 two-pane design - the type list on
 * the left, that type's values on the right - so a value shows as soon as the
 * dialog opens (`event` starts chosen). `tag` is refused at save until its
 * entity exists (`422 unknown_target`), so its row is present, explained and
 * disabled rather than silently missing (FR-89, AC-95).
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
  const { formatDate } = useDateTimeFormat();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';

  // Event starts chosen, as drawn: the right pane is never an empty promise.
  const [type, setType] = useState<NotificationScopeTargetType>('event');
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
        label: event.name,
        meta: formatDate(event.startDate),
      }));
    }
    return [];
  }, [type, audiences.data, periods.data, events.data, formatDate]);

  const isLoading =
    (type === 'audience' && audiences.isPending) ||
    (type === 'period' && periods.isPending) ||
    (type === 'event' && events.isPending);

  const alreadyThere =
    picked !== null && existing.some((target) => target.type === type && target.id === picked.id);

  const exceptSide = side === 'exclude';
  const sideWord = exceptSide ? 'Except' : 'Include';
  const otherVerb = exceptSide ? 'Add include' : 'Add except';
  const otherSide = exceptSide ? 'Include' : 'Except';

  const heading = VALUE_PANE_HEADINGS[type];

  function add(): void {
    if (!picked || alreadyThere || type === 'tag') return;
    onAdd({ type, id: picked.id, label: picked.label });
    onClose();
  }

  return (
    <Dialog open={open} onOpenChange={(_, data) => (data.open ? undefined : onClose())}>
      <DialogSurface className={styles.scopeDialogSurface}>
        <DialogBody>
          <DialogTitle>{exceptSide ? 'Add an except target' : 'Add an include target'}</DialogTitle>
          <DialogContent className={styles.scopeDialogContent}>
            <Text className={styles.scopeIntro}>
              A target is one row of <strong>Applies to</strong>, picked here and listed on the
              page. Choose the <strong>type</strong> first and then its value - the six types do not
              share one list - and the row lands in <strong>{sideWord}</strong>.{' '}
              <strong>{otherVerb}</strong> opens this same dialog for <strong>{otherSide}</strong>
              {exceptSide
                ? ' (FR-88, FR-89).'
                : ', which removes what an include would have selected (FR-88, FR-89).'}
            </Text>

            <div className={styles.scopePanes}>
              <div className={styles.scopeTypePane}>
                {/* Two listboxes mount together, so neither grabs the dialog's
                    opening focus; Tab reaches each and Fluent's arrow keys take
                    it from there. */}
                <Listbox
                  aria-label="Target type"
                  className={styles.scopePaneList}
                  selectedOptions={[type]}
                  disableAutoFocus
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
                      text={scopeTargetTypeLabel(candidate)}
                      disabled={candidate === 'tag'}
                      // The drawing marks the chosen type with the row's fill
                      // alone (the check belongs to the value beside it), so the
                      // slot keeps its space and draws nothing.
                      checkIcon={{ children: <span aria-hidden="true" /> }}
                    >
                      <span className={styles.scopeTypeRow}>
                        <span>{scopeTargetTypeLabel(candidate)}</span>
                        {candidate === 'tag' ? (
                          <span className={styles.scopeOptionNote}>{TAG_ROW_NOTE}</span>
                        ) : null}
                      </span>
                    </Option>
                  ))}
                </Listbox>
              </div>

              <div className={styles.scopeValuePane}>
                <Text className={styles.scopeValueHeading}>{heading}</Text>
                <Listbox
                  key={type}
                  aria-label={heading}
                  className={styles.scopePaneList}
                  selectedOptions={picked ? [picked.id] : []}
                  disableAutoFocus
                  onOptionSelect={(_, data) => {
                    if (!data.optionValue) return;
                    const choice = choices.find((entry) => entry.id === data.optionValue);
                    setPicked({
                      id: data.optionValue,
                      label: data.optionText ?? choice?.label ?? data.optionValue,
                      meta: choice?.meta,
                    });
                  }}
                >
                  {choices.map((choice) => (
                    <Option
                      key={choice.id}
                      value={choice.id}
                      text={choice.label}
                      className={styles.scopeValueOption}
                      // The drawing puts Fluent's check between the label and the
                      // row's trailing date; `order` moves the slot there without
                      // replacing the icon or touching the listbox's selection.
                      checkIcon={{ className: styles.scopeValueCheck }}
                    >
                      <span className={styles.scopeValueLabel}>{choice.label}</span>
                      {choice.meta ? (
                        <span className={styles.scopeOptionMeta}>{choice.meta}</span>
                      ) : null}
                    </Option>
                  ))}
                </Listbox>
                {choices.length === 0 ? (
                  <Text size={200} className={styles.scopeEmpty}>
                    {isLoading ? 'Loading…' : 'Nothing to choose here yet.'}
                  </Text>
                ) : null}
              </div>
            </div>

            {alreadyThere ? (
              <Text size={200} className={styles.muted}>
                That target is already on this side of Applies to.
              </Text>
            ) : null}

            <Text className={styles.scopeTagNote}>
              <strong>Tag cannot be authored yet:</strong> a tag target needs the tag catalogue,
              which is its own round with its own migration gate; until it lands the other five
              types work (FR-89, AC-95). The row is removed from the page, not here - the list keeps
              its ×.
            </Text>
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
              {exceptSide ? 'Add to except' : 'Add to include'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
