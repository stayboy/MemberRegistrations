import { ValidationError } from '../../errors/domain-errors.js';
import { GSM_BASIC, GSM_EXTENSION, septets, toGsm7 } from '../gsm7.js';
import {
  EMAIL_BODY_VARIABLES,
  EMAIL_TEXT_VARIABLES,
  NOTIFICATION_BODY_VARIABLES,
  NOTIFICATION_FLIER_IMAGE_VARIABLE,
  NOTIFICATION_FLIER_URL_VARIABLE,
  SMS_VARIABLES,
  escapeHtml,
  substituteHtml,
  substitutePlain,
  variablesIn,
  type NotificationValues,
} from './variables.js';

/**
 * The four renders (member-registrations-event-notifications.md N-7, FR-13).
 *
 * Email is the only rich surface: a closed TipTap document becomes HTML plus the
 * stored plain-text alternative. WhatsApp is an approved template and ordered
 * parameter values, never prose and never a URL in the body. SMS is plain text
 * with its encoding and segment count. USSD is the inbox screen sequence inside
 * the adapter's budget. Nothing here calls a provider or writes anything.
 */

/** The one closed editor set (N-7); anything else is a client extension. */
const EMAIL_NODE_TYPES = new Set([
  'doc',
  'paragraph',
  'heading',
  'text',
  'hardBreak',
  'bulletList',
  'orderedList',
  'listItem',
  'image',
]);

const EMAIL_MARK_TYPES = new Set(['bold', 'italic', 'underline', 'strike', 'link']);

const SAFE_LINK = /^(https?:\/\/|mailto:|\/)/i;

export interface EmailNode {
  type: string;
  attrs?: Record<string, unknown>;
  marks?: Array<{ type: string; attrs?: Record<string, unknown> }>;
  content?: EmailNode[];
  text?: string;
}

function nodeError(message: string): never {
  throw new ValidationError(message, 'invalid_email_body');
}

/**
 * The document is structured JSON from the editor, never HTML (FR-15). This
 * walks the closed set and refuses an unknown node, an unsafe link target and a
 * heading level the editor does not offer; the text it accepts is escaped by the
 * renderer, so a `<script>` in a text node is inert.
 */
export function validateEmailDocument(document: unknown): EmailNode {
  if (!document || typeof document !== 'object' || Array.isArray(document)) {
    nodeError('body: the email body must be a structured document, not a string');
  }
  const root = document as EmailNode;
  if (root.type !== 'doc') nodeError('body: the document root must be `doc`');
  if (root.text !== undefined) nodeError('body: a document node carries no text');

  const visit = (node: EmailNode): void => {
    if (!EMAIL_NODE_TYPES.has(node.type)) {
      nodeError(`body: the editor has no \`${node.type}\` node`);
    }
    if (node.type === 'text') {
      if (typeof node.text !== 'string') nodeError('body: a text node needs its text');
    }
    if (node.type === 'heading') {
      const level = node.attrs?.level;
      if (level !== 2 && level !== 3) nodeError('body: a heading is level 2 or 3');
    }
    if (node.type === 'image') {
      const source = node.attrs?.src;
      if (typeof source !== 'string' || !SAFE_LINK.test(source)) {
        nodeError('body: an image needs an http(s) or same-origin src');
      }
    }
    for (const mark of node.marks ?? []) {
      if (!EMAIL_MARK_TYPES.has(mark.type)) {
        nodeError(`body: the editor has no \`${mark.type}\` mark`);
      }
      if (mark.type === 'link') {
        const href = mark.attrs?.href;
        if (typeof href !== 'string' || !SAFE_LINK.test(href)) {
          nodeError('body: a link needs an http(s), mailto or same-origin href');
        }
      }
    }
    for (const child of node.content ?? []) visit(child);
  };
  visit(root);
  return root;
}

/**
 * A `{{flierImage}}` paragraph is the poster's place in the body: the whole
 * paragraph's text is the one token. It is **not** a TipTap node; the alone rule
 * is a save and render validation over the text (FR-14, 2026-12-12).
 */
function isFlierImageParagraph(node: EmailNode): boolean {
  if (node.type !== 'paragraph') return false;
  const children = node.content ?? [];
  if (children.length === 0) return false;
  if (!children.every((child) => child.type === 'text')) return false;
  return (
    children
      .map((child) => child.text ?? '')
      .join('')
      .trim() === `{{${NOTIFICATION_FLIER_IMAGE_VARIABLE}}}`
  );
}

