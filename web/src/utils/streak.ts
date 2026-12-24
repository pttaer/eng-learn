/** Shared streak rules, so every counter in the app agrees. Dates are local 'YYYY-MM-DD'. */

/** Whole days from `last` to `today`; negative when the clock moved back. NaN when `last` is not a date. */
export const daysSince = (last: string, today: string): number =>
  Math.round((Date.parse(today) - Date.parse(last)) / 864e5);

/** Streak and date after studying on `today`. One missed day is forgiven (rest-day shield). */
export function advanceStreak(streak: number, last: string, today: string): { streak: number; last: string } {
  const gap = last ? daysSince(last, today) : NaN;
  if (Number.isNaN(gap)) return { streak: 1, last: today };
  if (gap === 0) return { streak: Math.max(1, streak), last };
  // Flying west, or a small clock correction: that day is already counted, so keep it
  if (gap < 0 && gap >= -2) return { streak: Math.max(1, streak), last };
  // The clock was wrong before: keep the streak and re-anchor it to the real date
  if (gap < 0) return { streak: Math.max(1, streak), last: today };
  return { streak: gap <= 2 ? streak + 1 : 1, last: today };
}

/** The streak to display: 0 once it can no longer be continued. */
export function liveStreak(streak: number, last: string, today: string): number {
  if (!last || !(streak > 0)) return 0;
  const gap = daysSince(last, today);
  return Number.isNaN(gap) || gap > 2 ? 0 : streak;
}
