import type { Page } from 'playwright/test';
import { expect } from './fixtures';

/**
 * The assistant capture cases, shared by the shooting and asserting twins so a
 * state is driven the same way in both. Each screen opens at the pinned clock
 * the other captures use.
 */
export const MEMBER_ROUTE = '/members/M-1002';

async function openMember(page: Page): Promise<void> {
  await page.goto('./#/members/M-1002');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'View more...' })).toBeVisible();
}

export async function assistantShell(page: Page): Promise<void> {
  await openMember(page);
}

export async function assistantRailMenu(page: Page): Promise<void> {
  await page.goto('./#/members/M-1002');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  await page.getByRole('button', { name: 'Suggested workflows' }).click();
  await expect(page.getByRole('menu')).toBeVisible();
}

export async function assistantViewMore(page: Page): Promise<void> {
  await openMember(page);
  await page.getByRole('button', { name: 'View more...' }).click();
  await expect(page.getByRole('dialog', { name: 'Suggested Workflows' })).toBeVisible();
  await expect(page.getByRole('searchbox', { name: 'Search workflows' })).toBeVisible();
}

export async function assistantPanelOpen(page: Page): Promise<void> {
  await openMember(page);
  await page.getByRole('button', { name: 'Verify Membership' }).click();
  await expect(page.getByTestId('assistant-panel')).toBeVisible();
  await expect(
    page.getByText('This explains the workflow only; nothing is sent from here.'),
  ).toBeVisible();
}

async function startAddMember(page: Page): Promise<void> {
  await page.goto('./#/members');
  await expect(page.getByRole('heading', { level: 1, name: 'Members' })).toBeVisible();
  await page.getByRole('button', { name: 'Add a New Member' }).click();
  // Quick Paste is the pre-step: the thread shows its card, not Step 1.
  await expect(page.getByTestId('assistant-quick-paste')).toBeVisible();
  await expect(page.getByTestId('assistant-flow-card')).toHaveCount(0);
}

async function startAddMemberFresh(page: Page): Promise<void> {
  await startAddMember(page);
  await page.getByRole('button', { name: 'Start Fresh' }).click();
  await expect(page.getByTestId('assistant-flow-card')).toBeVisible();
}

export async function assistantFlowStep(page: Page): Promise<void> {
  await startAddMemberFresh(page);
  await expect(page.getByTestId('assistant-flow-card').getByText('Step 1 of 3')).toBeVisible();
}

export async function assistantFlowValidation(page: Page): Promise<void> {
  await startAddMemberFresh(page);
  await page.getByRole('textbox', { name: /First name/ }).fill('Ama');
  await page.getByRole('textbox', { name: /Other names/ }).fill('Mensah');
  await page.getByRole('textbox', { name: /Member number/ }).fill('M-1009');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Date of birth is required.')).toBeVisible();
  await expect(page.getByText('Choose a gender.')).toBeVisible();
  await expect(page.getByText('Place of residence is required.')).toBeVisible();
}

async function fillPersonal(page: Page): Promise<void> {
  await page.getByRole('textbox', { name: /First name/ }).fill('Ama');
  await page.getByRole('textbox', { name: /Other names/ }).fill('Mensah');
  await page.getByRole('textbox', { name: /Member number/ }).fill('M-1009');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Date of birth').fill('1985-04-12');
  await page.getByRole('combobox', { name: 'Gender' }).click();
  await page.getByRole('option', { name: 'Female' }).click();
  await page.getByRole('textbox', { name: /Place of residence/ }).fill('Tema');
  await page.getByRole('button', { name: 'Continue' }).click();
}

export async function assistantFlowReach(page: Page): Promise<void> {
  await startAddMemberFresh(page);
  await fillPersonal(page);
  await expect(page.getByTestId('assistant-flow-card').getByText('Step 3 of 3')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Skip Contacts' })).toBeVisible();
}

export async function assistantFlowSummary(page: Page): Promise<void> {
  await startAddMemberFresh(page);
  await fillPersonal(page);
  await page.getByRole('textbox', { name: /^Phone/ }).fill('+233 20 123 4567');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(
    page.getByTestId('assistant-flow-summary').getByText('All steps done'),
  ).toBeVisible();
  await expect(page.getByText('Phone added')).toBeVisible();
}

export async function assistantFlowPaste(page: Page): Promise<void> {
  await startAddMember(page);
  await page
    .getByRole('textbox', { name: 'Pasted details' })
    .fill(
      [
        'First name: Ama',
        'Other names: Mensah',
        'Member number: M-1009',
        'Date of birth: 12/04/1985',
        'Gender: Female',
        'Residence: Tema',
        'Phone: +233 20 123 4567',
        'Email: ama@example.com',
        'Employer: Ridge Hospital',
      ].join('\n'),
    );
  await page.getByRole('button', { name: 'Parse Details' }).click();
  await expect(page.getByTestId('assistant-proposal')).toBeVisible();
  await expect(page.getByText('Not used: Employer (not a member field).')).toBeVisible();
  await expect(page.getByTestId('assistant-flow-card')).toHaveCount(0);
  const startFresh = page.getByRole('button', { name: 'Start Fresh' });
  await startFresh.scrollIntoViewIfNeeded();
  await expect(startFresh).toBeVisible();
}

export async function assistantPanel360(page: Page): Promise<void> {
  await page.goto('./#/members');
  await expect(page.getByRole('heading', { level: 1, name: 'Members' })).toBeVisible();
  await page.getByRole('button', { name: 'Open Assistant' }).click();
  await expect(page.getByTestId('assistant-panel')).toBeVisible();
}