/**
 * Refuses `{{flierImage}}` anywhere but alone in its own paragraph, with
 * `422 flier_variable_not_alone` (FR-14). A heading, a list item or a paragraph
 * that also carries text is refused; in deliveries an unresolved poster renders
 * empty, while previews draw the labelled Sample flier placeholder instead.
 */
export function assertFlierImageAlone(document: EmailNode): void {
  const token = `{{${NOTIFICATION_FLIER_IMAGE_VARIABLE}}}`;
  const visit = (node: EmailNode, parent: EmailNode | null): void => {
    if (
      node.type === 'text' &&
      variablesIn(node.text ?? '').includes(NOTIFICATION_FLIER_IMAGE_VARIABLE)
    ) {
      if (!parent || !isFlierImageParagraph(parent) || !(node.text ?? '').includes(token)) {
        throw new ValidationError(
          `flier_variable_not_alone: {{${NOTIFICATION_FLIER_IMAGE_VARIABLE}}} must stand alone in its paragraph`,
          'flier_variable_not_alone',
        );
      }
    }
    for (const child of node.content ?? []) visit(child, node);
  };
  visit(document, null);
}

function renderTextNode(
  node: EmailNode,
  values: NotificationValues,
  allowed: readonly string[] = EMAIL_BODY_VARIABLES,
): string {
  // The stored text is escaped first, then each variable value is escaped as it
  // is substituted, so neither the author nor a member's name can inject markup.
  let html = escapeHtml(node.text ?? '');
  html = substituteHtml(html, values, allowed);
  for (const mark of [...(node.marks ?? [])].reverse()) {
    switch (mark.type) {
      case 'bold':
        html = `<strong>${html}</strong>`;
        break;
      case 'italic':
        html = `<em>${html}</em>`;
        break;
      case 'underline':
        html = `<u>${html}</u>`;
        break;
      case 'strike':
        html = `<s>${html}</s>`;
        break;
      case 'link':
        html = `<a href="${escapeHtml(String(mark.attrs?.href ?? ''))}">${html}</a>`;
        break;
    }
  }
  return html;
}

function renderPoster(
  values: NotificationValues,
  flier: FlierReference | null,
  placeholder: PosterPlaceholder | null,
): string {
  if (!flier) {
    if (!placeholder) return '';
    // Preview-only (FR-78): a labelled, non-navigable stand-in in the poster's
    // place. A real send never gets here; an unresolved poster is simply absent.
    return (
      '<p style="margin:0 0 12px;padding:12px;border:1px dashed #999;color:#666">' +
      `<strong>${escapeHtml(placeholder.label)}</strong><br>` +
      `${escapeHtml(placeholder.caption)}</p>`
    );
  }
  const alt = values.eventName?.trim() || 'Event poster';
  return (
    `<p style="margin:0 0 12px"><img src="${escapeHtml(flier.url)}" alt="${escapeHtml(alt)}"` +
    ' style="max-width:100%;height:auto"></p>'
  );
}

function renderNode(
  node: EmailNode,
  values: NotificationValues,
  flier: FlierReference | null,
  placeholder: PosterPlaceholder | null,
  allowed: readonly string[] = EMAIL_BODY_VARIABLES,
): string {
  switch (node.type) {
    case 'doc':
      return (node.content ?? [])
        .map((child) => renderNode(child, values, flier, placeholder, allowed))
        .join('');
    case 'paragraph':
      if (isFlierImageParagraph(node)) return renderPoster(values, flier, placeholder);
      return `<p style="margin:0 0 12px">${(node.content ?? [])
        .map((child) => renderNode(child, values, flier, placeholder, allowed))
        .join('')}</p>`;
    case 'heading': {
      const level = node.attrs?.level === 3 ? 3 : 2;
      return `<h${level} style="margin:18px 0 8px;font-size:${level === 3 ? 17 : 20}px">${(
        node.content ?? []
      )
        .map((child) => renderNode(child, values, flier, placeholder, allowed))
        .join('')}</h${level}>`;
    }
    case 'text':
      return renderTextNode(node, values, allowed);
    case 'hardBreak':
      return '<br>';
    case 'bulletList':
      return `<ul style="margin:0 0 12px;padding-left:20px">${(node.content ?? [])
        .map((child) => renderNode(child, values, flier, placeholder, allowed))
        .join('')}</ul>`;
    case 'orderedList':
      return `<ol style="margin:0 0 12px;padding-left:20px">${(node.content ?? [])
        .map((child) => renderNode(child, values, flier, placeholder, allowed))
        .join('')}</ol>`;
    case 'listItem':
      return `<li>${(node.content ?? [])
        .map((child) => renderNode(child, values, flier, placeholder, allowed))
        .join('')}</li>`;
    case 'image':
      return `<img src="${escapeHtml(String(node.attrs?.src ?? ''))}" alt="${escapeHtml(
        String(node.attrs?.alt ?? ''),
      )}" style="max-width:100%;height:auto">`;
    default:
      nodeError(`body: the editor has no \`${node.type}\` node`);
  }
}

