import { describe, expect, it } from 'vitest';
import type { NotificationPreferenceRow } from '../api/notification-preferences';
import {
  groupPreferencesByMember,
  memberPreferencesSummary,
  mutesBlocksPanelMeta,
  mutesBlocksPagerMeta,
  memberMatchesClass,
  preferenceClassCounts,
  preferenceClassFilterLabel,
  preferenceCoversLabel,
  preferenceIdentityLabel,
  preferenceNarrowingLabel,
  preferenceScopeLabel,
  preferenceScopeWithKindLabel,
  preferenceSourceLabel,
  preferenceStatusLabel,
} from './notification-preferences';

/**
 * The Mutes & blocks page's own labels (N-12, FR-44). The grouping is the
 * landing's contract: one row per member, in name order, with the counts over
 * the members and the covers over the member's own preferences.
 */

function row(overrides: Partial<NotificationPreferenceRow> = {}): NotificationPreferenceRow {
  return {
    id: 'pref-1',
    kind: 'event_mute',
    memberNo: 'M-0431',
    displayName: 'Adaeze Okonkwo',
    gender: 'female',
    age: 34,
    scopeId: 'event-1',
    scope: 'Sunday Service',
    channel: null,
    kinds: null,
    expiresAt: '2026-12-19T00:00:00.000Z',
    source: 'ussd',
    ...overrides,
  };
}

describe('the preference labels', () => {
  it('names the identity with the gender and the age, and falls back to the name', () => {
    expect(preferenceIdentityLabel('Adaeze Okonkwo', 'female', 34)).toBe(
      'Adaeze Okonkwo (Female, 34y)',
    );
    expect(preferenceIdentityLabel('Adaeze Okonkwo', 'undisclosed', null)).toBe('Adaeze Okonkwo');
    expect(preferenceIdentityLabel('Adaeze Okonkwo', null, null)).toBe('Adaeze Okonkwo');
  });

  it('names the status, the source and the scope', () => {
    expect(preferenceStatusLabel(row())).toBe('Muted');
    expect(preferenceStatusLabel(row({ kind: 'channel_block', channel: 'sms' }))).toBe('Blocked');
    expect(preferenceSourceLabel(row())).toBe('Member');
    expect(preferenceSourceLabel(row({ source: 'admin' }))).toBe('Officer');
    expect(preferenceScopeLabel(row())).toBe('Sunday Service');
    expect(preferenceScopeLabel(row({ kind: 'channel_block', channel: 'whatsapp' }))).toBe(
      'WhatsApp',
    );
    expect(preferenceScopeWithKindLabel(row())).toBe('Sunday Service (event)');
    expect(
      preferenceScopeWithKindLabel(row({ kind: 'period_mute', scope: 'Communion Week' })),
    ).toBe('Communion Week (period)');
  });

  it('names the narrowing, or nothing for a whole mute', () => {
    expect(preferenceNarrowingLabel(row())).toBeNull();
    expect(preferenceNarrowingLabel(row({ kinds: ['reminder'] }))).toBe('Reminders');
    expect(preferenceNarrowingLabel(row({ kinds: ['announce', 'last'] }))).toBe(
      'Announcements, Last call',
    );
  });
});

describe('the landing grouping', () => {
  const rows = [
    row({ id: 'pref-1', memberNo: 'M-0431', displayName: 'Adaeze Okonkwo' }),
    row({
      id: 'pref-2',
      kind: 'period_mute',
      memberNo: 'M-0431',
      displayName: 'Adaeze Okonkwo',
      scopeId: 'communion-week',
      scope: 'Communion Week',
      expiresAt: '2026-12-12T00:00:00.000Z',
    }),
    row({
      id: 'pref-3',
      kind: 'channel_block',
      memberNo: 'M-0431',
      displayName: 'Adaeze Okonkwo',
      scopeId: null,
      scope: null,
      channel: 'whatsapp',
    }),
    row({ id: 'pref-4', memberNo: 'M-1103', displayName: 'Ama Serwaa', scope: 'Fellowship' }),
  ];

  it('groups the rows by member and orders them by name', () => {
    const groups = groupPreferencesByMember(rows);
    expect(groups.map((group) => group.memberNo)).toEqual(['M-0431', 'M-1103']);
    expect(groups[0]!.mutes).toHaveLength(2);
    expect(groups[0]!.blocks).toHaveLength(1);
    expect(groups[1]!.blocks).toHaveLength(0);
  });

  it('counts members, so Mutes and Blocks may exceed All', () => {
    const counts = preferenceClassCounts(groupPreferencesByMember(rows));
    expect(counts).toEqual({ all: 2, mutes: 2, blocks: 1 });
  });

  it('matches a member by class', () => {
    const groups = groupPreferencesByMember(rows);
    expect(memberMatchesClass(groups[0]!, 'all')).toBe(true);
    expect(memberMatchesClass(groups[0]!, 'mutes')).toBe(true);
    expect(memberMatchesClass(groups[0]!, 'blocks')).toBe(true);
    expect(memberMatchesClass(groups[1]!, 'blocks')).toBe(false);
  });

  it('names the covers: the first two, then the count of the rest', () => {
    const groups = groupPreferencesByMember(rows);
    expect(preferenceCoversLabel(groups[0]!)).toBe('Sunday Service, Communion Week +1');
    expect(preferenceCoversLabel(groups[1]!)).toBe('Fellowship');
  });

  it('names the next end date over the member’s own rows', () => {
    const groups = groupPreferencesByMember(rows);
    expect(groups[0]!.nextToEnd).toBe('2026-12-12T00:00:00.000Z');
    expect(groups[1]!.nextToEnd).toBe('2026-12-19T00:00:00.000Z');
  });

  it('names the panel meta and the pager', () => {
    expect(mutesBlocksPanelMeta(10, 13)).toBe('10 of 13 in view');
    expect(mutesBlocksPagerMeta(1, 2, 10)).toBe('Page 1 of 2 · 10 per page');
  });

  it('names the detail’s summary line', () => {
    const groups = groupPreferencesByMember(rows);
    expect(memberPreferencesSummary(groups[0]!)).toBe(
      '3 live preferences · 2 mutes · 1 channel block',
    );
    expect(memberPreferencesSummary(groups[1]!)).toBe('1 live preference · 1 mute');
  });

  it('names the chip labels', () => {
    expect(preferenceClassFilterLabel('all')).toBe('All');
    expect(preferenceClassFilterLabel('mutes')).toBe('Mutes');
    expect(preferenceClassFilterLabel('blocks')).toBe('Blocks');
  });
});
