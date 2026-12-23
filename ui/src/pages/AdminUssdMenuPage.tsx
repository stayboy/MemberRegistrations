import {
  Badge,
  Button,
  Checkbox,
  Field,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  Textarea,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import {
  ArrowClockwiseRegular,
  ChevronDownRegular,
  ChevronRightRegular,
} from '@fluentui/react-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { isUnauthorized, problemCode } from '../api/errors';
import {
  blockUssdScreens,
  getUssdMenu,
  unblockUssdScreen,
  type UssdMenuDomain,
} from '../api/ussdMenu';
import { useSession } from '../auth/SessionProvider';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DialogShell } from '../components/DialogShell';
import { PageFrame } from '../components/PageFrame';
import { useDateTimeFormat } from '../shell/DateTimeProvider';

const useStyles = makeStyles({
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  panel: {
    display: 'flex',
    flexDirection: 'column',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    overflow: 'hidden',
  },
  panelHead: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  panelTitle: {
    margin: 0,
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
  },
  meta: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
  },
  tableWrap: {
    width: '100%',
    overflowX: 'auto',
  },
  domainCell: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    fontWeight: tokens.fontWeightSemibold,
  },
  childCell: {
    paddingLeft: '34px',
  },
  stateCell: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    flexWrap: 'wrap',
  },
  hiddenNote: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorPaletteRedForeground1,
    fontWeight: tokens.fontWeightSemibold,
  },
  selectedNote: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorBrandForeground1,
  },
  bulk: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  hint: {
    margin: 0,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
  },
  panelFoot: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    padding: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalM}`,
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground3,
  },
  state: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: tokens.spacingVerticalS,
    padding: tokens.spacingVerticalXXL,
  },
  emptyAudit: {
    padding: `${tokens.spacingVerticalL} ${tokens.spacingHorizontalM}`,
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase300,
  },
  batchStart: {
    td: {
      borderTop: `2px solid ${tokens.colorNeutralStroke2}`,
    },
  },
  dialogBody: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    minWidth: 0,
  },
  dialogList: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    maxHeight: '300px',
    overflowY: 'auto',
    paddingRight: tokens.spacingHorizontalXS,
  },
  dialogGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  dialogGroupHead: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
  },
  dialogGroupCount: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
  },
  dialogScreen: {
    paddingLeft: tokens.spacingHorizontalL,
  },
  dialogText: {
    margin: 0,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
  },
  dialogConsequence: {
    margin: 0,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground1,
  },
  screenUnblock: {
    minWidth: 'auto',
  },
});

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return 'Check the API connection and try again.';
}

function stateWord(state: UssdMenuDomain['state']): string {
  if (state === 'blocked') return 'Blocked';
  if (state === 'partial') return 'Partial';
  return 'Open';
}

function stateNote(domain: UssdMenuDomain): string {
  if (domain.state === 'blocked') return `${domain.blockedCount} of ${domain.childCount} hidden`;
  if (domain.state === 'partial') return `${domain.blockedCount} of ${domain.childCount} hidden`;
  return '';
}

function screenOrder(domains: readonly UssdMenuDomain[], selected: ReadonlySet<string>): string[] {
  const keys: string[] = [];
  for (const domain of domains) {
    for (const screen of domain.screens) {
      if (selected.has(screen.key)) keys.push(screen.key);
    }
  }
  return keys;
}

function snapshotStates(domains: readonly UssdMenuDomain[]): Map<string, string> {
  return new Map(domains.map((domain) => [domain.key, `${domain.state}:${domain.blockedCount}`]));
}

/**
 * Admin / USSD menu (round 3): the church-wide landing for the member-menu
 * blocks. The seven domains are a two-level tree: parent-domain and child-screen
 * selection with tri-state checkboxes, one shared required reason per batch,
 * atomic server refusal, per-screen unblock with no reason, and the append-only
 * audit history below. The table and history are officer-side only; the budget
 * reason never reaches a member.
 */
export function AdminUssdMenuPage() {
  const styles = useStyles();
  const queryClient = useQueryClient();
  const { baseUrl, session, signOut } = useSession();
  const { formatInstant } = useDateTimeFormat();
  const token = session?.token ?? '';
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [serverReasonError, setServerReasonError] = useState<string | null>(null);
  const [blockError, setBlockError] = useState<{ code: string | null; message: string } | null>(
    null,
  );
  const [success, setSuccess] = useState<{ title: string; body: string } | null>(null);
  const [writeError, setWriteError] = useState<string | null>(null);
  const [unblockTarget, setUnblockTarget] = useState<{
    screenKey: string;
    screenLabel: string;
    domainLabel: string;
  } | null>(null);

  const query = useQuery({
    queryKey: ['ussd-menu', baseUrl],
    queryFn: () => getUssdMenu(baseUrl, token),
    enabled: Boolean(token),
  });

  if (isUnauthorized(query.error)) void signOut();

  const landing = query.data;
  const domains = useMemo(() => landing?.domains ?? [], [landing]);

  const openScreenKeys = useMemo(
    () =>
      domains.flatMap((domain) =>
        domain.screens.filter((screen) => !screen.blocked).map((s) => s.key),
      ),
    [domains],
  );
  const selectedKeys = useMemo(() => screenOrder(domains, selected), [domains, selected]);
  const openKeySet = useMemo(() => new Set(openScreenKeys), [openScreenKeys]);
  const selectedOpenKeys = useMemo(
    () => selectedKeys.filter((key) => openKeySet.has(key)),
    [selectedKeys, openKeySet],
  );
  const allOpenSelected =
    openScreenKeys.length > 0 && selectedOpenKeys.length === openScreenKeys.length;
  const someOpenSelected = selectedOpenKeys.length > 0 && !allOpenSelected;

  const trimmedReason = reason.trim();
  const clientReasonError =
    trimmedReason.length === 0
      ? 'A reason is required before you can block.'
      : trimmedReason.length > 500
        ? 'The reason must be at most 500 characters.'
        : null;
  const reasonError = serverReasonError ?? (blockDialogOpen ? clientReasonError : null);
  const canConfirmBlock = selectedKeys.length > 0 && clientReasonError === null;

  function toggleScreen(screenKey: string): void {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(screenKey)) next.delete(screenKey);
      else next.add(screenKey);
      return next;
    });
    setServerReasonError(null);
  }

  function toggleDomain(domain: UssdMenuDomain): void {
    if (domain.state === 'blocked') return;
    const open = domain.screens.filter((screen) => !screen.blocked).map((screen) => screen.key);
    const allSelected = open.every((key) => selected.has(key));
    setSelected((previous) => {
      const next = new Set(previous);
      for (const key of open) {
        if (allSelected) next.delete(key);
        else next.add(key);
      }
      return next;
    });
    setServerReasonError(null);
  }

  function toggleAllOpen(): void {
    setSelected((previous) => {
      if (allOpenSelected) {
        const next = new Set(previous);
        for (const key of openScreenKeys) next.delete(key);
        return next;
      }
      const next = new Set(previous);
      for (const key of openScreenKeys) next.add(key);
      return next;
    });
    setServerReasonError(null);
  }

  function toggleExpanded(domainKey: string): void {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(domainKey)) next.delete(domainKey);
      else next.add(domainKey);
      return next;
    });
  }

  function openBlockDialog(): void {
    if (selectedKeys.length === 0) return;
    setBlockError(null);
    setServerReasonError(null);
    setBlockDialogOpen(true);
  }

  function closeBlockDialog(): void {
    if (blockMutation.isPending) return;
    setBlockDialogOpen(false);
    setBlockError(null);
    setServerReasonError(null);
  }

  function blockSuccessBody(
    blockedKeys: readonly string[],
    before: readonly UssdMenuDomain[],
  ): { title: string; body: string } {
    const newlyBlocked = new Set(blockedKeys);
    const parts: string[] = [];
    for (const domain of before) {
      const blockedCount = domain.screens.filter(
        (screen) => screen.blocked || newlyBlocked.has(screen.key),
      ).length;
      if (blockedCount === domain.blockedCount) continue;
      if (blockedCount === domain.childCount) parts.push(`${domain.label} is gone`);
      else
        parts.push(
          `${domain.label} keeps ${domain.childCount - blockedCount} of ${domain.childCount} screens`,
        );
    }
    return {
      title: `${blockedKeys.length} ${blockedKeys.length === 1 ? 'screen' : 'screens'} blocked.`,
      body: `${parts.join(', ')}; no notice is shown.`,
    };
  }

  async function reportStaleSelection(error: unknown, before: Map<string, string>): Promise<void> {
    const detail = errorMessage(error);
    const fresh = await query.refetch();
    const changed = (fresh.data?.domains ?? [])
      .filter((domain) => before.get(domain.key) !== `${domain.state}:${domain.blockedCount}`)
      .map((domain) => `${domain.label} is now ${stateWord(domain.state)}`);
    setBlockError({
      code: 'stale_selection',
      message:
        changed.length > 0
          ? `The selection changed: ${changed.join(', ')}. The list and history have been refreshed; review the selection and try again.`
          : detail,
    });
  }

  const blockMutation = useMutation({
    mutationFn: (input: { screenKeys: string[]; reason: string }) =>
      blockUssdScreens(baseUrl, token, input),
    onSuccess: (result) => {
      const before = domains;
      setSuccess(blockSuccessBody(result.blocked, before));
      setBlockDialogOpen(false);
      setSelected(new Set());
      setReason('');
      setBlockError(null);
      setServerReasonError(null);
      setWriteError(null);
      void queryClient.invalidateQueries({ queryKey: ['ussd-menu', baseUrl] });
    },
    onError: (error) => {
      const code = problemCode(error);
      const message = errorMessage(error);
      if (code === 'reason_required' || code === 'reason_too_long') {
        setServerReasonError(
          code === 'reason_required'
            ? 'A reason is required before you can block.'
            : 'The reason must be at most 500 characters.',
        );
        return;
      }
      if (code === 'stale_selection') {
        setBlockError({ code, message });
        const before = snapshotStates(domains);
        void reportStaleSelection(error, before);
        return;
      }
      setBlockError({ code, message });
    },
  });

  const unblockMutation = useMutation({
    mutationFn: (screenKey: string) => unblockUssdScreen(baseUrl, token, { screenKey }),
    onSuccess: (result, screenKey) => {
      const target = unblockTarget;
      const screen = target ?? { screenKey, screenLabel: screenKey, domainLabel: 'USSD menu' };
      setUnblockTarget(null);
      setSuccess({
        title: `${result.unblocked.length} ${result.unblocked.length === 1 ? 'screen' : 'screens'} unblocked.`,
        body: `${screen.domainLabel} · ${screen.screenLabel} returns to the member USSD menu silently; no notice is shown.`,
      });
      setWriteError(null);
      setSelected((previous) => {
        const next = new Set(previous);
        next.delete(screenKey);
        return next;
      });
      void queryClient.invalidateQueries({ queryKey: ['ussd-menu', baseUrl] });
    },
    onError: (error) => {
      setUnblockTarget(null);
      setWriteError(errorMessage(error));
    },
  });

  const audit = landing?.audit ?? [];
  const totalScreens = domains.reduce((sum, domain) => sum + domain.childCount, 0);
  const blockedScreens = domains.reduce((sum, domain) => sum + domain.blockedCount, 0);

  const dialogGroups = useMemo(() => {
    if (!blockDialogOpen) return [];
    return domains
      .map((domain) => ({
        domain,
        screens: domain.screens.filter((screen) => selected.has(screen.key)),
      }))
      .filter((group) => group.screens.length > 0);
  }, [blockDialogOpen, domains, selected]);

  return (
    <PageFrame
      sectionId="admin"
      title="USSD menu"
      submenu="USSD menu"
      description="USSD is charged per session by the carrier; that reason is officer-side only and never reaches a member."
      actions={[
        {
          id: 'refresh',
          kind: 'utility',
          label: 'Refresh',
          icon: <ArrowClockwiseRegular />,
          onSelect: () => {
            void query.refetch();
          },
          disabled: query.isFetching,
        },
      ]}
    >
      <div className={styles.page}>
        {success ? (
          <MessageBar intent="success">
            <MessageBarBody>
              <MessageBarTitle>{success.title}</MessageBarTitle>
              {success.body}
            </MessageBarBody>
          </MessageBar>
        ) : null}

        {writeError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>The change was not saved</MessageBarTitle>
              {writeError}
            </MessageBarBody>
          </MessageBar>
        ) : null}

        {query.isError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>USSD menu could not be loaded</MessageBarTitle>
              {errorMessage(query.error)}
              <Button
                size="small"
                appearance="transparent"
                onClick={() => {
                  void query.refetch();
                }}
              >
                Retry
              </Button>
            </MessageBarBody>
          </MessageBar>
        ) : null}

        <section className={styles.panel} aria-labelledby="ussd-domains-title">
          <div className={styles.panelHead}>
            <h2 id="ussd-domains-title" className={styles.panelTitle}>
              Domains
            </h2>
            <span className={styles.meta}>
              {`${domains.length} domains · ${totalScreens} child screens · ${blockedScreens} blocked · ${selectedKeys.length} selected`}
            </span>
          </div>
          {query.isPending ? (
            <div className={styles.state}>
              <Spinner label="Loading USSD menu." />
            </div>
          ) : landing ? (
            <>
              <div className={styles.tableWrap}>
                <Table size="small" aria-label="USSD domains">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>
                        <Checkbox
                          aria-label="Select all open screens"
                          checked={allOpenSelected ? true : someOpenSelected ? 'mixed' : false}
                          disabled={openScreenKeys.length === 0}
                          onChange={toggleAllOpen}
                        />
                      </TableHeaderCell>
                      <TableHeaderCell>Domain or screen</TableHeaderCell>
                      <TableHeaderCell>Child screens</TableHeaderCell>
                      <TableHeaderCell>State</TableHeaderCell>
                      <TableHeaderCell>Action</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {domains.map((domain) => {
                      const open = domain.screens.filter((screen) => !screen.blocked);
                      const chosen = open.filter((screen) => selected.has(screen.key));
                      const parentChecked =
                        domain.state === 'blocked'
                          ? false
                          : open.length > 0 && chosen.length === open.length
                            ? true
                            : chosen.length > 0
                              ? 'mixed'
                              : false;
                      const isExpanded = expanded.has(domain.key);
                      return [
                        <TableRow key={domain.key}>
                          <TableCell>
                            <Checkbox
                              aria-label={`Select all ${domain.label} screens`}
                              checked={parentChecked}
                              disabled={domain.state === 'blocked'}
                              onChange={() => toggleDomain(domain)}
                            />
                          </TableCell>
                          <TableCell>
                            <span className={styles.domainCell}>
                              <Button
                                appearance="subtle"
                                size="small"
                                icon={
                                  isExpanded ? (
                                    <ChevronDownRegular aria-hidden="true" />
                                  ) : (
                                    <ChevronRightRegular aria-hidden="true" />
                                  )
                                }
                                aria-expanded={isExpanded}
                                aria-label={
                                  isExpanded ? `Collapse ${domain.label}` : `Expand ${domain.label}`
                                }
                                onClick={() => toggleExpanded(domain.key)}
                              />
                              {domain.label}
                            </span>
                          </TableCell>
                          <TableCell>{`${domain.childCount} ${domain.childCount === 1 ? 'screen' : 'screens'}`}</TableCell>
                          <TableCell>
                            <span className={styles.stateCell}>
                              <Badge
                                appearance="tint"
                                color={
                                  domain.state === 'blocked'
                                    ? 'warning'
                                    : domain.state === 'partial'
                                      ? 'brand'
                                      : 'success'
                                }
                              >
                                {stateWord(domain.state)}
                              </Badge>
                              {domain.state !== 'open' ? (
                                <span className={styles.hiddenNote}>{stateNote(domain)}</span>
                              ) : null}
                              {chosen.length > 0 ? (
                                <span className={styles.selectedNote}>
                                  {`${chosen.length} selected`}
                                </span>
                              ) : null}
                            </span>
                          </TableCell>
                          <TableCell />
                        </TableRow>,
                        ...(isExpanded
                          ? domain.screens.map((screen) => (
                              <TableRow key={`${domain.key}:${screen.key}`}>
                                <TableCell>
                                  <Checkbox
                                    aria-label={`Select ${domain.label}: ${screen.label}`}
                                    checked={!screen.blocked && selected.has(screen.key)}
                                    disabled={screen.blocked}
                                    onChange={() => toggleScreen(screen.key)}
                                  />
                                </TableCell>
                                <TableCell>
                                  <span className={styles.childCell}>{screen.label}</span>
                                </TableCell>
                                <TableCell />
                                <TableCell />
                                <TableCell>
                                  {screen.blocked ? (
                                    <Button
                                      size="small"
                                      appearance="secondary"
                                      className={styles.screenUnblock}
                                      aria-label={`Unblock ${domain.label}: ${screen.label}`}
                                      onClick={() =>
                                        setUnblockTarget({
                                          screenKey: screen.key,
                                          screenLabel: screen.label,
                                          domainLabel: domain.label,
                                        })
                                      }
                                    >
                                      Unblock
                                    </Button>
                                  ) : null}
                                </TableCell>
                              </TableRow>
                            ))
                          : []),
                      ];
                    })}
                  </TableBody>
                </Table>
              </div>
              <div className={styles.bulk}>
                <p className={styles.hint}>
                  Select a domain to take all of its screens, or individual screens. One reason
                  covers every selected screen; unblocking is per screen.
                </p>
                <Button
                  appearance="primary"
                  disabled={selectedKeys.length === 0 || blockMutation.isPending}
                  onClick={openBlockDialog}
                >
                  {`Block selected (${selectedKeys.length})`}
                </Button>
              </div>
              <div className={styles.panelFoot}>
                <span>
                  Blocking a domain hides all its screens; blocking one screen hides only it. Blocks
                  are silent - no notice is ever shown.
                </span>
                <span>Any officer can block or unblock.</span>
              </div>
            </>
          ) : null}
        </section>

        <section className={styles.panel} aria-labelledby="ussd-history-title">
          <div className={styles.panelHead}>
            <h2 id="ussd-history-title" className={styles.panelTitle}>
              History
            </h2>
            <span className={styles.meta}>
              {landing
                ? audit.length < landing.auditTotal
                  ? `${audit.length} of ${landing.auditTotal} changes · newest first`
                  : `${landing.auditTotal} ${landing.auditTotal === 1 ? 'change' : 'changes'} · newest first`
                : 'newest first'}
            </span>
          </div>
          {query.isPending ? (
            <div className={styles.state}>
              <Spinner label="Loading USSD menu history." />
            </div>
          ) : query.isError && !landing ? (
            <div className={styles.state}>
              <Text>USSD menu history could not be loaded.</Text>
            </div>
          ) : audit.length === 0 ? (
            <div className={styles.emptyAudit}>
              <Text>No menu changes yet</Text>
            </div>
          ) : (
            <>
              <div className={styles.tableWrap}>
                <Table size="small" aria-label="Feature block history">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>When</TableHeaderCell>
                      <TableHeaderCell>Domain</TableHeaderCell>
                      <TableHeaderCell>Screen</TableHeaderCell>
                      <TableHeaderCell>Action</TableHeaderCell>
                      <TableHeaderCell>Officer</TableHeaderCell>
                      <TableHeaderCell>Reason</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {audit.map((entry, index) => (
                      <TableRow
                        key={entry.id}
                        className={
                          index > 0 && audit[index - 1]?.batchId !== entry.batchId
                            ? styles.batchStart
                            : undefined
                        }
                      >
                        <TableCell>{formatInstant(entry.at)}</TableCell>
                        <TableCell>{entry.domainLabel}</TableCell>
                        <TableCell>{entry.screenLabel}</TableCell>
                        <TableCell>
                          <Badge appearance="tint" color={entry.blocked ? 'warning' : 'success'}>
                            {entry.blocked ? 'Blocked' : 'Unblocked'}
                          </Badge>
                        </TableCell>
                        <TableCell>{entry.actor}</TableCell>
                        <TableCell>{entry.reason ?? '-'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
          <div className={styles.panelFoot}>
            <span>
              Append-only: a change is never edited or deleted. Adjacent rows sharing officer,
              reason and time are one batch.
            </span>
            <span>Latest 50</span>
          </div>
        </section>
      </div>

      <DialogShell
        open={blockDialogOpen}
        title={`Block ${selectedKeys.length} ${selectedKeys.length === 1 ? 'screen' : 'screens'}?`}
        contentClassName={styles.dialogBody}
        confirmLabel={`Block ${selectedKeys.length} ${selectedKeys.length === 1 ? 'screen' : 'screens'}`}
        pending={blockMutation.isPending}
        pendingLabel="Blocking."
        closeBlocked={blockMutation.isPending}
        unmountOnClose
        confirmDisabled={!canConfirmBlock || blockMutation.isPending}
        onCancel={closeBlockDialog}
        onConfirm={() => {
          if (!canConfirmBlock) return;
          blockMutation.mutate({
            screenKeys: selectedKeys,
            reason: trimmedReason,
          });
        }}
      >
        <p className={styles.dialogText}>
          This affects every member&apos;s USSD menu until an officer unblocks each screen.
        </p>
        <div className={styles.dialogList} aria-label="Selected menus">
          {dialogGroups.map(({ domain, screens }) => (
            <div key={domain.key} className={styles.dialogGroup}>
              <div className={styles.dialogGroupHead}>
                <strong>{domain.label}</strong>
                <span className={styles.dialogGroupCount}>
                  {`${screens.length} of ${domain.childCount} selected`}
                </span>
              </div>
              {screens.map((screen) => (
                <div key={screen.key} className={styles.dialogScreen}>
                  <Checkbox
                    aria-label={`Block ${domain.label}: ${screen.label}`}
                    label={screen.label}
                    checked={selected.has(screen.key)}
                    onChange={() => toggleScreen(screen.key)}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
        <p className={styles.dialogConsequence}>
          Blocking a domain hides all of its screens; blocking a screen hides only that one. A
          domain disappears when its last open screen is blocked. No notice is shown; the entries
          are simply gone.
        </p>
        <Field
          label="Reason (required)"
          validationState={reasonError ? 'error' : 'none'}
          validationMessage={reasonError ?? undefined}
        >
          <Textarea
            value={reason}
            placeholder="Why these screens are blocked (1-500 characters)"
            resize="vertical"
            aria-invalid={reasonError ? true : undefined}
            onChange={(_, data) => {
              setReason(data.value);
              setServerReasonError(null);
              if (blockError) setBlockError(null);
            }}
          />
        </Field>
        {blockError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>
                {blockError.code === 'stale_selection'
                  ? 'The selection changed'
                  : 'The block was not saved'}
              </MessageBarTitle>
              {blockError.message}
            </MessageBarBody>
          </MessageBar>
        ) : null}
      </DialogShell>

      {unblockTarget !== null ? (
        <ConfirmDialog
          open
          title={`Unblock ${unblockTarget.screenLabel}?`}
          message={`Unblock ${unblockTarget.domainLabel}: ${unblockTarget.screenLabel}? It returns to the member USSD menu silently, and no notice is shown.`}
          confirmLabel="Unblock"
          busy={unblockMutation.isPending}
          unmountOnClose
          onConfirm={() => {
            if (unblockTarget) unblockMutation.mutate(unblockTarget.screenKey);
          }}
          onCancel={() => {
            if (!unblockMutation.isPending) setUnblockTarget(null);
          }}
        />
      ) : null}
    </PageFrame>
  );
}