/**
 * The email plain-text alternative derived from the body (FR-61): the text
 * nodes in order, a blank line between paragraphs and headings, a line break
 * per list item, and a hard break as one newline. `{{name}}` stays verbatim -
 * the renderer substitutes it at send time - and no markup is emitted, because
 * this is the text a text-only mail client receives. A `{{flierImage}}`
 * paragraph becomes the **`{{flierUrl}}` value**, so the token never reaches a
 * member and an image-less client still gets the link (FR-14, FR-61).
 */
export function emailDocumentText(document: EmailNode): string {
  const root = validateEmailDocument(document);
  assertFlierImageAlone(root);

  const inline = (node: EmailNode): string => {
    if (node.type === 'text') return node.text ?? '';
    if (node.type === 'hardBreak') return '\n';
    return (node.content ?? []).map((child) => inline(child)).join('');
  };

  const blocks = (node: EmailNode): string[] => {
    switch (node.type) {
      case 'doc':
        return (node.content ?? []).flatMap((child) => blocks(child));
      case 'paragraph':
        if (isFlierImageParagraph(node)) return [`{{${NOTIFICATION_FLIER_URL_VARIABLE}}}`];
        return [inline(node)];
      case 'heading':
        return [inline(node)];
      case 'bulletList':
      case 'orderedList':
        return [(node.content ?? []).map((child) => blocks(child).join('\n')).join('\n')];
      case 'listItem':
        return [(node.content ?? []).map((child) => inline(child)).join('\n')];
      case 'image':
        return [];
      default:
        return nodeError(`body: the editor has no \`${node.type}\` node`);
    }
  };

  return blocks(root)
    .join('\n\n')
    .replaceAll(/\n{3,}/g, '\n\n')
    .trim();
}

