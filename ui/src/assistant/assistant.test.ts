import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ASSISTANT_CAPABILITY_IDS } from './capability-ids';
import { ASSISTANT_CAPABILITIES, capabilityById } from './capabilities';
import { ASSISTANT_SURFACES } from './surfaces';
import { ASSISTANT_ROUTES } from './routes';
import {
  CURATED_SUGGESTIONS,
  PLACEHOLDER_TRIO,
  applyOrderOverride,
  curatedIdsForRoute,
  memberSlotOne,
  selectSidebarWorkflows,
} from './selector';
import { contactValueIn, isContactLike, matchPalette } from './palette';
import { assistantEnabled } from './flag';
import { ADD_MEMBER_FLOW, LOG_A_CALL_FLOW, toMemberPrefill } from './flow/declarations';
import { advanceFlow, backFlow, cancelFlowState, setFlowField, startFlow } from './flow/engine';
import { parseQuickPaste, proposalRows } from './flow/paste';
import { createEmptyMemberForm, utcToday } from '../format/member-form';
import { createEmptyCallForm } from '../format/shepherding';
import type { AssistantPageContext } from './types';

const MEMBER = '/members/:memberNo';

function context(overrides: Partial<AssistantPageContext> = {}): AssistantPageContext {
  return {
    routePattern: MEMBER,
    memberNo: 'M-1001',
    displayLabel: 'Ama Mensah (Female, 41y)',
    verification: 'unverified',
    archived: false,
    hasUnprovenContact: true,
    confirmed: false,
    ...overrides,
  };
}

describe('the feature flag', () => {
  it('is on only for the exact string true', () => {
    expect(assistantEnabled({})).toBe(false);
    expect(assistantEnabled({ VITE_ASSISTANT: 'false' })).toBe(false);
    expect(assistantEnabled({ VITE_ASSISTANT: 'TRUE' })).toBe(false);
    expect(assistantEnabled({ VITE_ASSISTANT: 'true' })).toBe(true);
  });
});

