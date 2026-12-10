import type {
  NotificationTemplateContent,
  NotificationTemplateScheduleSlot,
} from '../api/notification-templates';

/**
 * The four content channels a slot carries (FR-68, FR-70). The server keys a
 * kind's payloads by these names and an override replaces the **whole** payload
 * map, so the client reads and writes them as one set.
 */
export type SlotChannel = 'email' | 'sms' | 'whatsapp' | 'ussd';

export const SLOT_CHANNELS: readonly SlotChannel[] = ['email', 'sms', 'whatsapp', 'ussd'];

/** The email payload: a subject, a TipTap body and the plain-text alternative. */
export interface EmailBody {
  readonly subject: string;
  /** The TipTap document (FR-15): structured JSON, never HTML. */
  readonly body: unknown;
  /**
   * The plain-text alternative as it stands. On a read it is the server's
   * stored text (FR-61); on a draft it is whatever the officer sees.
   */
  readonly bodyText: string;
  /**
   * Whether the **server** derives the alternative from the body. The read
   * always carries it (FR-61, AC-72) and a row stored before the flag
   * existed normalises to `false` - an edited alternative.
   *
   * It decides the write: a generated alternative is **omitted** from the
   * payload, so the server writes it again from the body; an edited one is
   * sent verbatim.
   */
  readonly bodyTextGenerated: boolean;
}

/** The SMS and USSD payloads: plain text only. */
export interface TextBody {
  readonly bodyText: string;
}

/** The WhatsApp payload: an approved template name and its ordered parameters. */
export interface WhatsappBody {
  readonly templateName: string;
  /** Variable name to its 1-based position in the template's body. */
  readonly parameterMap: Readonly<Record<string, number>>;
}

