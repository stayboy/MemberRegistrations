import {
  Button,
  DrawerBody,
  DrawerHeader,
  DrawerHeaderTitle,
  OverlayDrawer,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { DismissRegular } from '@fluentui/react-icons';
import type { ReactNode } from 'react';

const useStyles = makeStyles({
  surface: {
    maxWidth: '100vw',
  },
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
});

/**
 * The shared drawer shell (round `notifications-deliveries-drawer`, Q7).
 *
 * It is a **presentational** base over Fluent's own `OverlayDrawer` primitives,
 * not a rewrite of them: the open state, the modal trap, the Escape key, the
 * scrim and the ARIA wiring stay Fluent's (AGENTS §16), exactly as `DialogShell`
 * keeps them for dialogs (P-3). A caller brings its own head and body; the shell
 * owns only the frame.
 *
 * It is **state-only**: no route and no URL, so closing returns to the page with
 * its filters, page and scroll intact (FR-51). The first consumer is the member
 * notification drawer (`MemberNotificationDrawer`), which composes this base
 * rather than rendering its own overlay.
 */
export interface DrawerShellProps {
  readonly open: boolean;
  /** The drawer's accessible name, on the overlay surface. */
  readonly label: string;
  /** The head slot: the opening surface's identity, never a second nav. */
  readonly head: ReactNode;
  /** The drawer's body. */
  readonly children: ReactNode;
  /** The end drawer's width; ~700 px is FR-51's drawn frame. */
  readonly width?: number;
  readonly onClose: () => void;
}

export function DrawerShell({
  open,
  label,
  head,
  children,
  width = 700,
  onClose,
}: DrawerShellProps) {
  const styles = useStyles();

  return (
    <OverlayDrawer
      open={open}
      position="end"
      className={styles.surface}
      style={{ width: `${width}px` }}
      aria-label={label}
      onOpenChange={(_, data) => {
        if (!data.open) onClose();
      }}
    >
      <DrawerHeader>
        <DrawerHeaderTitle
          action={
            <Button
              appearance="subtle"
              size="small"
              icon={<DismissRegular />}
              aria-label="Close"
              onClick={onClose}
            />
          }
        >
          {head}
        </DrawerHeaderTitle>
      </DrawerHeader>
      <DrawerBody className={styles.body}>{children}</DrawerBody>
    </OverlayDrawer>
  );
}
