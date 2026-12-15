/**
 * The two public flier links (member-registrations-event-notifications.md N-9).
 *
 * A poster is immutable, so one token names one object for ever. Email draws the
 * **absolute long** form, `/fliers/{token}`; SMS and the derived inbox carry the
 * **absolute short** first-party form, `/f/{token}`, where the token is the first
 * sixteen hex characters - enough to identify one random 32-byte token, short
 * enough to fit a billed message. One definition, because a relative path in a
 * message a member receives is a broken link.
 */

/** The short form's token prefix: at least 16 hex characters match one flier (N-9). */
export const SHORT_FLIER_TOKEN_LENGTH = 16;

/** The configured public origin without its trailing slash. */
export function publicOrigin(base: string): string {
  return base.replace(/\/+$/, '');
}

export interface FlierLinks {
  /** The absolute long form email draws; also the WhatsApp header URL. */
  url: string;
  /** The absolute short form SMS and the derived inbox render. */
  shortUrl: string;
}

/** Both absolute public URLs for one token, from the configured public origin. */
export function flierLinks(base: string, token: string): FlierLinks {
  const origin = publicOrigin(base);
  return {
    url: `${origin}/fliers/${token}`,
    shortUrl: `${origin}/f/${token.slice(0, SHORT_FLIER_TOKEN_LENGTH)}`,
  };
}
