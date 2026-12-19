import { gatewayRequest } from './gateway';
import type {
  NotificationSlotAnchor,
  NotificationSlotKind,
  NotificationTemplateScheduleSlotInput,
} from './notification-templates';

/**
 * The church defaults the WhatsApp pane needs (FR-62) and the create writes as
 * its preset. The server keeps `notification_defaults.whatsapp_templates` as the
 * **allowlist** of approved template names and the **pre-fill** for a kind: the
 * record is keyed by slot kind and each value is one approved template name.
 * Its `slots` are the preset schedule a new template copies (FR-70).
 *
 * The template editor reads it through the session gateway like every other
 * browser read (`/gateway/v1/*` is rewritten to `/v1/*` by the gateway, which
 * holds the API bearer - AGENTS.md §6).
 */
export interface NotificationDefaults {
  readonly churchName: string;
  /** Slot kind -> the approved template name for that kind. */
  readonly whatsappTemplates: Readonly<Record<string, string>>;
  /** The preset schedule a new template copies, in the record's order. */
  readonly slots: readonly NotificationTemplateScheduleSlotInput[];
  /**
   * N-3's SMS spend guard: above this many SMS recipients a revise asks the
   * officer to type the count before it proceeds.
   */
  readonly smsConfirmThreshold: number;
  /**
   * FR-57's content cap: the church's SMS segment ceiling the counters warn
   * against. The server's default is 3 and the change-notice path refuses above
   * it; template save/publish do not refuse (observe-first, 2026-12-19).
   */
  readonly smsMaxSegments: number;
}

const SLOT_KINDS: readonly NotificationSlotKind[] = ['announce', 'reminder', 'starts', 'last'];
const SLOT_ANCHORS: readonly NotificationSlotAnchor[] = [
  'revision',
  'event_start',
  'event_end',
  'occurrence_start',
  'occurrence_end',
];

export const NOTIFICATION_DEFAULTS_PATH = '/gateway/v1/notification-defaults';

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asTemplateMap(value: unknown): Record<string, string> {
  const record = asRecord(value);
  const map: Record<string, string> = {};
  for (const [kind, name] of Object.entries(record)) {
    if (typeof name === 'string' && name.trim()) map[kind] = name;
  }
  return map;
}

/**
 * The preset schedule, parsed defensively: an entry is kept only when its kind
 * and anchor are known and its offset is a whole number, and each kept entry is
 * copied - never aliased - so no later state can mutate the parsed read.
 */
function asSlots(value: unknown): NotificationTemplateScheduleSlotInput[] {
  if (!Array.isArray(value)) return [];
  const slots: NotificationTemplateScheduleSlotInput[] = [];
  for (const entry of value) {
    const record = asRecord(entry);
    const kind = record.kind;
    const anchor = record.anchor;
    const offsetMinutes = record.offsetMinutes;
    if (typeof kind !== 'string' || !SLOT_KINDS.includes(kind as NotificationSlotKind)) continue;
    if (typeof anchor !== 'string' || !SLOT_ANCHORS.includes(anchor as NotificationSlotAnchor)) {
      continue;
    }
    if (typeof offsetMinutes !== 'number' || !Number.isInteger(offsetMinutes)) continue;
    slots.push({
      kind: kind as NotificationSlotKind,
      anchor: anchor as NotificationSlotAnchor,
      offsetMinutes,
    });
  }
  return slots;
}

/**
 * `GET /v1/notification-defaults`: the defaults the WhatsApp pane draws from.
 * The read is a plain `no-store` GET - it never writes anything.
 */
export async function getNotificationDefaults(
  baseUrl: string,
  sessionToken: string,
  signal?: AbortSignal,
): Promise<NotificationDefaults> {
  const result = await gatewayRequest<unknown>(baseUrl, NOTIFICATION_DEFAULTS_PATH, {
    sessionToken,
    signal,
  });
  const record = asRecord(result);
  return {
    churchName: typeof record.churchName === 'string' ? record.churchName : '',
    whatsappTemplates: asTemplateMap(record.whatsappTemplates),
    slots: asSlots(record.slots),
    smsConfirmThreshold:
      typeof record.smsConfirmThreshold === 'number' && Number.isFinite(record.smsConfirmThreshold)
        ? record.smsConfirmThreshold
        : 0,
    // The server's own default, never 0: a zero cap would warn on every body.
    smsMaxSegments:
      typeof record.smsMaxSegments === 'number' && Number.isFinite(record.smsMaxSegments)
        ? record.smsMaxSegments
        : 3,
  };
}

/**
 * The approved template names, in the order the defaults record lists them.
 * A name outside this list is refused when the revision is made in force
 * (FR-62), so the pane's dropdown offers exactly these.
 */
export function whatsappTemplateAllowlist(
  defaults: NotificationDefaults | undefined,
): readonly string[] {
  const names = Object.values(defaults?.whatsappTemplates ?? {}).filter((name) => name.trim());
  return [...new Set(names)].sort((left, right) => left.localeCompare(right));
}

/** The pre-filled name for a kind: the defaults record's own entry. */
export function whatsappTemplateForKind(
  defaults: NotificationDefaults | undefined,
  kind: string,
): string | undefined {
  const name = defaults?.whatsappTemplates?.[kind];
  return name && name.trim() ? name : undefined;
}
