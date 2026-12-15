import { Badge, Tab, TabList, Text } from '@fluentui/react-components';
import { useMemo } from 'react';
import type {
  NotificationChannel,
  NotificationSlotKind,
  NotificationTemplatePreview,
  NotificationTemplatePreviewBlock,
} from '../api/notification-templates';
import { channelLabel, slotKindLabel } from '../format/notifications';
import { offsetInWords } from '../format/notification-offset';
import { usePreviewStyles } from './template-preview-styles';

/**
 * The preview's block set: **one slot × one channel** drawn as the message sends
 * (FR-78, AC-85).
 *
 * The component is presentational - it takes the read and the chosen pair, and
 * reports a channel change through `onChannelChange`; it fetches nothing and
 * holds no state of its own. Two call sites justify it (AGENTS §15): the page
 * dialog offers the slot chooser around it, and the slot wizard's Preview step
 * fixes the slot and draws it against the stored revision.
 *
 * The pager is its own seam (`PreviewChannelPager`): the wizard's Preview step
 * draws it above the block as horizontal tabs, and the page dialog hosts the
 * same tabs vertically in its right rail (drawing 29 v22), so one channel list
 * serves both surfaces.
 *
 * The email block is the server's own document, drawn in a sandboxed `srcDoc`
 * iframe (`sandbox=""` - no scripts, no same-origin reach) so the message cannot
 * act on the officer's session. The other channels take the read's render: SMS
 * its text and segment range, USSD its handset screens, WhatsApp its ordered
 * parameters and header thumbnail.
 */

/** The channel order the pager draws, as the signed previews show it. */
export const PREVIEW_CHANNEL_ORDER: readonly NotificationChannel[] = [
  'email',
  'sms',
  'whatsapp',
  'ussd',
];

/** One schedule slot, as the preview read describes it. */
export interface PreviewSlotEntry {
  readonly slotId: string;
  /** The slot's kind, from its blocks; null when the slot carries no block. */
  readonly kind: NotificationSlotKind | null;
  readonly anchor: NotificationTemplatePreviewBlock['anchor'] | null;
  readonly offsetMinutes: number | null;
  /** The slot's first instant against the sample event, or null. */
  readonly resolvedAt: string | null;
  readonly occurrenceCount: number | null;
  readonly channels: readonly NotificationChannel[];
}

/**
 * The slots the read carries, in **schedule order** as the read's own `slots[]`
 * lists them - including a slot the revision carries no block for, which the
 * chooser must still offer. A block supplies the slot's kind and anchor; the
 * resolution is `slots[]`'s.
 */
export function previewSlots(preview: NotificationTemplatePreview): readonly PreviewSlotEntry[] {
  const channelsFor = (slotId: string): readonly NotificationChannel[] =>
    preview.blocks
      .filter((block) => block.slotId === slotId)
      .map((block) => block.channel)
      .sort(
        (left, right) => PREVIEW_CHANNEL_ORDER.indexOf(left) - PREVIEW_CHANNEL_ORDER.indexOf(right),
      );

  const entries: PreviewSlotEntry[] = preview.slots.map((slot) => {
    const first = preview.blocks.find((block) => block.slotId === slot.slotId);
    return {
      slotId: slot.slotId,
      kind: first?.kind ?? null,
      anchor: first?.anchor ?? null,
      offsetMinutes: first?.offsetMinutes ?? null,
      resolvedAt: slot.resolvedAt,
      occurrenceCount: slot.occurrenceCount,
      channels: channelsFor(slot.slotId),
    };
  });

  // A block naming a slot the read's list omits still exists: append it rather
  // than dropping a render the officer could otherwise never see.
  for (const block of preview.blocks) {
    if (entries.some((entry) => entry.slotId === block.slotId)) continue;
    entries.push({
      slotId: block.slotId,
      kind: block.kind,
      anchor: block.anchor,
      offsetMinutes: block.offsetMinutes,
      resolvedAt: null,
      occurrenceCount: null,
      channels: channelsFor(block.slotId),
    });
  }
  return entries;
}

/** The channels one slot carries, in the pager's order. */
export function previewSlotChannels(
  preview: NotificationTemplatePreview,
  slotId: string,
): readonly NotificationChannel[] {
  return previewSlots(preview).find((entry) => entry.slotId === slotId)?.channels ?? [];
}

/** The one block for a slot and channel, or null when the slot carries neither. */
export function previewBlock(
  preview: NotificationTemplatePreview,
  slotId: string,
  channel: NotificationChannel,
): NotificationTemplatePreviewBlock | null {
  return (
    preview.blocks.find((block) => block.slotId === slotId && block.channel === channel) ?? null
  );
}

/**
 * The no-sample branch (FR-78, branch i): the read itself answers that no event
 * matched, so there is no pair to draw - only the copy that says so. Both
 * surfaces key on the same absence, so neither can mistake an empty revision for
 * a missing sample.
 */
export function isNoSamplePreview(preview: NotificationTemplatePreview): boolean {
  return preview.sampleEventId === null && preview.sampleEventTimezone === null;
}

