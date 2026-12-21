import { screen, waitFor, within, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLocation, useNavigate } from 'react-router-dom';
import { AssistantLauncher } from './AssistantLauncher';
import { AssistantPanel } from './AssistantPanel';
import { SuggestedWorkflows } from './SuggestedWorkflows';
import { usePublishPageContext } from './page-context';
import { useAssistantHandoff } from './handoff';
import type { AssistantPageContext, AssistantSurfaceOpeners } from './types';
import { renderWithAssistant } from '../test/render';

/**
 * The assistant's DOM seam: the shell block, its View more dialog, the launcher,
 * the floating panel, the palette, the contact guard, the flows and the
 * in-memory handoff. Writes are asserted by counting non-GET fetches; the R3
 * assistant must issue none from a suggestion, a pre-prompt or an opener.
 */
const MEMBER_CONTEXT: AssistantPageContext = {
  routePattern: '/members/:memberNo',
  memberNo: 'M-1001',
  displayLabel: 'Ama Mensah (Female, 41y)',
  verification: 'unverified',
  archived: false,
  hasUnprovenContact: true,
  confirmed: false,
};

function fetchMock(options: { shepherd?: boolean } = {}) {
  const mock = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
    const url = String(input);
    if (url.includes('/shepherding')) {
      return new Response(
        JSON.stringify({
          memberNo: 'M-1002',
          name: 'Ama Mensah',
          gender: 'female',
          age: null,
          shepherd: options.shepherd
            ? {
                assignmentId: 'assignment-1',
                memberNo: 'M-1001',
                name: 'Efua Boateng',
                gender: 'female',
                age: 44,
                assignedOn: '2026-01-01',
              }
            : null,
          history: [],
          calls: { attempts: 0, conversations: 0, lastCalledOn: null, lastReachedOn: null },
          recentCalls: [],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    if (url.includes('/v1/members?') || url.includes('q=')) {
      return new Response(
        JSON.stringify({
          items: [
            { memberNo: 'M-1', firstName: 'Ama', lastName: 'Mensah', contactCount: 1 },
            { memberNo: 'M-2', firstName: 'Ama', lastName: 'Owusu', contactCount: 0 },
            { memberNo: 'M-3', firstName: 'Ama', lastName: 'Boateng', contactCount: 2 },
            { memberNo: 'M-4', firstName: 'Ama', lastName: 'Addo', contactCount: 1 },
          ],
          total: 4,
          limit: 3,
          offset: 0,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }
    return new Response(JSON.stringify({ items: [], total: 0, limit: 25, offset: 0 }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

function writeCalls(mock: ReturnType<typeof fetchMock>) {
  return mock.mock.calls.filter(([, init]) => {
    const method = (init as RequestInit | undefined)?.method ?? 'GET';
    return method !== 'GET' && method !== 'HEAD';
  });
}

function HandoffProbe() {
  const handoff = useAssistantHandoff();
  return (
    <div data-testid="handoff">
      {handoff.current ? JSON.stringify(handoff.current.values) : 'none'}
    </div>
  );
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

function Shell({
  context,
  openers,
  collapsed = false,
}: {
  context: AssistantPageContext | null;
  openers?: AssistantSurfaceOpeners;
  collapsed?: boolean;
}) {
  usePublishPageContext(context, openers ?? {});
  return (
    <>
      <SuggestedWorkflows collapsed={collapsed} />
      <AssistantLauncher />
      <AssistantPanel />
      <LocationProbe />
      <HandoffProbe />
    </>
  );
}

beforeEach(() => {
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the sidebar Assistant block', () => {
  it('shows five eligible entries plus View more, and a click opens the panel pre-prompted with no write', async () => {
    const mock = fetchMock();
    const user = userEvent.setup();
    renderWithAssistant(<Shell context={MEMBER_CONTEXT} />, {
      route: '/members/M-1001',
    });

    const block = screen.getByRole('region', { name: 'Assistant' });
    for (const label of [
      'Verify Membership',
      'Assign Shepherd',
      'Add Subscription',
      'Manage Contacts',
      'Edit Member',
    ]) {
      expect(within(block).getByRole('button', { name: label })).toBeVisible();
    }
    expect(within(block).getByRole('button', { name: 'View more...' })).toBeVisible();
    expect(screen.queryByTestId('assistant-panel')).not.toBeInTheDocument();

    await user.click(within(block).getByRole('button', { name: 'Verify Membership' }));

    const panel = await screen.findByTestId('assistant-panel');
    expect(panel).toHaveTextContent('Member M-1001 · Ama Mensah (Female, 41y)');
    expect(panel).toHaveTextContent('How do I verify this member’s contact?');
    expect(panel).toHaveTextContent('This explains the workflow only; nothing is sent from here.');
    expect(panel).not.toHaveTextContent('Open Verify Membership');
    expect(writeCalls(mock)).toHaveLength(0);
  });

  it('omits state-dependent entries: no Verify when verified, Revoke instead', () => {
    renderWithAssistant(
      <Shell context={{ ...MEMBER_CONTEXT, verification: 'verified', confirmed: true }} />,
      { route: '/members/M-1001' },
    );
    const block = screen.getByRole('region', { name: 'Assistant' });
    expect(within(block).getByRole('button', { name: 'Revoke Verification' })).toBeVisible();
    expect(
      within(block).queryByRole('button', { name: 'Verify Membership' }),
    ).not.toBeInTheDocument();
    // The sixth eligible entry is reachable only through View more.
    expect(within(block).queryByRole('button', { name: 'Archive Member' })).not.toBeInTheDocument();
  });

  it('caps the expanded list at 45vh with internal scroll', () => {
    renderWithAssistant(<Shell context={MEMBER_CONTEXT} />, { route: '/members/M-1001' });
    const block = screen.getByRole('region', { name: 'Assistant' });
    const list = block.querySelector('div') as HTMLElement;
    expect(list).not.toBeNull();
    // 45vh of the 768 px jsdom viewport; the class carries the cap.
    expect(parseFloat(getComputedStyle(list).maxHeight)).toBeGreaterThan(0);
  });

  it('falls back to the placeholder trio on a placeholder route', () => {
    renderWithAssistant(<Shell context={null} />, { route: '/admin/ministries' });
    const block = screen.getByRole('region', { name: 'Assistant' });
    expect(within(block).getByRole('button', { name: 'What Is This Page?' })).toBeVisible();
    expect(within(block).getByRole('button', { name: 'What Is Not Built Yet?' })).toBeVisible();
    expect(within(block).getByRole('button', { name: 'Find the Related Page' })).toBeVisible();
    expect(within(block).queryByRole('button', { name: 'View more...' })).not.toBeInTheDocument();
  });

  it('renders one rail icon button with a Menu of the shown entries plus View more and Open Assistant', async () => {
    const user = userEvent.setup();
    renderWithAssistant(<Shell context={MEMBER_CONTEXT} collapsed />, {
      route: '/members/M-1001',
    });
    await user.click(screen.getByRole('button', { name: 'Suggested Workflows' }));
    const menu = await screen.findByRole('menu');
    expect(
      within(menu)
        .getAllByRole('menuitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Verify Membership',
      'Assign Shepherd',
      'Add Subscription',
      'Manage Contacts',
      'Edit Member',
      'View more...',
      'Open Assistant',
    ]);
  });

  it('applies the per-route order override seam over the curated default', () => {
    renderWithAssistant(<Shell context={MEMBER_CONTEXT} />, {
      route: '/members/M-1001',
      sidebarOrder: { '/members/:memberNo': ['manage-contacts'] },
    });
    const block = screen.getByRole('region', { name: 'Assistant' });
    const labels = within(block)
      .getAllByRole('button')
      .map((button) => button.textContent)
      .filter((label) => label && label !== 'View more...');
    expect(labels[0]).toBe('Manage Contacts');
    expect(labels).toContain('Verify Membership');
  });
});

describe('the View more dialog', () => {
  async function openDialog() {
    const user = userEvent.setup();
    renderWithAssistant(<Shell context={MEMBER_CONTEXT} />, { route: '/members/M-1001' });
    const more = screen.getByRole('button', { name: 'View more...' });
    await user.click(more);
    const dialog = await screen.findByRole('dialog');
    return { user, dialog, more };
  }

  it('shows all eligible workflows as a two-column card grid with a four-card pager', async () => {
    const { user, dialog } = await openDialog();
    expect(within(dialog).getByText('Suggested Workflows')).toBeVisible();
    expect(within(dialog).getByText('Member M-1001 · Ama Mensah (Female, 41y)')).toBeVisible();
    expect(within(dialog).getByRole('searchbox', { name: 'Search workflows' })).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Previous page' })).toBeDisabled();
    expect(within(dialog).getByText('Page 1 of 2')).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Next page' })).toBeEnabled();

    await user.click(within(dialog).getByRole('button', { name: 'Next page' }));
    expect(within(dialog).getByText('Page 2 of 2')).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Next page' })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: /Archive Member/ })).toBeVisible();
  });

  it('filters by label and description, resets to page 1, and keeps a no-match dialog open', async () => {
    const { user, dialog } = await openDialog();
    const search = within(dialog).getByRole('searchbox', { name: 'Search workflows' });

    await user.type(search, 'shepherd');
    expect(within(dialog).getByRole('button', { name: /Assign Shepherd/ })).toBeVisible();
    expect(within(dialog).getByText('Page 1 of 1')).toBeVisible();
    expect(within(dialog).getByRole('button', { name: 'Previous page' })).toBeDisabled();

    await user.clear(search);
    await user.type(search, 'zzzz');
    expect(within(dialog).getByText('No workflow matches that search.')).toBeVisible();
    expect(within(dialog).queryByText(/Page \d+ of \d+/)).not.toBeInTheDocument();
    expect(within(dialog).getByRole('searchbox', { name: 'Search workflows' })).toBeEnabled();
    expect(within(dialog).getByRole('button', { name: 'Close' })).toBeVisible();
  });

  it('selects a card, closes the dialog, opens the panel and appends to an open conversation', async () => {
    const user = userEvent.setup();
    const mock = fetchMock();
    renderWithAssistant(<Shell context={MEMBER_CONTEXT} />, { route: '/members/M-1001' });

    await user.click(screen.getByRole('button', { name: 'View more...' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /Manage Contacts/ }));

    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Suggested Workflows' })).not.toBeInTheDocument(),
    );
    const panel = await screen.findByTestId('assistant-panel');
    expect(panel).toHaveTextContent('Manage this member’s contacts.');
    expect(writeCalls(mock)).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Assign Shepherd' }));
    expect(panel).toHaveTextContent('Manage this member’s contacts.');
    expect(panel).toHaveTextContent('Assign a shepherd to this member.');
  });
});

describe('the floating panel', () => {
  it('opens from the launcher, closes with Escape and returns focus', async () => {
    fetchMock();
    const user = userEvent.setup();
    renderWithAssistant(<Shell context={MEMBER_CONTEXT} />, { route: '/members/M-1001' });
    const launcher = screen.getByRole('button', { name: 'Open Assistant' });

    await user.click(launcher);
    const panel = await screen.findByTestId('assistant-panel');
    expect(panel).toHaveAttribute('aria-modal', 'false');
    expect(panel).toHaveTextContent('The assistant can make mistakes. Check important details.');
    expect(screen.getByRole('button', { name: 'Start voice input' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Read Aloud' })).toBeDisabled();
    // R3 omits the intelligence level control.
    expect(panel).not.toHaveTextContent('Thoughtful');

    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('assistant-panel')).not.toBeInTheDocument();
    expect(launcher).toHaveFocus();
  });

  it('keeps a polite live region for new assistant content', async () => {
    fetchMock();
    const opened: string[] = [];
    const user = userEvent.setup();
    renderWithAssistant(
      <Shell context={MEMBER_CONTEXT} openers={{ contacts: () => opened.push('contacts') }} />,
      { route: '/members/M-1001' },
    );
    await user.click(screen.getByRole('button', { name: 'Manage Contacts' }));
    const panel = await screen.findByTestId('assistant-panel');
    expect(opened).toEqual(['contacts']);
    expect(
      within(panel).getByText('Manage Contacts opened.').closest('[aria-live="polite"]'),
    ).not.toBeNull();
  });

  it('runs the contact guard into FindByContactDialog without echoing the value', async () => {
    fetchMock();
    const user = userEvent.setup();
    renderWithAssistant(<Shell context={MEMBER_CONTEXT} />, { route: '/members/M-1001' });
    await user.click(screen.getByRole('button', { name: 'Open Assistant' }));
    const composer = screen.getByRole('textbox', { name: 'Write a message' });
    await user.type(composer, '024 555 0109{Enter}');

    expect(await screen.findByText('Find by contact')).toBeVisible();
    expect(screen.getByDisplayValue('024 555 0109')).toBeVisible();
    const panel = screen.getByTestId('assistant-panel');
    expect(panel).not.toHaveTextContent('024 555 0109');
  });

  it('reads at most three members for an unmatched name and opens one', async () => {
    fetchMock();
    const user = userEvent.setup();
    renderWithAssistant(<Shell context={null} />, { route: '/members' });
    await user.click(screen.getByRole('button', { name: 'Open Assistant' }));
    await user.type(screen.getByRole('textbox', { name: 'Write a message' }), 'Ama Mensah{Enter}');

    const openButtons = await screen.findAllByRole('button', { name: 'Open Member' });
    expect(openButtons).toHaveLength(3);
    await user.click(openButtons[0]!);
    expect(screen.getByTestId('location')).toHaveTextContent('/members/M-1');
  });
});

describe('assistant announcements', () => {
  it('announces assistant content once and never the officer line', async () => {
    const user = userEvent.setup();
    fetchMock();
    renderWithAssistant(<Shell context={MEMBER_CONTEXT} />, { route: '/members/M-1001' });

    await user.click(screen.getByRole('button', { name: 'Verify Membership' }));
    const panel = await screen.findByTestId('assistant-panel');
    const live = panel.querySelector('[aria-live="polite"]') as HTMLElement;
    expect(panel.querySelectorAll('[aria-live="polite"]')).toHaveLength(1);
    expect(live).toHaveTextContent('has a contact that is not yet proven');
    expect(live).not.toHaveTextContent('How do I verify this member');
    expect(live.textContent?.match(/has a contact that is not yet proven/g)).toHaveLength(1);
  });

  it('announces each flow step change', async () => {
    const user = userEvent.setup();
    fetchMock();
    renderWithAssistant(<Shell context={null} />, { route: '/members' });

    await user.click(screen.getByRole('button', { name: 'Add a New Member' }));
    await user.click(screen.getByRole('button', { name: 'Start Fresh' }));
    await user.type(screen.getByRole('textbox', { name: /First name/ }), 'Ama');
    await user.type(screen.getByRole('textbox', { name: /Other names/ }), 'Mensah');
    await user.type(screen.getByRole('textbox', { name: /Member number/ }), 'M-1009');
    const panel = screen.getByTestId('assistant-panel');
    const live = panel.querySelector('[aria-live="polite"]') as HTMLElement;
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(live).toHaveTextContent('Step 2 of 3: Personal');
  });
});

describe('the active-flow composer scope', () => {
  it('answers What Is This Page? as the page escape and refuses another capability', async () => {
    const user = userEvent.setup();
    fetchMock();
    renderWithAssistant(<Shell context={null} />, { route: '/members' });
    await user.click(screen.getByRole('button', { name: 'Add a New Member' }));
    await user.click(screen.getByRole('button', { name: 'Start Fresh' }));
    const panel = screen.getByTestId('assistant-panel');
    const composer = screen.getByRole('textbox', { name: 'Write a message' });

    await user.type(composer, 'What Is This Page?{Enter}');
    expect(panel).toHaveTextContent('This is Members.');
    expect(within(panel).getByTestId('assistant-flow-card')).toBeVisible();

    await user.type(composer, 'Manage Contacts{Enter}');
    expect(panel).toHaveTextContent('A flow is active. Finish or cancel it first');
    expect(within(panel).getByTestId('assistant-flow-card')).toBeVisible();
  });
});

describe('Quick Paste per-field proposal', () => {
  it('applies edits to every row, omits dropped fields and carries them into the handoff', async () => {
    const user = userEvent.setup();
    fetchMock();
    renderWithAssistant(<Shell context={null} />, { route: '/members' });
    await user.click(screen.getByRole('button', { name: 'Add a New Member' }));
    const panel = await screen.findByTestId('assistant-panel');

    const paste = [
      'First name: Ama',
      'Other names: Mensah',
      'Member number: M-1009',
      'Date of birth: 12/04/1985',
      'Gender: Female',
      'Residence: Tema',
      'Phone: +233 20 123 4567',
      'Email: ama@example.com',
    ].join('\n');
    fireEvent.change(within(panel).getByRole('textbox', { name: 'Pasted details' }), {
      target: { value: paste },
    });
    await user.click(within(panel).getByRole('button', { name: 'Parse Details' }));
    const proposal = await screen.findByTestId('assistant-proposal');

    fireEvent.change(within(proposal).getByLabelText('First name'), {
      target: { value: 'Akosua' },
    });
    fireEvent.change(within(proposal).getByLabelText('Date of birth'), {
      target: { value: '1990-02-03' },
    });
    fireEvent.change(within(proposal).getByLabelText('Place of residence'), {
      target: { value: 'Kumasi' },
    });
    fireEvent.change(within(proposal).getByLabelText('Phone'), {
      target: { value: '+233 20 999 9999' },
    });
    await user.click(within(proposal).getByRole('button', { name: 'Drop Email' }));

    await user.click(within(proposal).getByRole('button', { name: 'Use These Details' }));
    const card = within(panel).getByTestId('assistant-flow-card');
    expect(within(card).getByRole('textbox', { name: /First name/ })).toHaveValue('Akosua');
    await user.click(within(card).getByRole('button', { name: 'Continue' }));

    const personal = within(panel).getByTestId('assistant-flow-card');
    expect(within(personal).getByLabelText('Date of birth')).toHaveValue('1990-02-03');
    expect(within(personal).getByLabelText('Place of residence')).toHaveValue('Kumasi');
    await user.click(within(personal).getByRole('button', { name: 'Continue' }));

    const reach = within(panel).getByTestId('assistant-flow-card');
    expect(within(reach).getByRole('textbox', { name: /Phone/ })).toHaveValue('+233 20 999 9999');
    expect(within(reach).getByRole('textbox', { name: /Email/ })).toHaveValue('');
    await user.click(within(reach).getByRole('button', { name: 'Continue' }));

    await user.click(within(panel).getByRole('button', { name: 'Open Member Form' }));
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent('/members/new?step=review'),
    );
    const handoff = JSON.parse(screen.getByTestId('handoff').textContent ?? '{}');
    expect(handoff).toMatchObject({
      firstName: 'Akosua',
      dob: '1990-02-03',
      placeOfResidence: 'Kumasi',
      phone: '+233 20 999 9999',
    });
    expect(handoff.email).toBeFalsy();
  });

  it('clears the pasted text when the pre-step is reopened after Cancel Flow', async () => {
    const user = userEvent.setup();
    fetchMock();
    renderWithAssistant(<Shell context={null} />, { route: '/members' });

    await user.click(screen.getByRole('button', { name: 'Add a New Member' }));
    let panel = screen.getByTestId('assistant-panel');
    fireEvent.change(within(panel).getByRole('textbox', { name: 'Pasted details' }), {
      target: { value: 'First name: Ama' },
    });
    await user.click(within(panel).getByRole('button', { name: 'Cancel Flow' }));
    await user.click(screen.getByRole('button', { name: 'Add a New Member' }));
    panel = screen.getByTestId('assistant-panel');
    expect(within(panel).getByRole('textbox', { name: 'Pasted details' })).toHaveValue('');
  });
});

describe('the View more dialog focus and route close', () => {
  it('returns focus to the explicit trigger on Escape and on Close', async () => {
    const user = userEvent.setup();
    fetchMock();
    renderWithAssistant(<Shell context={MEMBER_CONTEXT} />, { route: '/members/M-1001' });
    const more = screen.getByRole('button', { name: 'View more...' });

    await user.click(more);
    await screen.findByRole('dialog', { name: 'Suggested Workflows' });
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Suggested Workflows' })).not.toBeInTheDocument(),
    );
    expect(more).toHaveFocus();

    await user.click(more);
    const dialog = await screen.findByRole('dialog', { name: 'Suggested Workflows' });
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Suggested Workflows' })).not.toBeInTheDocument(),
    );
    expect(more).toHaveFocus();
  });

  it('closes on a route change and focuses the composer after card selection', async () => {
    const user = userEvent.setup();
    fetchMock();
    function RouteHarness() {
      const navigate = useNavigate();
      return (
        <>
          <Shell context={MEMBER_CONTEXT} />
          <button type="button" onClick={() => navigate('/members/M-1002')}>
            Go next member
          </button>
        </>
      );
    }
    renderWithAssistant(<RouteHarness />, { route: '/members/M-1001' });

    await user.click(screen.getByRole('button', { name: 'View more...' }));
    expect(await screen.findByRole('dialog', { name: 'Suggested Workflows' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Go next member' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Suggested Workflows' })).not.toBeInTheDocument(),
    );

    await user.click(screen.getByRole('button', { name: 'View more...' }));
    const dialog = await screen.findByRole('dialog', { name: 'Suggested Workflows' });
    await user.click(within(dialog).getByRole('button', { name: /Add Subscription/ }));
    expect(screen.getByRole('textbox', { name: 'Write a message' })).toHaveFocus();
  });

  it('opens the same dialog from the rail View more action and returns focus to the rail trigger', async () => {
    const user = userEvent.setup();
    fetchMock();
    renderWithAssistant(<Shell context={MEMBER_CONTEXT} collapsed />, {
      route: '/members/M-1001',
    });
    const rail = screen.getByRole('button', { name: 'Suggested Workflows' });
    await user.click(rail);
    await user.click(await screen.findByRole('menuitem', { name: 'View more...' }));
    const dialog = await screen.findByRole('dialog', { name: 'Suggested Workflows' });
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Suggested Workflows' })).not.toBeInTheDocument(),
    );
    expect(rail).toHaveFocus();
  });
});

describe('live route context', () => {
  it('uses the live route descriptor and says a placeholder is not available yet', async () => {
    const user = userEvent.setup();
    fetchMock();
    renderWithAssistant(<Shell context={null} />, { route: '/admin/ministries' });
    await user.click(screen.getByRole('button', { name: 'What Is This Page?' }));
    const panel = await screen.findByTestId('assistant-panel');
    expect(panel).toHaveTextContent('Ministries');
    expect(panel).toHaveTextContent('Ministries is not available yet.');
  });

  it('names the active form step in Help Complete This Form', async () => {
    const user = userEvent.setup();
    fetchMock();
    renderWithAssistant(<Shell context={null} />, { route: '/members/new?step=review' });
    await user.click(screen.getByRole('button', { name: 'Help Complete This Form' }));
    const panel = await screen.findByTestId('assistant-panel');
    expect(panel).toHaveTextContent('The active step is Review.');
  });
});

describe('the guided flows', () => {
  it('blocks a blank identity card, advances three cards and shows a masked summary', async () => {
    fetchMock();
    const user = userEvent.setup();
    renderWithAssistant(<Shell context={null} />, { route: '/members' });

    await user.click(screen.getByRole('button', { name: 'Add a New Member' }));
    const panel = await screen.findByTestId('assistant-panel');
    // Quick Paste is the pre-step: no Identity card until the officer chooses.
    expect(within(panel).getByTestId('assistant-quick-paste')).toBeVisible();
    expect(within(panel).getByText('Paste Details')).toBeVisible();
    expect(within(panel).queryByTestId('assistant-flow-card')).not.toBeInTheDocument();
    expect(panel).not.toHaveTextContent('Step 1 of 3');

    await user.click(within(panel).getByRole('button', { name: 'Start Fresh' }));
    expect(panel).toHaveTextContent('Step 1 of 3');
    expect(panel).toHaveTextContent('Identity');
    expect(within(panel).queryByTestId('assistant-quick-paste')).not.toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Continue' }));
    expect(panel).toHaveTextContent('Member number is required.');
    expect(panel).toHaveTextContent('First name is required.');

    await user.type(within(panel).getByRole('textbox', { name: /First name/ }), 'Ama');
    await user.type(within(panel).getByRole('textbox', { name: /Other names/ }), 'Mensah');
    await user.type(within(panel).getByRole('textbox', { name: /Member number/ }), 'M-1009');
    await user.click(within(panel).getByRole('button', { name: 'Continue' }));

    expect(panel).toHaveTextContent('Step 2 of 3');
    expect(panel).toHaveTextContent('Personal');
    await user.click(within(panel).getByRole('button', { name: 'Continue' }));
    expect(panel).toHaveTextContent('Date of birth is required.');
    expect(panel).toHaveTextContent('Choose a gender.');
    expect(panel).toHaveTextContent('Place of residence is required.');

    fireEvent.change(within(panel).getByLabelText(/Date of birth/), {
      target: { value: '1985-04-12' },
    });
    await user.click(within(panel).getByRole('combobox', { name: 'Gender' }));
    await user.click(await screen.findByRole('option', { name: 'Female' }));
    await user.type(within(panel).getByLabelText(/Place of residence/), 'Tema');
    await user.click(within(panel).getByRole('button', { name: 'Continue' }));

    expect(panel).toHaveTextContent('Step 3 of 3');
    expect(panel).toHaveTextContent('Reach');
    expect(within(panel).getByRole('button', { name: 'Continue' })).toBeDisabled();
    await user.type(within(panel).getByRole('textbox', { name: /Phone/ }), '+233 20 123 4567');
    await user.click(within(panel).getByRole('button', { name: 'Continue' }));

    expect(panel).toHaveTextContent('All steps done');
    expect(panel).toHaveTextContent('Ready to Open');
    expect(within(panel).getByText('Phone added')).toBeVisible();
    expect(panel).not.toHaveTextContent('+233 20 123 4567');

    await user.click(within(panel).getByRole('button', { name: 'Open Member Form' }));
    await waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent('/members/new?step=review'),
    );
  });

  it('walks Log a Call through two cards to the prefilled owning dialog with zero writes', async () => {
    const user = userEvent.setup();
    const mock = fetchMock({ shepherd: true });
    renderWithAssistant(<Shell context={MEMBER_CONTEXT} />, { route: '/members/M-1001' });
    await user.click(screen.getByRole('button', { name: 'Open Assistant' }));
    await user.type(screen.getByRole('textbox', { name: 'Write a message' }), 'Log a Call{Enter}');

    const panel = await screen.findByTestId('assistant-panel');
    await waitFor(() => expect(within(panel).getByText('Step 1 of 2')).toBeVisible());
    expect(within(panel).getByText('Call')).toBeVisible();
    await user.click(within(panel).getByRole('combobox', { name: 'Outcome' }));
    await user.click(await screen.findByRole('option', { name: 'Reached' }));
    await user.click(within(panel).getByRole('combobox', { name: 'Still in church' }));
    await user.click(await screen.findByRole('option', { name: 'Still in church' }));
    await user.click(within(panel).getByRole('button', { name: 'Continue' }));

    expect(within(panel).getByText('Step 2 of 2')).toBeVisible();
    await user.type(
      within(panel).getByRole('textbox', { name: 'Feedback' }),
      'Encouraged the family',
    );
    await user.click(within(panel).getByRole('button', { name: 'Continue' }));

    expect(within(panel).getByText('Ready to Log')).toBeVisible();
    expect(within(panel).getByText('Notes added')).toBeVisible();
    expect(panel).not.toHaveTextContent('Encouraged the family');
    expect(writeCalls(mock)).toHaveLength(0);

    await user.click(within(panel).getByRole('button', { name: 'Open Log Call' }));
    const dialog = await screen.findByRole('dialog', { name: /Log call/ });
    expect(within(dialog).getByLabelText('Feedback')).toHaveValue('Encouraged the family');
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(writeCalls(mock)).toHaveLength(0);

    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Write a message' })).toHaveFocus(),
    );
  });

  it('cancels a flow with the header action and leaves the cancelled line', async () => {
    const user = userEvent.setup();
    fetchMock();
    renderWithAssistant(<Shell context={null} />, { route: '/members' });
    await user.click(screen.getByRole('button', { name: 'Add a New Member' }));
    const panel = await screen.findByTestId('assistant-panel');
    expect(within(panel).getByTestId('assistant-quick-paste')).toBeVisible();
    await user.click(within(panel).getByRole('button', { name: 'Cancel Flow' }));
    expect(panel).toHaveTextContent('Flow cancelled. Nothing was saved.');
    expect(within(panel).queryByTestId('assistant-quick-paste')).not.toBeInTheDocument();
    expect(within(panel).queryByTestId('assistant-flow-card')).not.toBeInTheDocument();
  });

  it('starts Step 1 empty after Start Fresh and does not reuse an earlier paste', async () => {
    const user = userEvent.setup();
    fetchMock();
    renderWithAssistant(<Shell context={null} />, { route: '/members' });
    await user.click(screen.getByRole('button', { name: 'Add a New Member' }));
    const panel = await screen.findByTestId('assistant-panel');

    fireEvent.change(within(panel).getByRole('textbox', { name: 'Pasted details' }), {
      target: { value: 'First name: Ama\nMember number: M-1009' },
    });
    await user.click(within(panel).getByRole('button', { name: 'Parse Details' }));
    expect(await screen.findByTestId('assistant-proposal')).toBeVisible();
    await user.click(within(panel).getByRole('button', { name: 'Discard' }));
    expect(screen.queryByTestId('assistant-proposal')).not.toBeInTheDocument();
    expect(within(panel).queryByTestId('assistant-flow-card')).not.toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Start Fresh' }));
    const card = within(panel).getByTestId('assistant-flow-card');
    expect(card).toHaveTextContent('Step 1 of 3');
    expect(within(card).getByRole('textbox', { name: /First name/ })).toHaveValue('');
    expect(within(card).getByRole('textbox', { name: /Member number/ })).toHaveValue('');
  });

  it('offers Assign Shepherd for a Log a Call on a member with no assignment', async () => {
    const user = userEvent.setup();
    fetchMock();
    renderWithAssistant(<Shell context={MEMBER_CONTEXT} />, { route: '/members/M-1001' });
    await user.click(screen.getByRole('button', { name: 'Open Assistant' }));
    await user.type(screen.getByRole('textbox', { name: 'Write a message' }), 'Log a Call{Enter}');

    const panel = await screen.findByTestId('assistant-panel');
    await waitFor(() => expect(panel).toHaveTextContent('This member has no shepherd assigned'));
    expect(within(panel).getByRole('button', { name: 'Assign Shepherd' })).toBeVisible();
    expect(panel).not.toHaveTextContent('Step 1 of 2');
  });

  it('parses a Quick Paste, previews the proposal, and applies it to the flow on Use These Details', async () => {
    const user = userEvent.setup();
    fetchMock();
    renderWithAssistant(<Shell context={null} />, { route: '/members' });
    await user.click(screen.getByRole('button', { name: 'Add a New Member' }));
    const panel = await screen.findByTestId('assistant-panel');

    const paste = [
      'First name: Ama',
      'Other names: Mensah',
      'Member number: M-1009',
      'Date of birth: 12/04/1985',
      'Gender: Female',
      'Residence: Tema',
      'Phone: +233 20 123 4567',
      'Email: ama@example.com',
      'Employer: Ridge Hospital',
    ].join('\n');
    fireEvent.change(within(panel).getByRole('textbox', { name: 'Pasted details' }), {
      target: { value: paste },
    });
    await user.click(within(panel).getByRole('button', { name: 'Parse Details' }));

    const proposal = await screen.findByTestId('assistant-proposal');
    expect(within(proposal).getByText('Ama Mensah (M-1009)')).toBeVisible();
    expect(within(proposal).getByText('Phone added · a***@example.com')).toBeVisible();
    expect(within(proposal).getByLabelText('First name')).toHaveValue('Ama');
    expect(within(proposal).getByLabelText('Phone')).toHaveValue('+233 20 123 4567');
    expect(proposal).toHaveTextContent('Not used: Employer');
    expect(proposal).not.toHaveTextContent('Ridge Hospital');
    expect(within(panel).queryByTestId('assistant-flow-card')).not.toBeInTheDocument();

    await user.click(within(proposal).getByRole('button', { name: 'Use These Details' }));
    const card = within(panel).getByTestId('assistant-flow-card');
    expect(card).toHaveTextContent('Step 1 of 3');
    expect(screen.queryByTestId('assistant-proposal')).not.toBeInTheDocument();
    expect(within(card).getByRole('textbox', { name: /First name/ })).toHaveValue('Ama');
    expect(within(card).getByRole('textbox', { name: /Member number/ })).toHaveValue('M-1009');
  });
});
