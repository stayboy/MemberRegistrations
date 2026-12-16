import { describe, expect, it } from 'vitest';
import {
  clearComposeDraft,
  composeDraftKey,
  COMPOSE_DRAFT_VERSION,
  newComposeDraftId,
  readComposeDraft,
  saveComposeDraft,
  sweepComposeDrafts,
  type ComposeDraftEntry,
} from './notification-compose-draft';

/**
 * The composer's client-side draft (FR-83, Q6): one versioned entry per event and
 * date in `sessionStorage`, restored through a re-compose and swept when its date
 * has passed.
 */

class MemoryStorage implements Storage {
  private readonly entries = new Map<string, string>();

  get length(): number {
    return this.entries.size;
  }

  clear(): void {
    this.entries.clear();
  }

  getItem(key: string): string | null {
    return this.entries.get(key) ?? null;
  }

  key(index: number): string | null {
    return [...this.entries.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.entries.delete(key);
  }

  setItem(key: string, value: string): void {
    this.entries.set(key, value);
  }
}

function entry(overrides: Partial<ComposeDraftEntry> = {}): ComposeDraftEntry {
  return {
    v: COMPOSE_DRAFT_VERSION,
    draftId: '0f7d4f8e-5f7d-4c2b-9d5a-1f2e3d4c5b6a',
    occurrenceDate: '2026-12-13',
    step: 'why',
    page: 'sms',
    reasonId: null,
    reason: '',
    title: '',
    content: null,
    savedAt: '2026-12-16T09:00:00.000Z',
    ...overrides,
  };
}

describe('the compose draft key', () => {
  it('is notification-compose:{eventId}:{date}', () => {
    expect(composeDraftKey('event-1', '2026-12-13')).toBe(
      'notification-compose:event-1:2026-12-13',
    );
  });
});

describe('the compose draft entry', () => {
  it('round-trips the whole authored content through the storage', () => {
    const storage = new MemoryStorage();
    const saved = entry({
      step: 'content',
      page: 'whatsapp',
      reasonId: 'reason-1',
      reason: 'Roofing work.',
      title: 'Weather',
      content: {
        body: 'Sunday Service is cancelled.',
        email: { subject: 'Sunday Service on 13 Dec is cancelled', body: 'The email text.' },
        whatsapp: { template: 'service_cancelled_v1', parameterMap: { reason: 1, eventName: 2 } },
      },
    });
    saveComposeDraft(storage, 'event-1', saved);

    expect(readComposeDraft(storage, 'event-1', '2026-12-13')).toEqual(saved);
    expect(readComposeDraft(storage, 'event-2', '2026-12-13')).toBeNull();
  });

  it('drops a v1 entry rather than reading its old content shape', () => {
    const storage = new MemoryStorage();
    storage.setItem(
      composeDraftKey('event-1', '2026-12-13'),
      JSON.stringify({ ...entry(), v: 1, content: { body: 'x', subject: 'y' } }),
    );
    expect(readComposeDraft(storage, 'event-1', '2026-12-13')).toBeNull();
  });

  it('ignores an unreadable, versionless or mismatched entry', () => {
    const storage = new MemoryStorage();
    storage.setItem(composeDraftKey('event-1', '2026-12-13'), 'not json');
    expect(readComposeDraft(storage, 'event-1', '2026-12-13')).toBeNull();

    storage.setItem(
      composeDraftKey('event-1', '2026-12-13'),
      JSON.stringify({ ...entry(), v: 99 }),
    );
    expect(readComposeDraft(storage, 'event-1', '2026-12-13')).toBeNull();

    storage.setItem(
      composeDraftKey('event-1', '2026-12-13'),
      JSON.stringify(entry({ occurrenceDate: '2026-12-20' })),
    );
    expect(readComposeDraft(storage, 'event-1', '2026-12-13')).toBeNull();

    storage.setItem(
      composeDraftKey('event-1', '2026-12-13'),
      JSON.stringify({
        ...entry(),
        content: { whatsapp: { template: 't', parameterMap: { reason: 0 } } },
      }),
    );
    expect(readComposeDraft(storage, 'event-1', '2026-12-13')).toBeNull();
  });

  it('is cleared only by the caller that sends, never by a read', () => {
    const storage = new MemoryStorage();
    saveComposeDraft(storage, 'event-1', entry());
    readComposeDraft(storage, 'event-1', '2026-12-13');
    expect(storage.length).toBe(1);

    clearComposeDraft(storage, 'event-1', '2026-12-13');
    expect(storage.length).toBe(0);
  });

  it('sweeps the keys whose date has passed, and nothing else', () => {
    const storage = new MemoryStorage();
    saveComposeDraft(storage, 'event-1', entry({ occurrenceDate: '2026-12-06' }));
    saveComposeDraft(storage, 'event-1', entry({ occurrenceDate: '2026-12-13' }));
    saveComposeDraft(storage, 'event-2', entry({ occurrenceDate: '2026-12-20' }));
    storage.setItem('mr.datetime.v1', '{"dateStyle":"iso"}');

    const removed = sweepComposeDrafts(storage, '2026-12-13');

    expect(removed).toEqual(['notification-compose:event-1:2026-12-06']);
    expect(readComposeDraft(storage, 'event-1', '2026-12-06')).toBeNull();
    expect(readComposeDraft(storage, 'event-1', '2026-12-13')).not.toBeNull();
    expect(readComposeDraft(storage, 'event-2', '2026-12-20')).not.toBeNull();
    expect(storage.getItem('mr.datetime.v1')).not.toBeNull();
  });
});

describe('the draft id', () => {
  it('is a client uuid', () => {
    const first = newComposeDraftId();
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(newComposeDraftId()).not.toBe(first);
  });
});
