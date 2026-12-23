import { zonedWallClockToUtc } from './plan.js';

/**
 * Bounded quiet hours (member-registrations-member-notifications.md round 2).
 * One daily window of 1-4 hours at `quietFrom` in the church timezone, intersected
 * with the church send window; a due reminder or plan slot of kind
 * announce/reminder/last inside either is held to the first opening outside both.
 * `starts` alerts and `change` notices bypass quiet hours.
 */

export interface QuietHoursSettings {
  quietFrom: string | null;
  quietHours: number | null;
}

export interface ChurchWindow {
  sendMode: 'always' | 'window' | 'daily';
  sendFrom: string;
  sendTo: string;
  sendHour: string;
  churchTimezone: string;
}

const DAY_MINUTES = 1440;

function clockMinutes(value: string): number {
  const [hour, minute] = value.slice(0, 5).split(':').map(Number);
  return (hour ?? 0) * 60 + (minute ?? 0);
}

function clockOf(minutes: number): string {
  const hour = Math.floor(minutes / 60) % 24;
  const minute = minutes % 60;
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function localParts(instant: Date, timeZone: string): { date: string; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(instant);
  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') values[part.type] = part.value;
  }
  return {
    date: `${values.year}-${values.month}-${values.day}`,
    minutes: Number(values.hour) * 60 + Number(values.minute),
  };
}

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  const next = new Date(Date.UTC(year!, month! - 1, day! + days));
  return next.toISOString().slice(0, 10);
}

/** Whether local wall-clock minutes fall inside the member's quiet window. */
export function inQuietHours(minutes: number, quiet: QuietHoursSettings): boolean {
  if (!quiet.quietFrom || !quiet.quietHours) return false;
  const start = clockMinutes(quiet.quietFrom);
  const span = quiet.quietHours * 60;
  const offset = (minutes - start + DAY_MINUTES) % DAY_MINUTES;
  return offset < span;
}

function churchWindowAllows(minutes: number, defaults: ChurchWindow): boolean {
  if (defaults.sendMode !== 'window') return true;
  const from = clockMinutes(defaults.sendFrom);
  const to = clockMinutes(defaults.sendTo);
  if (from === to) return true;
  return minutes >= from && minutes < to;
}

export function isHeldAt(
  instant: Date,
  quiet: QuietHoursSettings,
  defaults: ChurchWindow,
): boolean {
  const local = localParts(instant, defaults.churchTimezone);
  return inQuietHours(local.minutes, quiet) || !churchWindowAllows(local.minutes, defaults);
}

export function holdReason(
  instant: Date,
  quiet: QuietHoursSettings,
  defaults: ChurchWindow,
): 'quiet_hours' | 'outside_window' | null {
  const local = localParts(instant, defaults.churchTimezone);
  if (inQuietHours(local.minutes, quiet)) return 'quiet_hours';
  if (!churchWindowAllows(local.minutes, defaults)) return 'outside_window';
  return null;
}

/**
 * The first opening outside both the member's quiet hours (when set) and the
 * church send window; returns `instant` unchanged when it is already inside
 * both (or the kind bypasses the hold).
 */
export function quietHoldUntil(
  instant: Date,
  kind: string,
  quiet: QuietHoursSettings,
  defaults: ChurchWindow,
): Date {
  // Time-critical kinds bypass quiet hours: starts, change, opened,
  // activity-start; media_posted is held like announce/reminder.
  if (
    kind === 'starts' ||
    kind === 'change' ||
    kind === 'occurrence_opened' ||
    kind === 'activity_start'
  )
    return new Date(instant.getTime());
  // Quiet hours are off when absent, but the church send window still holds:
  // outside either window the first opening is the next allowed wall-clock time.
  const local = localParts(instant, defaults.churchTimezone);
  const allowed = (minutes: number): boolean =>
    churchWindowAllows(minutes, defaults) && !inQuietHours(minutes, quiet);
  if (allowed(local.minutes)) return new Date(instant.getTime());

  for (let delta = 1; delta <= DAY_MINUTES * 7; delta += 1) {
    const total = local.minutes + delta;
    const targetMinutes = total % DAY_MINUTES;
    if (!allowed(targetMinutes)) continue;
    const dayOffset = Math.floor(total / DAY_MINUTES);
    const targetDate = addDays(local.date, dayOffset);
    return zonedWallClockToUtc(targetDate, clockOf(targetMinutes), defaults.churchTimezone);
  }
  return new Date(instant.getTime());
}
