import { describe, expect, it } from 'vitest';
import {
  NOTIFICATION_OFFSET_BOUNDS,
  NOTIFICATION_SLOT_MAX,
  canAddNotificationSlot,
  isNotificationOffsetInBounds,
  isNotificationSlotCountInBounds,
  offsetInWords,
} from './notification-offset';

describe('the offset in words (AC-96)', () => {
  it('reads a day before each occurrence and a day before the event distinctly', () => {
    expect(offsetInWords('occurrence_start', -1440)).toBe('1 day before each occurrence');
    expect(offsetInWords('event_start', -1440)).toBe('1 day before the event');
  });

  it('reads a zero offset as where it sits, never as a direction', () => {
    expect(offsetInWords('event_start', 0)).toBe('at the event');
    expect(offsetInWords('occurrence_start', 0)).toBe('at each occurrence');
    expect(offsetInWords('event_end', 0)).toBe("at the event's end");
    expect(offsetInWords('occurrence_end', 0)).toBe("at each occurrence's end");
  });

  it('names the end of the event or the occurrence when the offset lands there', () => {
    expect(offsetInWords('occurrence_end', 30)).toBe("30 minutes after each occurrence's end");
    expect(offsetInWords('event_end', 1440)).toBe("1 day after the event's end");
  });

  it('reads a revision-anchored slot as the act of revising', () => {
    expect(offsetInWords('revision', 0)).toBe('when the template is revised');
  });

  it('chooses the largest whole unit and pluralises it', () => {
    expect(offsetInWords('occurrence_start', -10080)).toBe('1 week before each occurrence');
    expect(offsetInWords('event_start', 20160)).toBe('2 weeks after the event');
    expect(offsetInWords('occurrence_start', -2880)).toBe('2 days before each occurrence');
    expect(offsetInWords('occurrence_start', -120)).toBe('2 hours before each occurrence');
    expect(offsetInWords('occurrence_start', -2)).toBe('2 minutes before each occurrence');
  });

  it('falls back to minutes when the span is not a whole larger unit', () => {
    expect(offsetInWords('occurrence_start', -90)).toBe('90 minutes before each occurrence');
    expect(offsetInWords('occurrence_start', 1500)).toBe('25 hours after each occurrence');
  });
});

describe('the editor’s bounds', () => {
  it('holds the ±14-day offset and the 20-slot count the spec names', () => {
    expect(NOTIFICATION_OFFSET_BOUNDS).toEqual({ min: -20160, max: 20160 });
    expect(NOTIFICATION_SLOT_MAX).toBe(20);
  });

  it('accepts only whole minutes inside the offset bound', () => {
    expect(isNotificationOffsetInBounds(-20160)).toBe(true);
    expect(isNotificationOffsetInBounds(0)).toBe(true);
    expect(isNotificationOffsetInBounds(20160)).toBe(true);
    expect(isNotificationOffsetInBounds(-20161)).toBe(false);
    expect(isNotificationOffsetInBounds(20161)).toBe(false);
    expect(isNotificationOffsetInBounds(1.5)).toBe(false);
  });

  it('accepts a saveable count of one to twenty slots', () => {
    expect(isNotificationSlotCountInBounds(1)).toBe(true);
    expect(isNotificationSlotCountInBounds(20)).toBe(true);
    expect(isNotificationSlotCountInBounds(0)).toBe(false);
    expect(isNotificationSlotCountInBounds(21)).toBe(false);
  });

  it('stops offering add at the twentieth slot', () => {
    expect(canAddNotificationSlot(0)).toBe(true);
    expect(canAddNotificationSlot(19)).toBe(true);
    expect(canAddNotificationSlot(20)).toBe(false);
  });
});
