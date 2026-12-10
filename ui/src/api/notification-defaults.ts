import { gatewayRequest } from './gateway';

/**
 * The church defaults the WhatsApp pane needs (FR-62). The server keeps
 * `notification_defaults.whatsapp_templates` as the **allowlist** of approved
 * template names and the **pre-fill** for a kind: the record is keyed by slot
 * kind and each value is one approved template name.
 *
 * The template editor reads it through the session gateway like every other
 * browser read (`/gateway/v1/*` is rewritten to `/v1/*` by the gateway, which
 * holds the API bearer - AGENTS.md §6).
 */
export interface NotificationDefaults {
  readonly churchName: string;
  /** Slot kind -> the approved template name for that kind. */
  readonly whatsappTemplates: Readonly<Record<string, string>>;
}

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