/** The no-sample branch's copy: the request carried no id and nothing matched. */
export const NO_SAMPLE_COPY = 'There is nothing to fill in yet — no event matches this Applies to.';

function recipientsFor(preview: NotificationTemplatePreview, channel: NotificationChannel): number {
  return preview.counts[channel];
}

/**
 * The WhatsApp parameter list. The read joins the ordered values with ` · ` and
 * carries no list of its own, so this splits the joined body: a value that itself
 * contains ` · ` would split into two rows. Keep the joined render until the read
 * carries the parameters as their own field.
 */
function whatsappParameters(body: string): readonly string[] {
  return body
    .split(' · ')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export interface PreviewChannelPagerProps {
  /** The channels the drawn slot carries, in the pager's own order. */
  readonly channels: readonly NotificationChannel[];
  readonly channel: NotificationChannel;
  /** A vertical stack for a rail; the wizard's pane keeps the horizontal tabs. */
  readonly vertical?: boolean;
  onChannelChange(channel: NotificationChannel): void;
}

/**
 * The channel pager on its own: **one tab per channel the slot carries**, with
 * the same names and the same selection semantics wherever it is drawn.
 *
 * It is a seam, not a second pager (round `preview-dialog-rail`): the page
 * dialog moves its toggles into the right rail the signed 29 v22 drawing shows,
 * while the wizard's Preview step keeps the horizontal tabs above the block.
 * Both read this component, so a channel list cannot drift between them.
 */
export function PreviewChannelPager({
  channels,
  channel,
  vertical = false,
  onChannelChange,
}: PreviewChannelPagerProps) {
  return (
    <TabList
      selectedValue={channel}
      onTabSelect={(_, data) => onChannelChange(data.value as NotificationChannel)}
      aria-label="Preview channels"
      vertical={vertical}
    >
      {channels.map((candidate) => (
        <Tab key={candidate} value={candidate}>
          {channelLabel(candidate)}
        </Tab>
      ))}
    </TabList>
  );
}

export interface TemplatePreviewBlocksProps {
  /** The read, as the API answered it. */
  readonly preview: NotificationTemplatePreview;
  /** The slot drawn; its channels drive the pager. */
  readonly slotId: string;
  readonly channel: NotificationChannel;
  onChannelChange(channel: NotificationChannel): void;
  /** The sample event's name and instant, drawn as the labelled sample. */
  readonly sampleName: string | null;
  /** A short note for the block's head - the revision and what draws the email. */
  readonly headNote?: string | null;
  /** The Full-preview door's target: outlined briefly, reduced motion honoured. */
  readonly highlighted?: boolean;
  /** Draw the pager above the block; the page dialog hosts it in its rail. */
  readonly showPager?: boolean;
}

export function TemplatePreviewBlocks({
  preview,
  slotId,
  channel,
  onChannelChange,
  sampleName,
  headNote,
  highlighted = false,
  showPager = true,
}: TemplatePreviewBlocksProps) {
  const styles = usePreviewStyles();
  const slots = useMemo(() => previewSlots(preview), [preview]);
  const entry = slots.find((candidate) => candidate.slotId === slotId);
  const channels = entry?.channels ?? [];
  const block = previewBlock(preview, slotId, channel);

  return (
    <div className={styles.root}>
      {showPager ? (
        <PreviewChannelPager
          channels={channels}
          channel={channel}
          onChannelChange={onChannelChange}
        />
      ) : null}

      {block ? (
        <article
          className={highlighted ? `${styles.block} ${styles.blockHighlighted}` : styles.block}
          aria-label={`${channelLabel(channel)} preview`}
          data-preview-highlighted={highlighted ? 'true' : 'false'}
        >
          <div className={styles.blockHead}>
            <Text weight="semibold">{channelLabel(channel)}</Text>
            <Badge appearance="tint" color="informative" size="small">
              {`${recipientsFor(preview, channel)} recipients`}
            </Badge>
            {headNote ? <Text className={styles.blockHeadNote}>{headNote}</Text> : null}
          </div>

          <div className={styles.sampleHead}>
            <span className={styles.sampleLabel}>Sample</span>
            <span>{sampleName ?? 'No event matches this Applies to'}</span>
            <span className={styles.sampleWho}>writes nothing</span>
          </div>

          {channel === 'email' ? (
            <EmailBlock block={block} />
          ) : channel === 'sms' ? (
            <SmsBlock block={block} preview={preview} />
          ) : channel === 'ussd' ? (
            <InboxBlock block={block} />
          ) : (
            <WhatsappBlock block={block} />
          )}

          <Text className={styles.caption}>
            Sent to Sample recipient - the event&apos;s real values, and nothing is written or sent.
          </Text>
        </article>
      ) : (
        <Text className={styles.empty}>
          {`This slot carries no ${channelLabel(channel)} block.`}
        </Text>
      )}
    </div>
  );
}

function EmailBlock({ block }: { readonly block: NotificationTemplatePreviewBlock }) {
  const styles = usePreviewStyles();
  return (
    <>
      {block.subject ? (
        <Text className={styles.subject}>
          <span className={styles.caption}>Subject</span>
          {block.subject}
        </Text>
      ) : null}
      {block.html ? (
        <iframe
          className={styles.emailFrame}
          // A sandbox with no tokens: no scripts, no forms, no same-origin reach
          // into the officer's session (FR-78). The document is the server's.
          sandbox=""
          srcDoc={block.html}
          title="The email as it sends, in a sandboxed frame"
        />
      ) : (
        <Text className={styles.bodyText}>{block.body}</Text>
      )}
    </>
  );
}

function SmsBlock({
  block,
  preview,
}: {
  readonly block: NotificationTemplatePreviewBlock;
  readonly preview: NotificationTemplatePreview;
}) {
  const styles = usePreviewStyles();
  const range = preview.smsSegmentRange;
  return (
    <>
      <Text className={styles.bodyText}>{block.body}</Text>
      <Text className={styles.caption}>
        {`${range.min}–${range.max} SMS segments - measured over the audience's shortest and longest names`}
      </Text>
    </>
  );
}

function InboxBlock({ block }: { readonly block: NotificationTemplatePreviewBlock }) {
  const styles = usePreviewStyles();
  const screens = block.screens.length > 0 ? block.screens : [block.body];
  return (
    <>
      <ul className={styles.screens} aria-label="Handset screens">
        {screens.map((screen, index) => (
          <li key={`${index}-${screen.slice(0, 12)}`} className={styles.screen}>
            <span className={styles.screenIndex}>{`Screen ${index + 1} of ${screens.length}`}</span>
            {screen}
          </li>
        ))}
      </ul>
      <Text className={styles.caption}>
        {`${screens.length} handset screen${screens.length === 1 ? '' : 's'} - the inbox body is the SMS body unless the slot owns one`}
      </Text>
    </>
  );
}

function WhatsappBlock({ block }: { readonly block: NotificationTemplatePreviewBlock }) {
  const styles = usePreviewStyles();
  const parameters = whatsappParameters(block.body);
  return (
    <>
      {block.templateName ? (
        <>
          <Text className={styles.caption}>Template</Text>
          <Text className={styles.whatsappName}>{block.templateName}</Text>
        </>
      ) : null}
      {block.headerMediaUrl ? (
        <img
          className={styles.headerMedia}
          src={block.headerMediaUrl}
          alt="The plan's poster, drawn as the WhatsApp header"
        />
      ) : (
        // The labelled stand-in the read's own email block draws when no design
        // resolves: a label and a caption, never a URL and never the token.
        <div className={styles.sampleFlier}>
          <span className={styles.sampleFlierLabel}>Sample flier</span>
          <Text className={styles.caption}>This event&apos;s plan carries no design yet.</Text>
        </div>
      )}
      <ul className={styles.parameters} aria-label="WhatsApp parameters">
        {parameters.map((parameter, index) => (
          <li key={`${index}-${parameter.slice(0, 12)}`} className={styles.parameter}>
            <span className={styles.parameterSlot}>{`${index + 1}.`}</span>
            {parameter}
          </li>
        ))}
      </ul>
      <Text className={styles.caption}>
        The approved template&apos;s parameters in order - the provider sets the final spacing.
      </Text>
    </>
  );
}

/** The slot's chooser label: the kind and its position in the schedule. */
export function previewSlotLabel(entry: PreviewSlotEntry, position: number): string {
  return entry.kind ? `${slotKindLabel(entry.kind)} · slot ${position}` : `Slot ${position}`;
}

/**
 * The slot's resolution in the officer's words (FR-78's three branches): a
 * `revision` anchor resolves at the act of revising; an occurrence anchor with no
 * live instant reads so, with its count; anything else names the instant it
 * resolves and how many live instants it has. The dialog and the wizard's
 * Preview step read one function, so the two surfaces cannot drift.
 */
export function previewSlotResolutionText(
  entry: Pick<PreviewSlotEntry, 'anchor' | 'offsetMinutes' | 'resolvedAt' | 'occurrenceCount'>,
  format: { formatInstant(value: string | null | undefined): string },
): string {
  if (!entry.anchor || entry.offsetMinutes === null) {
    return entry.resolvedAt ? `resolves ${format.formatInstant(entry.resolvedAt)}` : '';
  }
  const words = offsetInWords(entry.anchor, entry.offsetMinutes);
  if (entry.anchor === 'revision') return `${words} · resolves at the revise instant`;
  if (!entry.resolvedAt) {
    return entry.anchor.startsWith('occurrence')
      ? `${words} · no live occurrence yet`
      : `${words} · waits for a matching event`;
  }
  const instant = `resolves ${format.formatInstant(entry.resolvedAt)}`;
  const count =
    entry.occurrenceCount === null
      ? ''
      : ` · ${entry.occurrenceCount} live instant${entry.occurrenceCount === 1 ? '' : 's'}`;
  return `${words} · ${instant}${count}`;
}