describe('the capability bundle (decision 25)', () => {
  it('declares every id exactly once and mirrors the server list', () => {
    const ids = ASSISTANT_CAPABILITIES.map((capability) => capability.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual([...ASSISTANT_CAPABILITY_IDS].sort());

    const serverSource = readFileSync(
      new URL('../../../src/assistant/tools.ts', import.meta.url),
      'utf8',
    );
    const serverIds = [...serverSource.matchAll(/'([a-z0-9-]+)'/g)].map((match) => match[1]);
    expect([...serverIds].sort()).toEqual([...ASSISTANT_CAPABILITY_IDS].sort());
  });

  it('carries reviewed prompt metadata for every capability', () => {
    for (const capability of ASSISTANT_CAPABILITIES) {
      expect(capability.label, capability.id).toMatch(/^[A-Z0-9]/);
      expect(capability.label, capability.id).not.toContain('  ');
      expect(capability.description.length, capability.id).toBeGreaterThan(10);
      expect(capability.preprompt.length, capability.id).toBeGreaterThan(5);
      expect(capability.purpose.length, capability.id).toBeGreaterThan(5);
      expect(capability.rules.length, capability.id).toBeGreaterThan(0);
      expect(capability.aliases.length, capability.id).toBeGreaterThan(0);
    }
  });

  it('keeps the palette-only notifications capability out of every curated set', () => {
    expect(capabilityById('member-notifications')?.paletteOnly).toBe(true);
    for (const ids of Object.values(CURATED_SUGGESTIONS)) {
      expect(ids).not.toContain('member-notifications');
    }
    const selection = selectSidebarWorkflows({ routePattern: MEMBER, context: context() });
    expect(selection.all.map((capability) => capability.id)).not.toContain('member-notifications');
  });

  it('resolves every capability surface and every built target route', () => {
    const surfaceIds = new Set(ASSISTANT_SURFACES.map((surface) => surface.id));
    const patterns = new Set(ASSISTANT_ROUTES.map((route) => route.routePattern));
    for (const capability of ASSISTANT_CAPABILITIES) {
      if (capability.surfaceId)
        expect(surfaceIds.has(capability.surfaceId), capability.id).toBe(true);
      for (const route of capability.routes) expect(patterns.has(route), capability.id).toBe(true);
    }
    for (const surface of ASSISTANT_SURFACES) {
      if (surface.route) expect(patterns.has(surface.route), surface.id).toBe(true);
    }
  });

  it('names only form fields the owning surfaces declare', () => {
    const memberFields = new Set(Object.keys(createEmptyMemberForm()));
    for (const step of ADD_MEMBER_FLOW.steps) {
      for (const field of step.fields) expect(memberFields.has(field.key), field.key).toBe(true);
    }
    const callFields = new Set(Object.keys(createEmptyCallForm()));
    for (const step of LOG_A_CALL_FLOW.steps) {
      for (const field of step.fields) expect(callFields.has(field.key), field.key).toBe(true);
    }
  });

  it('has one descriptor per router leaf and one router leaf per descriptor', () => {
    const routerSource = readFileSync(new URL('../app/router.tsx', import.meta.url), 'utf8');
    const routerPaths = [...routerSource.matchAll(/path:\s*'([^']+)'/g)].map((match) => match[1]);
    const redirects = new Set([
      'connect',
      '*',
      '/',
      'events/series',
      'events/series/new',
      'events/series/:id',
      'events/series/:id/edit',
      'notifications',
      'imports/attendance',
      'ussd',
      'ussd/headcount',
    ]);
    const descriptors = new Set(ASSISTANT_ROUTES.map((route) => route.routePattern.slice(1)));
    for (const path of routerPaths) {
      if (redirects.has(path)) continue;
      expect(descriptors.has(path), `router path ${path}`).toBe(true);
    }
    for (const route of ASSISTANT_ROUTES) {
      if (route.pageKind === 'unbuilt') continue;
      expect(routerPaths, route.routePattern).toContain(route.routePattern.slice(1));
    }
  });
});

describe('the sidebar selector', () => {
  it('shows the first five curated entries plus View more when six are eligible', () => {
    const selection = selectSidebarWorkflows({ routePattern: MEMBER, context: context() });
    expect(selection.shown.map((capability) => capability.label)).toEqual([
      'Verify Membership',
      'Assign Shepherd',
      'Add Subscription',
      'Manage Contacts',
      'Edit Member',
    ]);
    expect(selection.all).toHaveLength(6);
    expect(selection.hasMore).toBe(true);
    expect(selection.all[5]?.label).toBe('Archive Member');
  });

  it('resolves slot 1 by precedence: Revoke when verified, else Verify, else omitted', () => {
    expect(memberSlotOne(context({ verification: 'verified', confirmed: true }))).toBe(
      'revoke-verification',
    );
    expect(memberSlotOne(context({ verification: 'verified', hasUnprovenContact: true }))).toBe(
      'revoke-verification',
    );
    expect(memberSlotOne(context())).toBe('verify-membership');
    expect(memberSlotOne(context({ verification: 'unverified', hasUnprovenContact: false }))).toBe(
      null,
    );

    const omitted = selectSidebarWorkflows({
      routePattern: MEMBER,
      context: context({ verification: 'unverified', hasUnprovenContact: false }),
    });
    expect(omitted.all).toHaveLength(5);
    expect(omitted.hasMore).toBe(false);
    expect(omitted.shown[0]?.label).toBe('Assign Shepherd');
  });

  it('omits the state-dependent slot while the context loads and joins once loaded', () => {
    const loading = selectSidebarWorkflows({ routePattern: MEMBER, context: null });
    expect(loading.shown.map((capability) => capability.id)).toEqual([
      'assign-shepherd',
      'add-subscription',
      'manage-contacts',
      'edit-member',
      'archive-member',
    ]);
    expect(loading.hasMore).toBe(false);
  });

  it('keeps the trios at three entries on other built, placeholder and dev routes', () => {
    expect(curatedIdsForRoute('/settings', null)).toHaveLength(3);
    expect(curatedIdsForRoute('/admin/ministries', null)).toEqual(PLACEHOLDER_TRIO);
    expect(curatedIdsForRoute('/ussd/simulator', null)).toEqual(PLACEHOLDER_TRIO);
    expect(
      selectSidebarWorkflows({ routePattern: '/events', context: null }).shown.map(
        (capability) => capability.label,
      ),
    ).toEqual(['What Is This Page?', 'Explain This Page’s Actions', 'Find the Related Page']);
  });

  it('never applies an override to the generic or placeholder trios', () => {
    const generic = selectSidebarWorkflows({
      routePattern: '/events',
      context: null,
      orderOverride: ['find-related-page', 'what-is-this-page'],
    });
    expect(generic.shown.map((capability) => capability.id)).toEqual([
      'what-is-this-page',
      'explain-page-actions',
      'find-related-page',
    ]);

    const placeholder = selectSidebarWorkflows({
      routePattern: '/admin/ministries',
      context: null,
      orderOverride: ['find-related-page'],
    });
    expect(placeholder.shown.map((capability) => capability.id)).toEqual([
      'what-is-this-page',
      'what-is-not-built-yet',
      'find-related-page',
    ]);
  });

  it('applies an admin order override only to eligible entries and ignores bad ids', () => {
    const eligible = selectSidebarWorkflows({ routePattern: MEMBER, context: context() }).all;
    const reordered = applyOrderOverride(eligible, [
      'manage-contacts',
      'not-a-capability',
      'verify-membership',
      'manage-contacts',
    ]);
    expect(reordered.slice(0, 3).map((capability) => capability.id)).toEqual([
      'manage-contacts',
      'verify-membership',
      'assign-shepherd',
    ]);
    expect(reordered).toHaveLength(6);

    const withOverride = selectSidebarWorkflows({
      routePattern: MEMBER,
      context: context(),
      orderOverride: ['archive-member'],
    });
    expect(withOverride.all[0]?.id).toBe('archive-member');
    expect(withOverride.hasMore).toBe(true);
  });
});

describe('the deterministic palette', () => {
  it('matches an exact label, a prefix and tokens over labels, aliases and pre-prompts', () => {
    const exact = matchPalette({
      text: 'Manage Contacts',
      routePattern: MEMBER,
      context: context(),
    });
    expect(exact.kind).toBe('capability');
    if (exact.kind === 'capability') expect(exact.capability.id).toBe('manage-contacts');

    const token = matchPalette({ text: 'shepherd', routePattern: MEMBER, context: context() });
    expect(token.kind).toBe('capability');
    if (token.kind === 'capability') expect(token.capability.id).toBe('assign-shepherd');

    const choice = matchPalette({
      text: 'add',
      routePattern: '/members',
      context: null,
    });
    expect(['capability', 'choices']).toContain(choice.kind);
    if (choice.kind === 'choices') {
      expect(choice.capabilities.length).toBeGreaterThan(1);
      expect(choice.capabilities.length).toBeLessThanOrEqual(4);
    }
  });

  it('catches a contact value before any member read and never echoes it', () => {
    expect(isContactLike('024 555 0109')).toBe(true);
    expect(contactValueIn('find +233 20 123 4567 please')).toBe('+233 20 123 4567');
    expect(contactValueIn('ama@example.test')).toBe('ama@example.test');
    expect(isContactLike('Ama Mensah')).toBe(false);

    const result = matchPalette({ text: '024 555 0109', routePattern: '/members', context: null });
    expect(result.kind).toBe('contact');
    if (result.kind === 'contact') expect(result.value).toBe('024 555 0109');
  });

  it('routes unmatched name-like text to the member read and other text to a refusal', () => {
    const search = matchPalette({ text: 'Ama Mensah', routePattern: '/members', context: null });
    expect(search.kind).toBe('member-search');
    if (search.kind === 'member-search') expect(search.query).toBe('Ama Mensah');

    const refusal = matchPalette({
      text: 'zzzz??',
      routePattern: MEMBER,
      context: context(),
    });
    expect(refusal.kind).toBe('refusal');
    if (refusal.kind === 'refusal') {
      expect(refusal.message).toContain('could not match');
      expect(refusal.suggestions.length).toBeGreaterThan(0);
    }
  });

  it('does not fuzzy-match a typo', () => {
    expect(
      matchPalette({ text: 'manag contacs', routePattern: MEMBER, context: context() }).kind,
    ).not.toBe('capability');
  });
});

describe('the guided Add a New Member flow', () => {
  it('validates the Identity card, then Personal, then Reach, and completes', () => {
    let flow = startFlow(ADD_MEMBER_FLOW);
    expect(flow.stepIndex).toBe(0);

    flow = advanceFlow(ADD_MEMBER_FLOW, flow);
    expect(flow.errors.memberNo).toBe('Member number is required.');
    expect(flow.stepIndex).toBe(0);

    flow = setFlowField(flow, 'memberNo', 'M-1009');
    flow = setFlowField(flow, 'firstName', 'Ama');
    flow = setFlowField(flow, 'lastName', 'Mensah');
    flow = advanceFlow(ADD_MEMBER_FLOW, flow);
    expect(flow.stepIndex).toBe(1);

    flow = advanceFlow(ADD_MEMBER_FLOW, flow);
    expect(flow.errors.dob).toBe('Date of birth is required.');
    expect(flow.errors.gender).toBe('Choose a gender.');
    expect(flow.errors.placeOfResidence).toBe('Place of residence is required.');

    flow = setFlowField(flow, 'dob', '1985-04-12');
    flow = setFlowField(flow, 'gender', 'female');
    flow = setFlowField(flow, 'placeOfResidence', 'Tema');
    flow = advanceFlow(ADD_MEMBER_FLOW, flow);
    expect(flow.stepIndex).toBe(2);

    // Reach has no free Skip: one contact or a guardian.
    const blocked = advanceFlow(ADD_MEMBER_FLOW, flow);
    expect(blocked.errors.guardianMemberNo).toContain('phone, email or WhatsApp');
    expect(blocked.stepIndex).toBe(2);

    flow = setFlowField(flow, 'phone', '+233 20 123 4567');
    flow = advanceFlow(ADD_MEMBER_FLOW, flow);
    expect(flow.status).toBe('complete');
    expect(flow.stepIndex).toBe(2);

    const rows = ADD_MEMBER_FLOW.summary(flow.draft, (value) => value);
    expect(rows.map((row) => row.label)).toEqual(['Name', 'Details', 'Residence', 'Reach']);
    expect(rows[3]?.value).toBe('Phone added');
    expect(JSON.stringify(rows)).not.toContain('+233');
  });

  it('goes back without validating and returns a completed summary to the last step', () => {
    let flow = { ...startFlow(ADD_MEMBER_FLOW), stepIndex: 2 };
    expect(backFlow(flow).stepIndex).toBe(1);
    flow = { ...flow, status: 'complete' };
    expect(backFlow(flow, ADD_MEMBER_FLOW.steps.length)).toMatchObject({
      status: 'active',
      stepIndex: 2,
    });
    expect(cancelFlowState(flow).status).toBe('cancelled');
  });

  it('prefills the owning member form, optional address and join date included', () => {
    const prefill = toMemberPrefill({
      ...ADD_MEMBER_FLOW.initialDraft(),
      memberNo: 'M-1009',
      firstName: 'Ama',
      lastName: 'Mensah',
      dob: '1985-04-12',
      gender: 'female',
      placeOfResidence: 'Tema',
      phone: '+233 20 123 4567',
      addressLine: 'House 14',
      joinedOn: '2026-01-05',
    });
    expect(prefill).toMatchObject({
      memberNo: 'M-1009',
      gender: 'female',
      placeOfResidence: 'Tema',
      addressLine: 'House 14',
      joinedOn: '2026-01-05',
      phone: '+233 20 123 4567',
    });
  });
});

describe('the guided Log a Call flow', () => {
  it('validates the Call card, advances to Notes and completes with a masked summary', () => {
    let flow = startFlow(LOG_A_CALL_FLOW);
    expect(flow.draft.calledOn).toBe(utcToday());

    flow = setFlowField(flow, 'calledOn', '');
    flow = advanceFlow(LOG_A_CALL_FLOW, flow, '2026-01-01');
    expect(flow.errors.calledOn).toContain('required');
    expect(flow.stepIndex).toBe(0);

    flow = setFlowField(flow, 'calledOn', '2026-01-05');
    flow = setFlowField(flow, 'outcome', 'reached');
    flow = advanceFlow(LOG_A_CALL_FLOW, flow, '2026-01-01');
    expect(flow.errors.stillInChurch).toBeDefined();
    flow = setFlowField(flow, 'stillInChurch', 'yes');
    flow = advanceFlow(LOG_A_CALL_FLOW, flow, '2026-01-01');
    expect(flow.stepIndex).toBe(1);
    expect(LOG_A_CALL_FLOW.steps[1]?.title).toBe('Notes');

    flow = setFlowField(flow, 'feedback', 'Encouraged the family');
    flow = setFlowField(flow, 'issue', 'Needs a lift');
    flow = advanceFlow(LOG_A_CALL_FLOW, flow, '2026-01-01');
    expect(flow.status).toBe('complete');

    const rows = LOG_A_CALL_FLOW.summary(flow.draft, (value) => value);
    expect(rows.find((row) => row.label === 'Notes')?.value).toBe('Notes added');
    expect(JSON.stringify(rows)).not.toContain('Encouraged the family');
    expect(rows.find((row) => row.label === 'Outcome')?.value).toBe('Reached');
  });

  it('shows the owning dialog hint, not the member-form hint', () => {
    expect(LOG_A_CALL_FLOW.summaryHint).toContain('log-call dialog');
    expect(LOG_A_CALL_FLOW.summaryHint).not.toContain('member form');
    expect(ADD_MEMBER_FLOW.summaryHint).toContain('member form');
  });
});

describe('Quick Paste', () => {
  const text = [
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

  it('parses labelled lines and warns about lines it does not use without echoing values', () => {
    const parsed = parseQuickPaste(text);
    expect(parsed.refusal).toBeUndefined();
    expect(parsed.draft).toMatchObject({
      firstName: 'Ama',
      lastName: 'Mensah',
      memberNo: 'M-1009',
      dob: '1985-04-12',
      gender: 'female',
      placeOfResidence: 'Tema',
      phone: '+233 20 123 4567',
      email: 'ama@example.com',
    });
    expect(parsed.warnings.join(' ')).toContain('Employer');
    expect(parsed.warnings.join(' ')).not.toContain('Ridge Hospital');
  });

  it('fills only what it recognised and refuses a multi-member paste', () => {
    const partial = parseQuickPaste('First name: Ama\nNotes: hello');
    expect(partial.draft.firstName).toBe('Ama');
    expect(partial.warnings).toHaveLength(1);

    const many = parseQuickPaste('First name: Ama\nFirst name: Kofi\nMember number: M-1');
    expect(many.refusal).toContain('member import');
  });

  it('does not echo a contact-like unknown label', () => {
    const parsed = parseQuickPaste('0245550109: Ama');
    expect(parsed.warnings.join(' ')).toContain('a contact-like label');
    expect(parsed.warnings.join(' ')).not.toContain('0245550109');
  });

  it('renders the four proposal rows with contacts masked', () => {
    const rows = proposalRows(parseQuickPaste(text).draft);
    expect(rows.map((row) => row.label)).toEqual(['Name', 'Details', 'Residence', 'Reach']);
    expect(rows[3]?.value).toContain('a***@example.com');
    expect(rows[3]?.value).toContain('Phone added');
    expect(JSON.stringify(rows)).not.toContain('+233 20 123 4567');
  });
});
