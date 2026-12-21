import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GuidedFlowBlock } from './GuidedFlowBlock';
import { ADD_MEMBER_FLOW } from './declarations';
import { startFlow, type AssistantFlowState } from './engine';

/** The closed renderer's open/retry and error lifecycle (AC-23; decision 20). */
describe('GuidedFlowBlock lifecycle', () => {
  const formatDate = (value: string): string => value;

  it('renders a failed Open action inline and lets the same button retry', async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const flow: AssistantFlowState = {
      ...startFlow(ADD_MEMBER_FLOW),
      status: 'complete',
    };

    render(
      <GuidedFlowBlock
        flow={flow}
        declaration={ADD_MEMBER_FLOW}
        formatDate={formatDate}
        openStatus="failed"
        openError="The owning surface could not be opened. Try again."
        onChange={vi.fn()}
        onContinue={vi.fn()}
        onBack={vi.fn()}
        onEditAnswers={vi.fn()}
        onRetry={vi.fn()}
        onCancel={vi.fn()}
        onOpen={onOpen}
      />,
    );

    expect(screen.getByText('The owning surface could not be opened. Try again.')).toBeVisible();
    const open = screen.getByRole('button', { name: 'Open Member Form' });
    expect(open).toBeEnabled();
    await user.click(open);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('renders the error lifecycle with Retry and Close', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const onCancel = vi.fn();
    const flow: AssistantFlowState = { ...startFlow(ADD_MEMBER_FLOW), status: 'error' };

    render(
      <GuidedFlowBlock
        flow={flow}
        declaration={ADD_MEMBER_FLOW}
        formatDate={formatDate}
        onChange={vi.fn()}
        onContinue={vi.fn()}
        onBack={vi.fn()}
        onEditAnswers={vi.fn()}
        onRetry={onRetry}
        onCancel={onCancel}
        onOpen={vi.fn()}
      />,
    );

    expect(screen.getByTestId('assistant-flow-error')).toHaveTextContent(
      'The flow could not start',
    );
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('wires Back to the last step and Edit Answers to the first step', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    const onEditAnswers = vi.fn();
    const flow: AssistantFlowState = { ...startFlow(ADD_MEMBER_FLOW), status: 'complete' };

    render(
      <GuidedFlowBlock
        flow={flow}
        declaration={ADD_MEMBER_FLOW}
        formatDate={formatDate}
        onChange={vi.fn()}
        onContinue={vi.fn()}
        onBack={onBack}
        onEditAnswers={onEditAnswers}
        onRetry={vi.fn()}
        onCancel={vi.fn()}
        onOpen={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Edit Answers' }));
    expect(onEditAnswers).toHaveBeenCalledTimes(1);
  });
});
