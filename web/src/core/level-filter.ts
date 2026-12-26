import { Cefr, CEFR_ORDER, effectiveLevel } from './cefr';
import { StorageManager } from '../utils/storage';

interface Leveled { cefrLevel?: string }

/** CEFR levels that have at least one item, in ladder order. */
export function levelsWithContent(items: Leveled[]): Cefr[] {
  const present = new Set(items.map(i => i.cefrLevel));
  return CEFR_ORDER.filter(l => present.has(l));
}

/** Learner's level (or specified preferred level), or the nearest level that has content. */
export function defaultLevel(items: Leveled[], preferredLevel?: Cefr): Cefr {
  return effectiveLevel(preferredLevel ?? StorageManager.getLearnerLevel(), new Set(levelsWithContent(items)));
}

/** 0 for the learner's own level, then the levels below it, then the ones above. */
export function levelDistance(itemLevel: Cefr, learnerLevel: Cefr): number {
  const gap = CEFR_ORDER.indexOf(itemLevel) - CEFR_ORDER.indexOf(learnerLevel);
  return gap <= 0 ? -gap : gap + CEFR_ORDER.length;
}

/** At most one level above the learner: hard enough to grow, not so hard that it scares them off. */
export function isWithinReach(itemLevel: Cefr, learnerLevel: Cefr): boolean {
  return CEFR_ORDER.indexOf(itemLevel) <= CEFR_ORDER.indexOf(learnerLevel) + 1;
}

/** The word-for-word lab starts at B2, so A1 and A2 learners are not sent there. */
export const isEscapeWithinReach = (): boolean => isWithinReach('B2', StorageManager.getLearnerLevel() || 'B2');

/**
 * Orders items for a learner: own level first, then easier, then harder ones.
 * Inside a level the groups take turns, so one topic does not fill a whole session.
 */
export function orderForLearner<T extends { cefrLevel: Cefr }>(items: T[], learnerLevel: Cefr, groupOf?: (item: T) => string): T[] {
  const byLevel = new Map<number, T[]>();
  items.forEach(item => {
    const distance = levelDistance(item.cefrLevel, learnerLevel);
    byLevel.set(distance, [...(byLevel.get(distance) ?? []), item]);
  });
  return [...byLevel.keys()].sort((a, b) => a - b).flatMap(distance => {
    const level = byLevel.get(distance) as T[];
    if (!groupOf) return level;
    const groups = new Map<string, T[]>();
    level.forEach(item => {
      const key = groupOf(item);
      const group = groups.get(key);
      if (group) group.push(item); else groups.set(key, [item]);
    });
    // Position inside the group as a share of its size spreads small and large groups evenly
    return [...groups.values()]
      .flatMap(group => group.map((item, i) => ({ item, at: (i + 0.5) / group.length })))
      .sort((a, b) => a.at - b.at)
      .map(entry => entry.item);
  });
}

export function levelChipsHtml(levels: Cefr[], active: Cefr): string {
  return levels
    .map(l => `<button type="button" class="hud-btn level-tab ${l === active ? 'active' : ''}" data-cefr="${l}" aria-pressed="${l === active}">${l}</button>`)
    .join('');
}

export function bindLevelChips(root: HTMLElement, onPick: (level: Cefr) => void): void {
  root.querySelectorAll('.level-tab').forEach(chip => {
    chip.addEventListener('click', () => onPick((chip as HTMLElement).dataset.cefr as Cefr));
  });
}

/** Chip row markup shared by the pillar control bars (hidden: level is set in onboarding / Profile / Settings). */
export function levelRowHtml(_items: Leveled[], _active: Cefr): string {
  return '';
}
