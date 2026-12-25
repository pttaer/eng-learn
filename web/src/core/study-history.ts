/**
 * How many cards the learner remembers, day by day, and where the recent pace leads.
 * A card counts as remembered when its last review was a success.
 */

import type { SRSCardState } from './srs-engine';

/** Remembered cards at the end of each study day, by local day 'YYYY-MM-DD'. */
export type StudyHistory = Record<string, number>;

export interface DayPoint {
  /** Days from today: -14 is two weeks ago, 30 is a month ahead. */
  day: number;
  value: number;
}

export interface StudyForecast {
  past: DayPoint[];
  now: number;
  /** Days still needed before a forecast is fair; 0 once there is one. */
  daysNeeded: number;
  /** Days the pace was measured over. */
  paceDays: number;
  /** Expected, slower-week and faster-week counts in 30 days. Null while days are needed. */
  ahead: { expected: number; low: number; high: number } | null;
}

export const FORECAST_DAYS = 30;
const PACE_DAYS = 14;
const MIN_DAYS = 7;
const DAY_MS = 86_400_000;

export function dayKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

const dayNumber = (key: string): number => Math.round(Date.parse(`${key}T00:00:00Z`) / DAY_MS);

export function countRemembered(cards: Record<string, SRSCardState>): number {
  return Object.values(cards).filter(c => c.repetitions > 0).length;
}

/** Stores today's count. The first entry also keeps where the learner stood before it, as yesterday's count. */
export function recordDay(history: StudyHistory | undefined, before: number, after: number, now: Date = new Date()): StudyHistory {
  const next = { ...history };
  if (Object.keys(next).length === 0) next[dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))] = before;
  next[dayKey(now)] = after;
  return next;
}

export function forecastStudy(history: StudyHistory | undefined, now: number, date: Date = new Date()): StudyForecast {
  const today = dayNumber(dayKey(date));
  const entries = Object.entries(history ?? {})
    .map(([key, value]) => ({ day: dayNumber(key) - today, value }))
    .filter(p => p.day < 0)
    .sort((a, b) => a.day - b.day);
  const tracked = entries.length ? -entries[0].day : 0;
  const paceDays = Math.min(PACE_DAYS, tracked);
  /** A day without study keeps the count of the last study day. */
  const at = (day: number): number => {
    if (day >= 0) return now;
    let value = entries[0].value;
    for (const p of entries) if (p.day <= day) value = p.value;
    return value;
  };
  const past: DayPoint[] = [];
  for (let day = -paceDays; day <= 0; day++) past.push({ day, value: at(day) });
  if (tracked < MIN_DAYS) return { past, now, daysNeeded: MIN_DAYS - tracked, paceDays, ahead: null };

  const middle = -Math.floor(paceDays / 2);
  const paces = [(at(middle) - at(-paceDays)) / (paceDays + middle), (now - at(middle)) / -middle];
  const reach = (perDay: number) => Math.max(0, Math.round(now + perDay * FORECAST_DAYS));
  return {
    past,
    now,
    daysNeeded: 0,
    paceDays,
    ahead: {
      expected: reach((now - at(-paceDays)) / paceDays),
      low: reach(Math.min(...paces)),
      high: reach(Math.max(...paces))
    }
  };
}