/** The four bodies one slot carries. */
export interface SlotBodies {
  readonly email: EmailBody | null;
  readonly sms: TextBody | null;
  readonly whatsapp: WhatsappBody | null;
  readonly ussd: TextBody | null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

/**
 * A copy of a plain-JSON value. The email body is a TipTap document - JSON
 * all the way down - so a copy of it is another document, never a shared
 * reference (FR-70's override "copies the inherited text and then stands
 * alone").
 */
function cloneJson<T>(value: T): T {
  if (value === null || typeof value !== 'object') return value;
  try {
    return JSON.parse(JSON.stringify(value)) as T;
  } catch {
    return value;
  }
}

/**
 * The email payload as the server serves it. The read carries both the
 * alternative and the flag that says whether the server generated it
 * (FR-61, AC-72); a payload without the flag is an edited alternative.
 */
export function readEmailBody(value: unknown): EmailBody | null {
  const record = asRecord(value);
  if (typeof record.subject !== 'string' && record.body === undefined) return null;
  return {
    subject: asText(record.subject),
    body: record.body ?? null,
    bodyText: asText(record.bodyText),
    bodyTextGenerated: record.bodyTextGenerated === true,
  };
}

export function readTextBody(value: unknown): TextBody | null {
  const record = asRecord(value);
  if (typeof record.bodyText !== 'string') return null;
  return { bodyText: record.bodyText };
}

export function readWhatsappBody(value: unknown): WhatsappBody | null {
  const record = asRecord(value);
  if (typeof record.templateName !== 'string') return null;
  const parameters: Record<string, number> = {};
  for (const [name, index] of Object.entries(asRecord(record.parameterMap))) {
    if (typeof index === 'number' && Number.isInteger(index) && index >= 1) {
      parameters[name] = index;
    }
  }
  return { templateName: record.templateName, parameterMap: parameters };
}

/**
 * A payload map as the four bodies it carries. A channel the payload does not
 * carry is `null` - the server's own rule is that an absent channel sends
 * nothing (FR-69).
 */
export function readSlotBodies(payloads: unknown): SlotBodies {
  const record = asRecord(payloads);
  return {
    email: readEmailBody(record.email),
    sms: readTextBody(record.sms),
    whatsapp: readWhatsappBody(record.whatsapp),
    ussd: readTextBody(record.ussd),
  };
}

/** A deep copy of the four bodies, so a copy never shares a value with the kind. */
export function cloneSlotBodies(bodies: SlotBodies): SlotBodies {
  return {
    email: bodies.email ? { ...bodies.email, body: cloneJson(bodies.email.body) } : null,
    sms: bodies.sms ? { ...bodies.sms } : null,
    whatsapp: bodies.whatsapp
      ? {
          templateName: bodies.whatsapp.templateName,
          parameterMap: { ...bodies.whatsapp.parameterMap },
        }
      : null,
    ussd: bodies.ussd ? { ...bodies.ussd } : null,
  };
}

/**
 * Whether a body carries nothing an officer would send.
 *
 * An email is empty when it has no subject and no text at all; a half-filled
 * email is **not** empty, because the server's own rule refuses it with
 * `422 template_empty` and the officer must see that refusal rather than
 * watch their subject disappear (FR-71).
 */
export function isEmptyBody(body: EmailBody | TextBody | WhatsappBody | null): boolean {
  if (!body) return true;
  if ('templateName' in body) return body.templateName.trim() === '';
  if ('subject' in body) {
    return body.subject.trim() === '' && body.bodyText.trim() === '' && emailBodyIsEmpty(body.body);
  }
  return body.bodyText.trim() === '';
}

/**
 * Whether a TipTap document carries no text. The server's own plain-text
 * derivation (`emailDocumentText`) walks the text nodes, so an empty document
 * is one with no text at all.
 */
export function emailBodyIsEmpty(body: unknown): boolean {
  const record = asRecord(body);
  if (Object.keys(record).length === 0) return true;
  let text = '';
  const walk = (node: unknown): void => {
    const current = asRecord(node);
    if (typeof current.text === 'string') text += current.text;
    for (const child of Array.isArray(current.content) ? current.content : []) walk(child);
  };
  walk(record);
  return text.trim() === '';
}

/**
 * The payload map a slot's four bodies make, with the empty channels omitted.
 *
 * The email alternative follows the flag: a **generated** one is left out, so
 * the server writes it again from the body; an **edited** one is sent verbatim,
 * and an emptied one reaches the save rule and is refused `422 template_empty`
 * (FR-61, FR-71).
 */
export function bodiesToPayloads(bodies: SlotBodies): Record<string, unknown> {
  const payloads: Record<string, unknown> = {};
  if (bodies.email && !isEmptyBody(bodies.email)) {
    const email: Record<string, unknown> = {
      subject: bodies.email.subject,
      body: bodies.email.body,
    };
    if (!bodies.email.bodyTextGenerated) email.bodyText = bodies.email.bodyText;
    payloads.email = email;
  }
  if (bodies.sms && !isEmptyBody(bodies.sms)) payloads.sms = { bodyText: bodies.sms.bodyText };
  if (bodies.whatsapp && !isEmptyBody(bodies.whatsapp)) {
    payloads.whatsapp = {
      templateName: bodies.whatsapp.templateName,
      parameterMap: { ...bodies.whatsapp.parameterMap },
    };
  }
  if (bodies.ussd && !isEmptyBody(bodies.ussd)) payloads.ussd = { bodyText: bodies.ussd.bodyText };
  return payloads;
}

/**
 * The save-time rule the server applies (FR-70, FR-84): a `ussd` body needs an
 * `sms` body beside it, because the inbox is the member's readable copy of the
 * SMS body. The server refuses the revision `422 inbox_without_sms`; the
 * client makes the same refusal before the write, so the officer sees it in
 * the wizard rather than as a failed save.
 *
 * The name it returns is the kind or the slot the offending payload belongs
 * to, so the refusal can name what carries it.
 */
export function findInboxWithoutSms(content: NotificationTemplateContent): string | null {
  for (const [kind, payload] of Object.entries(content.kinds ?? {})) {
    const record = asRecord(payload);
    if (record.ussd && !record.sms) return kind;
  }
  for (const [slotId, payload] of Object.entries(content.slotOverrides ?? {})) {
    const record = asRecord(payload);
    if (record.ussd && !record.sms) return slotId;
  }
  return null;
}

/**
 * The bodies a slot **sends**: its own override when it has one, else the
 * kind's payloads. The server replaces the whole payload map with an override
 * (FR-70), so the client reads them the same way.
 */
export function effectiveSlotBodies(
  content: NotificationTemplateContent,
  kind: string,
  slotId: string,
): SlotBodies {
  const override = content.slotOverrides?.[slotId];
  if (override) return readSlotBodies(override);
  return readSlotBodies(content.kinds[kind]);
}

/**
 * Whether the slot is the first of its kind, which owns the kind's payloads
 * (FR-70). The first slot of a kind is the one whose edits land in
 * `kinds[kind]`; every later slot of that kind inherits it.
 */
export function isFirstSlotOfKind(
  schedule: readonly NotificationTemplateScheduleSlot[],
  slotId: string,
): boolean {
  const index = schedule.findIndex((candidate) => candidate.slotId === slotId);
  if (index < 0) return false;
  const kind = schedule[index]!.kind;
  return !schedule.slice(0, index).some((candidate) => candidate.kind === kind);
}

/**
 * The content a slot's edited bodies make.
 *
 * A first-of-kind slot owns the kind's payloads, so its edits go to
 * `kinds[kind]`; a later slot that owns its own message writes its own
 * override, and a later slot that inherits again drops that override key
 * (FR-70).
 */
export function applySlotBodies(
  content: NotificationTemplateContent,
  kind: string,
  slotId: string,
  bodies: SlotBodies,
  owns: boolean,
  firstOfKind: boolean,
): NotificationTemplateContent {
  const payloads = bodiesToPayloads(bodies);
  const kinds = { ...content.kinds };
  const slotOverrides = { ...(content.slotOverrides ?? {}) };

  if (firstOfKind) {
    kinds[kind] = payloads;
    delete slotOverrides[slotId];
  } else if (owns) {
    slotOverrides[slotId] = payloads;
  } else {
    delete slotOverrides[slotId];
  }

  const next: NotificationTemplateContent = { kinds };
  return Object.keys(slotOverrides).length > 0 ? { ...next, slotOverrides } : next;
}
