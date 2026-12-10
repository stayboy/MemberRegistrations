import { describe, expect, it } from 'vitest';
import { NOTIFICATION_SLOT_PRESETS, notificationSlotPreset } from './notification-presets';

describe('the wizard’s five presets', () => {
  it('pairs each standard instant with its anchor, in wizard order (FR-70)', () => {
    expect(
      NOTIFICATION_SLOT_PRESETS.map((preset) => [preset.anchor, preset.offsetMinutes]),
    ).toEqual([
      ['event_start', 0],
      ['occurrence_start', -60],
      ['occurrence_start', -1440],
      ['occurrence_start', -10080],
      ['occurrence_end', 30],
    ]);
  });

  it('labels each preset with the words the spec uses', () => {
    expect(NOTIFICATION_SLOT_PRESETS.map((preset) => preset.label)).toEqual([
      "At the event's start",
      '1 hour before each occurrence',
      '1 day before each occurrence',
      '1 week before each occurrence',
      '30 minutes after each occurrence',
    ]);
  });

  it('keeps the ordering stable and each id unique', () => {
    const ids = NOTIFICATION_SLOT_PRESETS.map((preset) => preset.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual([
      'event-start',
      'hour-before',
      'day-before',
      'week-before',
      'minutes-after',
    ]);
  });

  it('finds one preset by id and nothing for an unknown id', () => {
    expect(notificationSlotPreset('day-before')).toMatchObject({
      anchor: 'occurrence_start',
      offsetMinutes: -1440,
    });
    expect(notificationSlotPreset('middle-of-the-night')).toBeNull();
  });
});
