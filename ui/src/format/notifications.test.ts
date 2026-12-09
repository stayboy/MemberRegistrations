import { describe, expect, it } from 'vitest';
import type {
  NotificationTemplateListRow,
  NotificationTemplateScope,
} from '../api/notification-templates';
import {
  archivedRowStateText,
  channelLabel,
  lastEditedText,
  scopeSideLabel,
  scopeSummaryText,
  scopeTargetLabel,
  scopeTargetTypeLabel,
  slotKindLabel,
  templateStateCounts,
  templateStateFilterLabel,
  templateStateLabel,
  templatesPanelMeta,
} from './notifications';

function row(overrides: Partial<NotificationTemplateListRow> = {}): NotificationTemplateListRow {
  return {
    id: 'template-1',
    name: 'Sunday reminder',
    description: 'Sunday service run-up',
    state: 'ready',
    headRevision: 3,
    kinds: ['announce', 'reminder'],
    channels: ['email', 'sms', 'ussd'],
    scope: { include: [], exclude: [] },
    matchingEventCount: 4,
    inForceCount: 2,
    inForceOlderRevisionCount: 0,
    lastEditedAt: '2026-12-05T10:20:00.000Z',
    archivedAt: null,
    ...overrides,
  };
}

const COMMUNION_SCOPE: NotificationTemplateScope = {
  include: [
    { type: 'period', id: 'per-communion', label: 'Communion Week' },
    { type: 'weekday', id: 'SUN', label: 'Sunday' },
  ],
  exclude: [{ type: 'event', id: 'evt-harvest', label: 'Harvest Thanksgiving' }],
};

describe('the template library vocabulary', () => {
  it('labels each state and each chip filter', () => {
    expect(templateStateLabel('draft')).toBe('Draft');
    expect(templateStateLabel('ready')).toBe('Ready');
    expect(templateStateLabel('archived')).toBe('Archived');
    expect(templateStateFilterLabel('all')).toBe('All');
    expect(templateStateFilterLabel('draft')).toBe('Draft');
  });

  it('labels the kinds and the four content channels, `ussd` as the inbox', () => {
    expect(slotKindLabel('announce')).toBe('Announce');
    expect(slotKindLabel('last')).toBe('Last');
    expect(channelLabel('email')).toBe('Email');
    expect(channelLabel('whatsapp')).toBe('WhatsApp');
    expect(channelLabel('sms')).toBe('SMS');
    expect(channelLabel('ussd')).toBe('Inbox');
  });

  it('labels the six Applies-to types, the fourth by its own word', () => {
    expect(scopeTargetTypeLabel('event')).toBe('Event');
    expect(scopeTargetTypeLabel('period')).toBe('Period');
    expect(scopeTargetTypeLabel('audience')).toBe('Audience');
    expect(scopeTargetTypeLabel('venueType')).toBe('Venue type');
    expect(scopeTargetTypeLabel('weekday')).toBe('Weekday');
    expect(scopeTargetTypeLabel('tag')).toBe('Tag');
  });

  it('prefers the server-resolved label, then the closed set, then the id', () => {
    expect(scopeTargetLabel({ type: 'period', id: 'p1', label: 'Communion Week' })).toBe(
      'Communion Week',
    );
    expect(scopeTargetLabel({ type: 'venueType', id: 'hybrid' })).toBe('Hybrid');
    expect(scopeTargetLabel({ type: 'weekday', id: 'SUN' })).toBe('Sunday');
    expect(scopeTargetLabel({ type: 'weekday', id: 'mon' })).toBe('Monday');
    expect(scopeTargetLabel({ type: 'audience', id: 'aud-1' })).toBe('aud-1');
  });

  it('reads an empty scope as Global and an exception beside its includes', () => {
    expect(scopeSummaryText({ include: [], exclude: [] })).toBe('Global');
    expect(
      scopeSummaryText({
        include: [{ type: 'weekday', id: 'SUN' }],
        exclude: [],
      }),
    ).toBe('Sunday');
    expect(scopeSummaryText(COMMUNION_SCOPE)).toBe(
      'Communion Week, Sunday · except Harvest Thanksgiving',
    );
    expect(
      scopeSummaryText({
        include: [],
        exclude: [{ type: 'event', id: 'evt-1', label: 'Harvest Thanksgiving' }],
      }),
    ).toBe('Every event · except Harvest Thanksgiving');
  });

  it('counts every chip from the same rows', () => {
    const counts = templateStateCounts([
      row(),
      row({ id: '2', state: 'draft' }),
      row({ id: '3', state: 'archived' }),
      row({ id: '4' }),
    ]);

    expect(counts).toEqual({ all: 4, draft: 1, ready: 2, archived: 1 });
  });

  it('derives the panel meta from the rows it is showing', () => {
    const rows = [
      row({ matchingEventCount: 4, inForceCount: 2 }),
      row({ id: '2', state: 'draft', matchingEventCount: 1, inForceCount: 0 }),
    ];

    expect(templatesPanelMeta(rows, 8)).toBe('2 of 8 in view · 5 matching events · 2 in force');
  });

  it('counts a plan on an older frozen revision in the meta, like one on the head', () => {
    // An older revision still sends, so its plan is in force with the head's.
    const rows = [
      row({ inForceCount: 2, inForceOlderRevisionCount: 1 }),
      row({ id: '2', inForceCount: 0, inForceOlderRevisionCount: 3 }),
    ];

    expect(templatesPanelMeta(rows, 8)).toBe('2 of 8 in view · 8 matching events · 6 in force');
  });

  it("marks an Applies-to row include or except, FR-89's two words", () => {
    expect(scopeSideLabel('include')).toBe('include');
    expect(scopeSideLabel('exclude')).toBe('except');
  });

  it('uses the singular for one matching event', () => {
    expect(templatesPanelMeta([row({ matchingEventCount: 1, inForceCount: 0 })], 1)).toBe(
      '1 of 1 in view · 1 matching event · 0 in force',
    );
  });

  it('reads an archived row as archived with the plans it still serves', () => {
    // The head's plans and an older frozen one's alike: the row still sends them.
    expect(archivedRowStateText(row({ inForceCount: 2, inForceOlderRevisionCount: 1 }))).toBe(
      'archived · in force on 3',
    );
  });

  it('formats the last edit through the shared formatter and keeps a dash for no value', () => {
    expect(lastEditedText('2026-12-05T10:20:00.000Z', () => 'Dec 5, 2026, 10:20')).toBe(
      'Dec 5, 2026, 10:20',
    );
    expect(lastEditedText('not-a-date', () => '')).toBe('—');
  });
});