export interface EmailTemplateContent {
  subject: string;
  body: EmailNode;
  bodyText: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

/**
 * A preview-only stand-in for a slot whose design chain resolves none (FR-78).
 * The label is what a `{{flierUrl}}` occurrence reads; the caption states the
 * gap. A real delivery never receives one: an unresolved poster is absent.
 */
export interface PosterPlaceholder {
  label: string;
  caption: string;
}

export interface FlierReference {
  /** The absolute long poster URL email draws and WhatsApp sends as header media. */
  url: string;
  /** The absolute short first-party `GET /f/{token}` form SMS renders. */
  shortUrl: string;
  contentType: string;
  token: string;
}

function emailShell(bodyHtml: string, values: NotificationValues, replyTo: string | null): string {
  const churchName = escapeHtml(values.churchName ?? '');
  const reply = replyTo
    ? `<br>Reply to <a href="mailto:${escapeHtml(replyTo)}">${escapeHtml(replyTo)}</a>`
    : '';
  return (
    '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1b1b1b">' +
    bodyHtml +
    '<hr style="border:none;border-top:1px solid #ddd;margin:24px 0">' +
    `<p style="font-size:12px;color:#666;margin:0">${churchName}<br>Manage alerts in USSD${reply}</p>` +
    '</div>'
  );
}

/**
 * Email: HTML from the document, the stored plain-text alternative, and the
 * poster drawn inline through the body's own `{{flierImage}}` (FR-14, N-9). It
 * never attaches the file: the body decides where, and whether, the poster
 * appears. The flier URLs are absolute, minted by the caller from the configured
 * public origin. A `placeholder` is preview-only (FR-78): it stands in for a
 * poster the slot cannot resolve, and no delivery passes one.
 */
export interface EmailVariableSets {
  subject?: readonly string[];
  body?: readonly string[];
  text?: readonly string[];
}

export function renderEmail(
  content: EmailTemplateContent,
  values: NotificationValues,
  flier: FlierReference | null,
  replyTo: string | null,
  placeholder: PosterPlaceholder | null = null,
  variables: EmailVariableSets = {},
): RenderedEmail {
  const document = validateEmailDocument(content.body);
  assertFlierImageAlone(document);
  const bodyHtml = renderNode(
    document,
    values,
    flier,
    placeholder,
    variables.body ?? EMAIL_BODY_VARIABLES,
  );
  const subject = substitutePlain(
    content.subject,
    values,
    variables.subject ?? undefined,
  ).replaceAll(/[\r\n]+/g, ' ');
  const text = substitutePlain(content.bodyText, values, variables.text ?? EMAIL_TEXT_VARIABLES);
  return {
    subject,
    html: emailShell(bodyHtml, values, replyTo),
    text,
  };
}

export interface WhatsAppTemplateContent {
  templateName: string;
  parameterMap: Record<string, number>;
}

export interface RenderedWhatsApp {
  templateName: string;
  parameters: Array<{ name: string; slot: number; value: string }>;
  body: string;
  headerMediaUrl: string | null;
}

const PARAMETER_NAME = /^[A-Za-z][A-Za-z0-9]*$/;

/**
 * WhatsApp: the approved template's name and its ordered parameter values, which
 * is exactly what the provider interpolates into `{{1}}…{{n}}`. The flier is the
 * template header, so no body text carries a URL (N-7).
 */
export function renderWhatsApp(
  content: WhatsAppTemplateContent,
  values: NotificationValues,
  flier: FlierReference | null,
  allowedParameters: readonly string[] = NOTIFICATION_BODY_VARIABLES,
): RenderedWhatsApp {
  const entries = Object.entries(content.parameterMap);
  if (entries.length === 0) {
    throw new ValidationError(
      'templates.whatsapp.parameterMap: name at least one variable',
      'invalid_parameter_map',
    );
  }
  const slots = new Set<number>();
  for (const [name, slot] of entries) {
    if (!PARAMETER_NAME.test(name)) {
      throw new ValidationError(
        `templates.whatsapp.parameterMap.${name}: not a variable name`,
        'unknown_variable',
      );
    }
    if (!slots.has(slot)) slots.add(slot);
    else
      throw new ValidationError(
        `templates.whatsapp.parameterMap.${name}: slot ${slot} is used twice`,
        'invalid_parameter_map',
      );
  }
  const highest = Math.max(...slots);
  if (slots.size !== highest || [...slots].some((slot) => slot < 1)) {
    throw new ValidationError(
      'templates.whatsapp.parameterMap: slots must be 1..n with no gap',
      'invalid_parameter_map',
    );
  }

  const parameters = entries
    .map(([name, slot]) => ({
      name,
      slot,
      value: substitutePlain(`{{${name}}}`, values, allowedParameters),
    }))
    .sort((left, right) => left.slot - right.slot);

  return {
    templateName: content.templateName,
    parameters,
    body: parameters.map((parameter) => parameter.value).join(' · '),
    headerMediaUrl: flier?.url ?? null,
  };
}

/**
 * The shared GSM 03.38 tables live in `../gsm7.js`. A character outside the
 * basic and extension tables switches the whole message to UCS-2, which halves
 * the per-segment budget (FR-13).
 */

export interface RenderedSms {
  body: string;
  encoding: 'gsm7' | 'ucs2';
  length: number;
  segments: number;
}

export function smsSegments(body: string): RenderedSms {
  const gsm7 = [...body].every(
    (character) => GSM_BASIC.has(character) || GSM_EXTENSION.has(character),
  );
  const length = gsm7 ? septets(body) : body.length; // UTF-16 code units, which is what UCS-2 bills
  const single = gsm7 ? 160 : 70;
  const multi = gsm7 ? 153 : 67;
  const segments = length === 0 ? 0 : length <= single ? 1 : Math.ceil(length / multi);
  return { body, encoding: gsm7 ? 'gsm7' : 'ucs2', length, segments };
}

export function renderSms(
  bodyText: string,
  values: NotificationValues,
  allowed: readonly string[] = SMS_VARIABLES,
): RenderedSms {
  return smsSegments(substitutePlain(bodyText, values, allowed));
}

/** FR-57's measured count and whether it exceeds the church's `sms_max_segments`. */
export interface SmsCapCheck {
  readonly segments: number;
  readonly overCap: boolean;
}

/**
 * FR-57's cap comparison, shared by the change-notice refusal and the preview
 * flag: measure the rendered body once, then compare it with the church's cap.
 * The caller owns the wording and the problem code; this owns the measurement
 * and the comparison, and it is the seam the service plans' per-channel SMS cap
 * (SP-FR-8) reads so a message is never measured by two definitions.
 */
export function smsCapViolation(
  body: string,
  values: NotificationValues,
  cap: number,
): SmsCapCheck {
  const { segments } = renderSms(body, values);
  return { segments, overCap: segments > cap };
}

/** The Nalo adapter's cap; a longer body paginates rather than truncating. */
export const DEFAULT_USSD_BUDGET = 120;
export const USSD_MORE_MARKER = '0 More';

export interface RenderedUssd {
  body: string;
  screens: string[];
  budget: number;
}

/**
 * USSD: one body, paginated into screens inside the adapter budget. The body is
 * transliterated to the basic GSM 03.38 table before it is measured, and the
 * budget is counted in septets, so every screen it returns is basic GSM-7. Every
 * screen but the last carries the fixed `0 More` key, and the key is part of the
 * budget so a screen can never overflow it (EC-12).
 */
export function paginateUssd(body: string, budget: number = DEFAULT_USSD_BUDGET): string[] {
  if (!Number.isInteger(budget) || budget < 9) {
    throw new ValidationError('budget: must be an integer of at least 9', 'invalid_budget');
  }
  let remaining = toGsm7(body).trim();
  if (remaining === '') return [''];
  const screens: string[] = [];
  while (septets(remaining) > budget) {
    const room = budget - septets(USSD_MORE_MARKER) - 1;
    let cut = 0;
    let used = 0;
    for (const character of remaining) {
      const cost = GSM_EXTENSION.has(character) ? 2 : 1;
      if (used + cost > room) break;
      used += cost;
      cut += 1;
    }
    const space = remaining.lastIndexOf(' ', cut);
    const at = space > 0 ? space : cut;
    const chunk = remaining.slice(0, at).trimEnd();
    remaining = remaining.slice(at).trimStart();
    screens.push(`${chunk}\n${USSD_MORE_MARKER}`);
  }
  screens.push(remaining);
  return screens;
}

export function renderUssd(
  bodyText: string,
  values: NotificationValues,
  budget: number = DEFAULT_USSD_BUDGET,
  allowed: readonly string[] = NOTIFICATION_BODY_VARIABLES,
): RenderedUssd {
  const body = toGsm7(substitutePlain(bodyText, values, allowed));
  return { body, screens: paginateUssd(body, budget), budget };
}

/** The two bodies the inbox (USSD) channel can carry: the SMS body and a customised one. */
export interface InboxBodySource {
  sms?: { bodyText: string };
  ussd?: { bodyText: string };
}

/**
 * The inbox body and where it came from: a stored `ussd` body is **authored**
 * (the saved USSD allowlist, no flier name), while inheriting the SMS body makes
 * it **derived**, so `{{flierUrl}}` renders the short link the SMS carries
 * (FR-70, AC-85, AC-90; N-9).
 */
export interface InboxSource {
  text: string;
  derived: boolean;
}

export function inboxSource(payload: InboxBodySource | undefined | null): InboxSource | null {
  if (payload?.ussd) return { text: payload.ussd.bodyText, derived: false };
  if (payload?.sms) return { text: payload.sms.bodyText, derived: true };
  return null;
}

/**
 * The inbox (USSD) body a slot sends (FR-70, AC-85, AC-90): the officer's
 * customised `ussd` body when the slot carries one, else the SMS body the inbox
 * inherits, else null when it carries neither. The fan-out and the preview both
 * call this, so the derived block an officer sees is the body a member receives.
 */
export function inboxBody(payload: InboxBodySource | undefined | null): string | null {
  return inboxSource(payload)?.text ?? null;
}

/**
 * The **derived** inbox: the SMS body the inbox inherits, so it may name
 * `{{flierUrl}}` and renders the same short form SMS uses (N-9, 2026-12-12).
 * An authored `ussd` body goes through `renderUssd`, whose allowlist refuses it.
 */
export function renderDerivedInbox(
  bodyText: string,
  values: NotificationValues,
  budget: number = DEFAULT_USSD_BUDGET,
  allowed: readonly string[] = SMS_VARIABLES,
): RenderedUssd {
  const body = toGsm7(substitutePlain(bodyText, values, allowed));
  return { body, screens: paginateUssd(body, budget), budget };
}
