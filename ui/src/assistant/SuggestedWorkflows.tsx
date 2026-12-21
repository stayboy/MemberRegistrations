import {
  Button,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  Text,
  Tooltip,
  makeStyles,
  mergeClasses,
  tokens,
} from '@fluentui/react-components';
import { ChatRegular } from '@fluentui/react-icons';
import { useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAssistant } from './AssistantProvider';
import type { AssistantCapability } from './capabilities';
import { routeDescriptor } from './routes';
import { ViewMoreDialog } from './ViewMoreDialog';

const useStyles = makeStyles({
  block: {
    position: 'relative',
    marginTop: 'auto',
    marginInline: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalXS}`,
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  blockCollapsed: {
    marginInline: 0,
    padding: `${tokens.spacingVerticalS} 0`,
    display: 'flex',
    justifyContent: 'center',
  },
  overline: {
    display: 'block',
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
    fontWeight: tokens.fontWeightSemibold,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
  },
  heading: {
    display: 'block',
    marginBlock: '2px 6px',
    fontSize: tokens.fontSizeBase200,
    fontWeight: tokens.fontWeightSemibold,
  },
  actions: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    maxHeight: '45vh',
    overflowY: 'auto',
  },
  entry: {
    justifyContent: 'flex-start',
    whiteSpace: 'normal',
    textAlign: 'left',
    lineHeight: '1.3',
    maxHeight: '2.6em',
    overflow: 'hidden',
    display: '-webkit-box',
    WebkitLineClamp: 2,
    WebkitBoxOrient: 'vertical',
    paddingInline: tokens.spacingHorizontalXS,
  },
  more: {
    justifyContent: 'flex-start',
    color: tokens.colorBrandForeground1,
    fontWeight: tokens.fontWeightSemibold,
  },
  rail: {
    width: '34px',
    height: '34px',
    minWidth: '34px',
  },
});

/**
 * The sidebar Assistant block (AC-2/AC-3). Expanded at 260 px it lists up to
 * five eligible workflows plus `View more...`; the 56 px rail and a narrow
 * viewport collapse it to one named icon button whose Fluent Menu lists the
 * same entries plus `Open Assistant`.
 *
 * A click is a suggestion only: it opens the panel with the registry pre-prompt
 * and never issues a write.
 */
export function SuggestedWorkflows({ collapsed }: { collapsed: boolean }) {
  const styles = useStyles();
  const assistant = useAssistant();
  const { pathname } = useLocation();
  // The dialog remembers the route it opened on, so a route change closes it
  // without an effect (AC-2/AC-3).
  const [dialogPath, setDialogPath] = useState<string | null>(null);
  const dialogOpen = dialogPath === pathname;
  const moreRef = useRef<HTMLButtonElement>(null);
  const railRef = useRef<HTMLButtonElement>(null);
  const descriptor = routeDescriptor(assistant.routePattern);
  const pageLabel = assistant.pageContext?.memberNo
    ? `Member ${assistant.pageContext.memberNo}${
        assistant.pageContext.displayLabel ? ` · ${assistant.pageContext.displayLabel}` : ''
      }`
    : (descriptor?.label ?? 'This page');

  function select(capability: AssistantCapability): void {
    assistant.runCapability(capability.id);
  }

  function closeDialog(): void {
    setDialogPath(null);
    (moreRef.current ?? railRef.current)?.focus();
  }

  const dialog = (
    <ViewMoreDialog
      key={dialogOpen ? 'open' : 'closed'}
      open={dialogOpen}
      pageLabel={pageLabel}
      capabilities={assistant.sidebar.all}
      onSelect={(capability) => {
        setDialogPath(null);
        select(capability);
      }}
      onClose={closeDialog}
    />
  );

  if (collapsed) {
    return (
      <section
        className={mergeClasses(styles.block, styles.blockCollapsed)}
        role="region"
        aria-label="Assistant"
      >
        <Menu>
          <MenuTrigger disableButtonEnhancement>
            <Tooltip content="Suggested Workflows" relationship="label" withArrow>
              <Button
                ref={railRef}
                className={styles.rail}
                appearance="subtle"
                icon={<ChatRegular />}
                aria-label="Suggested Workflows"
              />
            </Tooltip>
          </MenuTrigger>
          <MenuPopover>
            <MenuList aria-label="Suggested Workflows">
              {assistant.sidebar.shown.map((capability) => (
                <MenuItem key={capability.id} onClick={() => select(capability)}>
                  {capability.label}
                </MenuItem>
              ))}
              {assistant.sidebar.hasMore ? (
                <MenuItem onClick={() => setDialogPath(pathname)}>View more...</MenuItem>
              ) : null}
              <MenuItem onClick={assistant.openPanel}>Open Assistant</MenuItem>
            </MenuList>
          </MenuPopover>
        </Menu>
        {dialog}
      </section>
    );
  }

  return (
    <section className={styles.block} role="region" aria-label="Assistant">
      <span className={styles.overline}>Assistant</span>
      <Text as="h2" className={styles.heading} id="assistant-block-heading">
        Suggested Workflows
      </Text>
      <div className={styles.actions}>
        {assistant.sidebar.shown.map((capability) => (
          <Button
            key={capability.id}
            className={styles.entry}
            appearance="subtle"
            onClick={() => select(capability)}
          >
            {capability.label}
          </Button>
        ))}
        {assistant.sidebar.hasMore ? (
          <Button
            ref={moreRef}
            className={mergeClasses(styles.entry, styles.more)}
            appearance="subtle"
            onClick={() => setDialogPath(pathname)}
          >
            View more...
          </Button>
        ) : null}
      </div>
      {dialog}
    </section>
  );
}
