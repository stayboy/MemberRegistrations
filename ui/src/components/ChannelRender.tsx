import { Text } from '@fluentui/react-components';
import type { ReactNode } from 'react';
import type { NotificationChannel } from '../api/notification-templates';
import { usePreviewStyles } from './template-preview-styles';

/**
 * One channel's message, drawn as it sends (FR-78, FR-83).
 *
 * Extracted from the preview block set at its **second call site**: the template
 * preview (page dialog and slot wizard) drew these four bodies inside its own
 * block chrome, and the change-notice composer draws the same bodies beneath each
 * channel page with different chrome and different captions. The message markup
 * - the sandboxed email frame, the SMS text, the USSD handset screens, the
 * WhatsApp template and ordered parameters - lives here once, so the two
 * surfaces cannot render the same message differently (AGENTS §15).
 *
 * It is **presentational**: it takes the facts and a caption, fetches nothing and
 * owns no state. A caption is the caller's words because the two callers measure
 * differently: the preview states a segment **range** over the audience, while a
 * change notice states the **sample's** own count and the channel's cap (C4: no
 * range is claimed for a notice).
 */

/** The channel order the preview pager draws, as the signed previews show it. */
export interface ChannelRenderProps {
  readonly channel: NotificationChannel;
  /** The message text: the SMS body, the inbox body, or the email's plain text. */
  readonly body: string;
  /** Email only: its own subject line. */
  readonly subject?: string | null;
  /** The inbox's paginated handset screens; falls back to the body. */
  readonly screens?: readonly string[];
  /** Email only: the server's document, drawn in a sandboxed frame. */
  readonly html?: string | null;
  /** WhatsApp only: the approved template's name. */
  readonly templateName?: string | null;
  /** WhatsApp only: the ordered parameter values. */
  readonly parameters?: readonly string[];
  /**
   * WhatsApp only: the header image. `drawHeader` is false for a caller whose
   * render carries no header (a notice binds the template, never a design), so
   * no stand-in is drawn either.
   */
  readonly headerMediaUrl?: string | null;
  readonly drawHeader?: boolean;
  /** The caller's caption under the message; omitted, nothing is drawn. */
  readonly caption?: ReactNode;
}

/** The channel order the preview pager draws, as the signed previews show it. */
export const PREVIEW_CHANNEL_ORDER: readonly NotificationChannel[] = [
  'email',
  'sms',
  'whatsapp',
  'ussd',
];

/**
 * The WhatsApp parameter list. A read may join the ordered values with ` · ` and
 * carry no list of its own; a value that itself contains ` · ` would split into
 * two rows, so a caller that has the list passes it rather than a joined body.
 */
export function whatsappParameters(body: string): readonly string[] {
  return body
    .split(' · ')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

/** The screens an inbox render draws: its own list, or the body as one screen. */
export function inboxScreens(
  screens: readonly string[] | undefined,
  body: string,
): readonly string[] {
  return screens && screens.length > 0 ? screens : [body];
}

export function ChannelRender({
  channel,
  body,
  subject,
  screens,
  html,
  templateName,
  parameters,
  headerMediaUrl,
  drawHeader = true,
  caption,
}: ChannelRenderProps) {
  const styles = usePreviewStyles();

  if (channel === 'email') {
    return (
      <>
        {subject ? (
          <Text className={styles.subject}>
            <span className={styles.caption}>Subject</span>
            {subject}
          </Text>
        ) : null}
        {html ? (
          <iframe
            className={styles.emailFrame}
            // A sandbox with no tokens: no scripts, no forms, no same-origin reach
            // into the officer's session (FR-78). The document is the server's.
            sandbox=""
            srcDoc={html}
            title="The email as it sends, in a sandboxed frame"
          />
        ) : (
          <Text className={styles.bodyText}>{body}</Text>
        )}
        {caption}
      </>
    );
  }

  if (channel === 'sms') {
    return (
      <>
        <Text className={styles.bodyText}>{body}</Text>
        {caption}
      </>
    );
  }

  if (channel === 'ussd') {
    const drawn = inboxScreens(screens, body);
    return (
      <>
        <ul className={styles.screens} aria-label="Handset screens">
          {drawn.map((screen, index) => (
            <li key={`${index}-${screen.slice(0, 12)}`} className={styles.screen}>
              <span className={styles.screenIndex}>{`Screen ${index + 1} of ${drawn.length}`}</span>
              {screen}
            </li>
          ))}
        </ul>
        {caption}
      </>
    );
  }

  return (
    <>
      {templateName ? (
        <>
          <Text className={styles.caption}>Template</Text>
          <Text className={styles.whatsappName}>{templateName}</Text>
        </>
      ) : null}
      {drawHeader ? (
        headerMediaUrl ? (
          <img
            className={styles.headerMedia}
            src={headerMediaUrl}
            alt="The plan's poster, drawn as the WhatsApp header"
          />
        ) : (
          // The labelled stand-in the read's own email block draws when no design
          // resolves: a label and a caption, never a URL and never the token.
          <div className={styles.sampleFlier}>
            <span className={styles.sampleFlierLabel}>Sample flier</span>
            <Text className={styles.caption}>This event&apos;s plan carries no design yet.</Text>
          </div>
        )
      ) : null}
      <ul className={styles.parameters} aria-label="WhatsApp parameters">
        {(parameters ?? []).map((parameter, index) => (
          <li key={`${index}-${parameter.slice(0, 12)}`} className={styles.parameter}>
            <span className={styles.parameterSlot}>{`${index + 1}.`}</span>
            {parameter}
          </li>
        ))}
      </ul>
      {caption}
    </>
  );
}
