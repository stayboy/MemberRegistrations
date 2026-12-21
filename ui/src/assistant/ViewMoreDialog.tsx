import { Button, Input, Text, makeStyles, tokens } from '@fluentui/react-components';
import { SearchRegular } from '@fluentui/react-icons';
import { useEffect, useRef, useState } from 'react';
import { DialogShell } from '../components/DialogShell';
import type { AssistantCapability } from './capabilities';

const PAGE_SIZE = 4;

const useStyles = makeStyles({
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    minWidth: '520px',
    maxWidth: '620px',
  },
  context: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    margin: 0,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: tokens.spacingHorizontalS,
    minHeight: '152px',
    alignItems: 'stretch',
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    gap: '3px',
    minHeight: '68px',
    height: 'auto',
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalS}`,
    textAlign: 'left',
    whiteSpace: 'normal',
  },
  cardTitle: {
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase200,
  },
  cardDescription: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
  },
  pager: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
  },
  empty: {
    gridColumn: '1 / -1',
    color: tokens.colorNeutralForeground3,
    padding: tokens.spacingVerticalM,
  },
});

/**
 * The `View more...` `DialogShell` (owner, 2026-12-19): all eligible workflows
 * for the page as a two-column context-card grid, a `Search workflows` box and
 * a four-card pager. Search filters Title Case label and one-line description
 * with a case-insensitive trimmed substring and resets to page 1; a no-match
 * search keeps the dialog open, hides the pager and says so; Close returns focus
 * to the trigger.
 */
export function ViewMoreDialog({
  open,
  pageLabel,
  capabilities,
  onSelect,
  onClose,
}: {
  open: boolean;
  pageLabel: string;
  capabilities: readonly AssistantCapability[];
  onSelect(capability: AssistantCapability): void;
  onClose(): void;
}) {
  const styles = useStyles();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  const normalised = search.trim().toLowerCase();
  const filtered = normalised
    ? capabilities.filter(
        (capability) =>
          capability.label.toLowerCase().includes(normalised) ||
          capability.description.toLowerCase().includes(normalised),
      )
    : capabilities;
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pages - 1);
  const pageItems = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
  const pager = filtered.length > 0;

  return (
    <DialogShell
      open={open}
      title="Suggested Workflows"
      cancelLabel="Close"
      onCancel={onClose}
      contentClassName={styles.body}
      actionsContent={
        pager ? (
          <div className={styles.pager} aria-label="Workflow pages">
            <Button
              appearance="secondary"
              size="small"
              aria-label="Previous page"
              disabled={safePage === 0}
              onClick={() => setPage(Math.max(0, safePage - 1))}
            >
              Prev
            </Button>
            <Text size={200}>
              Page {safePage + 1} of {pages}
            </Text>
            <Button
              appearance="secondary"
              size="small"
              aria-label="Next page"
              disabled={safePage >= pages - 1}
              onClick={() => setPage(Math.min(pages - 1, safePage + 1))}
            >
              Next
            </Button>
          </div>
        ) : null
      }
    >
      <p className={styles.context}>{pageLabel}</p>
      <Input
        ref={searchRef}
        type="search"
        aria-label="Search workflows"
        placeholder="Search workflows"
        contentBefore={<SearchRegular />}
        value={search}
        onChange={(_, data) => {
          setSearch(data.value);
          setPage(0);
        }}
      />
      <div className={styles.grid}>
        {pageItems.length === 0 ? (
          <Text className={styles.empty}>No workflow matches that search.</Text>
        ) : (
          pageItems.map((capability) => (
            <Button
              key={capability.id}
              className={styles.card}
              appearance="secondary"
              onClick={() => onSelect(capability)}
            >
              <span className={styles.cardTitle}>{capability.label}</span>
              <span className={styles.cardDescription}>{capability.description}</span>
            </Button>
          ))
        )}
      </div>
    </DialogShell>
  );
}
