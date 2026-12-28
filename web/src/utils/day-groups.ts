import { getLocale, t } from '../core/i18n';
import { escapeHtml } from './html';
import { icon } from './icons';

const localeTag = (): string => (getLocale() === 'vi' ? 'vi-VN' : 'en-US');

export function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString(localeTag(), { hour: '2-digit', minute: '2-digit' });
}

export function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(localeTag(), { day: 'numeric', month: 'long', year: 'numeric' });
}

/** A day by name with its full date: "Hôm nay · 28 tháng 12, 2026". */
export function formatDay(timestamp: number): string {
  const day = new Date(timestamp).toDateString();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const full = formatDate(timestamp);
  if (day === new Date().toDateString()) return `${t('history.today')} · ${full}`;
  if (day === yesterday.toDateString()) return `${t('history.yesterday')} · ${full}`;
  return full;
}

/**
 * One foldable group per day, in the order the items come in. The first day starts open, the rest folded;
 * `opened` holds the days the learner opened or folded by hand.
 */
export function dayGroupsHtml<T>(items: T[], timeOf: (item: T) => number, itemHtml: (item: T) => string, opened: Map<string, boolean>): string {
  const days = new Map<string, T[]>();
  for (const item of items) {
    const day = new Date(timeOf(item)).toDateString();
    const group = days.get(day);
    if (group) group.push(item);
    else days.set(day, [item]);
  }
  return [...days].map(([day, group], index) => `
    <details class="day-group" data-day="${day}"${opened.get(day) ?? index === 0 ? ' open' : ''}>
      <summary>
        <span class="day-group-name">${escapeHtml(formatDay(timeOf(group[0])))}</span>
        <span class="day-group-count" aria-label="${escapeHtml(t('history.day_count', { n: group.length }))}">${group.length}</span>
        ${icon('chevronRight', 18)}
      </summary>
      <div class="day-group-items" role="list">${group.map(itemHtml).join('')}</div>
    </details>`).join('');
}

/** Call on click: remembers a day being opened or folded. True when the click was on a day heading. */
export function rememberDayToggle(target: HTMLElement, opened: Map<string, boolean>): boolean {
  const day = target.closest('.day-group > summary')?.parentElement as HTMLDetailsElement | null | undefined;
  if (!day?.dataset.day) return false;
  opened.set(day.dataset.day, !day.open); // the browser flips it after the click
  return true;
}

/** A row of filter buttons, each with `data-filter`. */
export function filterBarHtml(options: Array<{ id: string; label: string }>, active: string): string {
  return `
    <div class="ui-segmented day-filter" role="group" aria-label="${escapeHtml(t('history.filter_aria'))}">
      ${options.map(({ id, label }) => `
        <button type="button" class="ui-segmented-tab${id === active ? ' is-active' : ''}" data-filter="${id}"
          aria-pressed="${id === active}">${escapeHtml(label)}</button>`).join('')}
    </div>`;
}
