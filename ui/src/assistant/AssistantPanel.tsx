import {
  Button,
  Field,
  Input,
  Text,
  Textarea,
  makeStyles,
  mergeClasses,
  tokens,
} from '@fluentui/react-components';
import { DismissRegular, MicRegular, Speaker2Regular } from '@fluentui/react-icons';
import { useEffect, useRef, useState } from 'react';
import { FindByContactDialog } from '../pages/FindByContactDialog';
import { LogCallDialog } from '../pages/LogCallDialog';
import { memberLabel } from '../format/member';
import { useDateTimeFormat } from '../shell/DateTimeProvider';
import { useAssistant } from './AssistantProvider';
import { AssistantBlockBoundary } from './BlockBoundary';
import { GuidedFlowBlock } from './flow/GuidedFlowBlock';
import { flowFor } from './flow/declarations';
import { routeDescriptor } from './routes';

const NON_FLOW_WIDTH = '420px';
const NON_FLOW_HEIGHT = '560px';
const FLOW_WIDTH = '480px';
const FLOW_HEIGHT = '680px';

const useStyles = makeStyles({
  panel: {
    position: 'fixed',
    right: '20px',
    bottom: '76px',
    display: 'flex',
    flexDirection: 'column',
    width: NON_FLOW_WIDTH,
    height: NON_FLOW_HEIGHT,
    minHeight: '480px',
    maxHeight: '640px',
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
    boxShadow: tokens.shadow28,
    zIndex: 31,
    overflow: 'hidden',
    '@media (max-width: 860px)': {
      top: '56px',
      right: 0,
      bottom: 0,
      left: 0,
      width: 'auto',
      height: 'auto',
      maxHeight: 'none',
      borderRadius: 0,
      borderLeft: 0,
      borderRight: 0,
      borderBottom: 0,
      zIndex: 35,
    },
  },
  flowPanel: {
    width: FLOW_WIDTH,
    height: FLOW_HEIGHT,
    maxHeight: 'none',
  },
  head: {
    flex: 'none',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  title: {
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase300,
  },
  context: {
    display: 'block',
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground3,
    marginTop: '2px',
  },
  headActions: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    flex: 'none',
  },
  thread: {
    flex: 1,
    minHeight: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    padding: tokens.spacingHorizontalM,
    overflowY: 'auto',
  },
  officer: {
    alignSelf: 'flex-end',
    maxWidth: '88%',
    padding: '7px 10px',
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    fontSize: tokens.fontSizeBase200,
  },
  assistant: {
    margin: 0,
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
    whiteSpace: 'pre-wrap',
  },
  choices: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: tokens.spacingVerticalXS,
  },
  proposal: {
    padding: tokens.spacingHorizontalS,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusMedium,
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  proposalRow: {
    display: 'grid',
    gridTemplateColumns: '80px minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
  },
  proposalLabel: {
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground3,
  },
  proposalValue: {
    margin: 0,
    fontSize: tokens.fontSizeBase200,
  },
  proposalSummary: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: `${tokens.spacingVerticalXS} ${tokens.spacingHorizontalS}`,
    margin: 0,
  },
  proposalGroup: {
    display: 'block',
    marginTop: tokens.spacingVerticalXS,
    fontSize: tokens.fontSizeBase100,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground2,
  },
  warning: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
  },
  compose: {
    flex: 'none',
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM} ${tokens.spacingVerticalM}`,
    borderTop: `1px solid ${tokens.colorNeutralStroke2}`,
  },
  pill: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '2px',
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusMedium,
    padding: '2px 4px 2px 10px',
    backgroundColor: tokens.colorNeutralBackground1,
  },
  disclaimer: {
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground3,
  },
  quickPaste: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingHorizontalS,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusMedium,
  },
  live: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
  },
});

/** The floating, non-modal chat window (decision 19/26). */
export function AssistantPanel() {
  const styles = useStyles();
  const assistant = useAssistant();
  const { formatDate } = useDateTimeFormat();
  const [draft, setDraft] = useState('');
  const [pasteState, setPasteState] = useState<{ token: number; text: string }>({
    token: -1,
    text: '',
  });
  // A new Quick Paste pre-step starts with an empty box; the state is keyed to the
  // provider's incrementing token, so reopening never reuses the old text.
  const pasteText = pasteState.token === assistant.pasteToken ? pasteState.text : '';
  const setPasteText = (text: string): void => setPasteState({ token: assistant.pasteToken, text });
  const [openStatusState, setOpenStatusState] = useState<{
    key: string;
    status: 'idle' | 'pending' | 'opened' | 'failed';
  }>({ key: 'none', status: 'idle' });
  const flowKey = assistant.flow
    ? `${assistant.flow.capabilityId}:${assistant.flow.stepIndex}:${assistant.flow.status}`
    : 'none';
  // Back, Edit Answers, a new flow or a reopened summary resets the open status.
  const openStatus = openStatusState.key === flowKey ? openStatusState.status : 'idle';
  const composerRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!assistant.open) return;
    if (assistant.composerFocusNonce === 0) return;
    composerRef.current?.focus();
  }, [assistant.composerFocusNonce, assistant.open]);

  if (!assistant.open) return null;

  const flowDeclaration = assistant.flow ? flowFor(assistant.flow.capabilityId) : null;
  const isFlowPanel =
    assistant.pasteStage ||
    (assistant.flow !== null &&
      assistant.flow.status !== 'cancelled' &&
      assistant.flow.status !== 'error');
  const descriptor = routeDescriptor(assistant.routePattern);
  const contextLine = assistant.pageContext?.memberNo
    ? `Member ${assistant.pageContext.memberNo}${
        assistant.pageContext.displayLabel ? ` · ${assistant.pageContext.displayLabel}` : ''
      }`
    : (descriptor?.label ?? 'This page');

  function send(): void {
    const text = draft;
    setDraft('');
    assistant.submitComposer(text);
  }

  return (
    <section
      className={mergeClasses(styles.panel, isFlowPanel ? styles.flowPanel : '')}
      role="dialog"
      aria-label="Assistant"
      aria-modal="false"
      data-testid="assistant-panel"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          assistant.closePanel();
        }
      }}
    >
      <div className={styles.head}>
        <div>
          <Text className={styles.title}>Assistant</Text>
          <Text className={styles.context}>{contextLine}</Text>
        </div>
        <div className={styles.headActions}>
          {assistant.pasteStage || assistant.flow?.status === 'active' ? (
            <Button appearance="transparent" size="small" onClick={assistant.cancelActiveFlow}>
              Cancel Flow
            </Button>
          ) : null}
          <Button
            appearance="subtle"
            size="small"
            icon={<DismissRegular />}
            aria-label="Close Assistant"
            onClick={assistant.closePanel}
          />
        </div>
      </div>

      <div className={styles.thread}>
        {assistant.blocks.map((block) => (
          <AssistantBlockBoundary key={block.id}>
            {block.kind === 'text' ? (
              <p className={block.role === 'officer' ? styles.officer : styles.assistant}>
                {block.text}
              </p>
            ) : block.kind === 'choice' ? (
              <div className={styles.choices}>
                {block.options.map((option) => (
                  <Button
                    key={option.capabilityId}
                    appearance="secondary"
                    size="small"
                    onClick={() => assistant.runCapability(option.capabilityId)}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            ) : null}
          </AssistantBlockBoundary>
        ))}

        {assistant.pasteStage ? (
          <div className={styles.quickPaste} data-testid="assistant-quick-paste">
            <span className={styles.warning}>Quick Paste</span>
            <Text weight="semibold" size={300}>
              Paste Details
            </Text>
            <Field
              label="Pasted details (one member)"
              hint="Use labelled lines; unrecognised lines are listed, never used."
            >
              <Textarea
                aria-label="Pasted details"
                value={pasteText}
                rows={4}
                onChange={(_, data) => setPasteText(data.value)}
              />
            </Field>
          </div>
        ) : null}

        {assistant.proposal ? (
          <AssistantBlockBoundary>
            <div className={styles.proposal} data-testid="assistant-proposal">
              <Text weight="semibold" size={200}>
                {assistant.proposal.title}
              </Text>
              <dl className={styles.proposalSummary} aria-label="Proposed details">
                {assistant.proposal.summary.map((row) => (
                  <div key={row.label}>
                    <dt className={styles.proposalLabel}>{row.label}</dt>
                    <dd className={styles.proposalValue}>{row.value}</dd>
                  </div>
                ))}
              </dl>
              <Text size={100} className={styles.warning}>
                Edit any field or drop it; dropped fields are not applied.
              </Text>
              {assistant.proposal.fields.map((field, index) => {
                const previousGroup =
                  index === 0 ? undefined : assistant.proposal?.fields[index - 1]?.group;
                return (
                  <div key={field.key}>
                    {field.group && field.group !== previousGroup ? (
                      <span className={styles.proposalGroup}>{field.group}</span>
                    ) : null}
                    <div className={styles.proposalRow}>
                      <span className={styles.proposalLabel}>{field.label}</span>
                      <Input
                        aria-label={field.label}
                        value={field.value}
                        size="small"
                        onChange={(_, data) => assistant.updateProposalField(field.key, data.value)}
                      />
                      <Button
                        appearance="transparent"
                        size="small"
                        aria-label={`Drop ${field.label}`}
                        onClick={() => assistant.dropProposalField(field.key)}
                      >
                        Drop
                      </Button>
                    </div>
                  </div>
                );
              })}
              {assistant.proposal.warnings.map((warning) => (
                <Text key={warning} className={styles.warning}>
                  {warning}
                </Text>
              ))}
              <div className={styles.headActions}>
                <Button
                  appearance="primary"
                  disabled={assistant.proposal.status !== 'proposed'}
                  onClick={assistant.acceptProposal}
                >
                  Use These Details
                </Button>
                <Button
                  appearance="secondary"
                  disabled={assistant.proposal.status !== 'proposed'}
                  onClick={assistant.dismissProposal}
                >
                  Discard
                </Button>
              </div>
            </div>
          </AssistantBlockBoundary>
        ) : null}

        {assistant.pasteStage ? (
          <div className={styles.headActions}>
            <Button appearance="secondary" onClick={() => assistant.quickPaste(pasteText)}>
              Parse Details
            </Button>
            <Button
              appearance="secondary"
              onClick={() => {
                setPasteText('');
                assistant.startFreshPaste();
              }}
            >
              Start Fresh
            </Button>
          </div>
        ) : null}

        {assistant.flow && flowDeclaration ? (
          <AssistantBlockBoundary>
            <GuidedFlowBlock
              flow={assistant.flow}
              declaration={flowDeclaration}
              formatDate={formatDate}
              openStatus={openStatus}
              openError={
                openStatus === 'failed'
                  ? 'The owning surface could not be opened. Try again.'
                  : undefined
              }
              onChange={assistant.setFlowField}
              onContinue={assistant.advanceActiveFlow}
              onBack={assistant.backActiveFlow}
              onEditAnswers={assistant.editFlowAnswers}
              onRetry={assistant.retryActiveFlow}
              onCancel={assistant.cancelActiveFlow}
              onOpen={() => {
                setOpenStatusState({ key: flowKey, status: 'pending' });
                const outcome = assistant.openFlowSurface();
                setOpenStatusState({
                  key: flowKey,
                  status: outcome === 'opened' ? 'opened' : 'failed',
                });
              }}
            />
          </AssistantBlockBoundary>
        ) : null}

        {assistant.memberSearch.loading ? <Text size={200}>Searching members…</Text> : null}
        {assistant.memberSearch.error ? (
          <Text size={200}>{assistant.memberSearch.error}</Text>
        ) : null}
        {assistant.memberSearch.items.map((member) => (
          <div key={member.memberNo} className={styles.choices}>
            <Text size={200}>{memberLabel(member)}</Text>
            <Button
              appearance="secondary"
              size="small"
              onClick={() => assistant.openMember(member.memberNo)}
            >
              Open Member
            </Button>
          </div>
        ))}
        {!assistant.memberSearch.loading &&
        assistant.memberSearch.items.length === 0 &&
        assistant.memberSearch.error === null &&
        assistant.blocks.length === 0 ? (
          <Text size={200} className={styles.warning}>
            Ask for a workflow on this page, or type a member name or number on the Members page.
          </Text>
        ) : null}
      </div>

      <div className={styles.compose}>
        <div className={styles.pill}>
          <Textarea
            ref={composerRef}
            aria-label="Write a message"
            placeholder="Write a message."
            value={draft}
            rows={1}
            resize="none"
            onChange={(_, data) => setDraft(data.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                send();
              }
            }}
          />
          <Button
            appearance="subtle"
            size="small"
            icon={<MicRegular />}
            aria-label="Start voice input"
            title="Not available yet"
            disabled
          />
          <Button
            appearance="subtle"
            size="small"
            icon={<Speaker2Regular />}
            aria-label="Read Aloud"
            title="Not available yet"
            disabled
          />
        </div>
        <Text className={styles.disclaimer}>
          The assistant can make mistakes. Check important details.
        </Text>
      </div>

      <div className={styles.live} aria-live="polite">
        {assistant.announcement}
      </div>

      {assistant.contactGuard !== null ? (
        <FindByContactDialog
          key={assistant.contactGuard}
          open
          initialContact={assistant.contactGuard}
          onOpenChange={(next) => {
            if (!next) assistant.closeContactGuard();
          }}
        />
      ) : null}

      {assistant.logCallDialog ? (
        <LogCallDialog
          assignmentId={assistant.logCallDialog.assignmentId}
          memberName={assistant.logCallDialog.memberName}
          assignedOn={assistant.logCallDialog.assignedOn}
          initial={assistant.logCallDialog.initial}
          onClose={assistant.closeLogCall}
          onLogged={assistant.logCallLogged}
        />
      ) : null}
    </section>
  );
}
