/**
 * Native SuperMemo-2 (SM-2) Spaced Repetition Scheduling Engine
 * Self-contained in-browser memory retention algorithm.
 * Zero external Anki dependencies.
 */

export type SRSRating = 'again' | 'good';

export interface SRSCardState {
  cardId: string;
  repetitions: number;    // n: number of consecutive successful recalls
  interval: number;       // I: review interval in days
  easeFactor: number;     // EF: difficulty factor (minimum 1.3, default 2.5)
  lastReviewed: number;   // Unix timestamp (ms)
  dueDate: number;        // Unix timestamp (ms)
  nextReview?: number;    // Alias for dueDate (ms)
  totalReviews: number;
  totalLapses: number;
  lapses?: number;
  history?: any[];
}

export interface SRSDeckItem {
  id: string;
  level?: number;
  [key: string]: any;
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const RELEARN_MS = 10 * 60 * 1000;
const REQUEUE_GAP = 4;
const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
const MIN_EASE_FACTOR = 1.3;
const DEFAULT_EASE_FACTOR = 2.5;
const TIER3_DEFAULT_EASE_FACTOR = 2.3;

export class SRSEngine {
  /**
   * Initializes a default state for a new card.
   * Higher difficulty levels (Level >= 3, e.g. C2/GRE) start with default Ease Factor 2.30
   * (instead of 2.50) to reflect intrinsic cognitive load.
   */
  public static createInitialState(cardId: string, level: number = 1): SRSCardState {
    const easeFactor = (typeof level === 'number' && level >= 3)
      ? TIER3_DEFAULT_EASE_FACTOR
      : DEFAULT_EASE_FACTOR;

    return {
      cardId,
      repetitions: 0,
      interval: 0,
      easeFactor,
      lastReviewed: 0,
      dueDate: Date.now(), // Due immediately
      totalReviews: 0,
      totalLapses: 0
    };
  }

  /**
   * Adds or bookmarks a card into the SRS deck with an initial state.
   * If already present, returns the existing state.
   */
  public static addCard(
    cardId: string,
    level: number = 1,
    cardStates?: Record<string, SRSCardState>
  ): SRSCardState {
    if (cardStates) {
      if (!cardStates[cardId]) {
        cardStates[cardId] = this.createInitialState(cardId, level);
      }
      return cardStates[cardId];
    }

    if (typeof window !== 'undefined' && (window as any).StorageManager) {
      const sm = (window as any).StorageManager;
      if (typeof sm.getCardState === 'function' && typeof sm.addCardState === 'function') {
        const existing = sm.getCardState(cardId);
        if (existing) return existing;
        const state = this.createInitialState(cardId, level);
        sm.addCardState(cardId, state);
        return state;
      }
    }

    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem('STARK_ENG_STATE');
        const parsed = raw ? JSON.parse(raw) : {};
        parsed.cardStates = parsed.cardStates || {};
        if (parsed.cardStates[cardId]) {
          return parsed.cardStates[cardId];
        }
        const state = this.createInitialState(cardId, level);
        parsed.cardStates[cardId] = state;
        parsed.lastSyncTimestamp = Date.now();
        localStorage.setItem('STARK_ENG_STATE', JSON.stringify(parsed));
        return state;
      } catch {
        // Fallback
      }
    }

    return this.createInitialState(cardId, level);
  }

  /**
   * Calculates next SM-2 interval and updates card state based on user rating.
   * Rating 'again': Resets repetitions to 0, due again in 10 minutes, decreases EF.
   * Rating 'good': Increments repetitions, calculates exponential interval, increases EF.
   */
  public static rateCard(
    currentState: SRSCardState | undefined,
    cardId: string,
    rating: SRSRating,
    level: number = 1
  ): SRSCardState {
    const state: SRSCardState = currentState
      ? { ...currentState }
      : this.createInitialState(cardId, level);

    const now = Date.now();
    state.lastReviewed = now;
    state.totalReviews += 1;

    if (rating === 'again') {
      // Lapse occurred: Reset streak
      state.repetitions = 0;
      state.interval = 0;
      state.totalLapses += 1;
      // Decrease ease factor, bounded at minimum 1.3
      state.easeFactor = Math.max(MIN_EASE_FACTOR, Number((state.easeFactor - 0.2).toFixed(2)));
      state.dueDate = now + RELEARN_MS;
    } else {
      // Successful recall ('good')
      if (state.repetitions === 0) {
        state.interval = 1;
      } else if (state.repetitions === 1) {
        state.interval = 6;
      } else {
        state.interval = Math.round(state.interval * state.easeFactor);
      }
      state.repetitions += 1;
      // Grade 4 ('good'): Ease Factor remains unchanged in SM-2 formula (ΔEF = 0)
      state.dueDate = now + (state.interval * ONE_DAY_MS);
    }
    // Imported cards may carry this alias; a stale one would keep the card due forever
    if (state.nextReview !== undefined) state.nextReview = state.dueDate;

    return state;
  }

  /**
   * Moves a forgotten card a few places later so it returns in the same session.
   * The next card slides into `index`; the last card stays where it is.
   */
  public static requeue<T>(list: T[], index: number): T[] {
    const next = [...list];
    const [card] = next.splice(index, 1);
    next.splice(Math.min(index + REQUEUE_GAP, next.length), 0, card);
    return next;
  }

  /**
   * Filters and sorts a deck into due cards, prioritizing overdue items.
   */
  public static getDueCards<T extends SRSDeckItem>(
    deck: T[],
    cardStates: Record<string, SRSCardState>,
    limit: number = 20
  ): T[] {
    const now = Date.now();

    const dueList = deck.filter(item => {
      const state = cardStates[item.id];
      if (!state) return true; // Unseen cards are due
      return state.dueDate <= now;
    });

    // Split into overdue review cards vs. unseen new cards
    const overdue = dueList.filter(item => !!cardStates[item.id]);
    const unseen = dueList.filter(item => !cardStates[item.id]);

    // Sort overdue: oldest due date first
    overdue.sort((a, b) => cardStates[a.id].dueDate - cardStates[b.id].dueDate);

    return [...overdue, ...unseen].slice(0, limit);
  }

  /** The whole deck in study order: due cards (oldest first), new cards, then the ones that are not due yet. */
  public static studyOrder<T extends SRSDeckItem>(deck: T[], cardStates: Record<string, SRSCardState>): T[] {
    const now = Date.now();
    const ready = this.getDueCards(deck, cardStates, deck.length);
    const later = deck.filter(item => cardStates[item.id]?.dueDate > now)
      .sort((a, b) => cardStates[a.id].dueDate - cardStates[b.id].dueDate);
    return [...ready, ...later];
  }

  /**
   * Roguelike surprise Remind Card injection.
   * Samples a card to test and reinforce long-term retention:
   * - Must be from an earlier level (level < currentLevel) OR have previous lapses (totalLapses > 0).
   * - Guard: Ensures the card has NOT been reviewed in the last 2 hours.
   * Returns null if no eligible candidates exist.
   */
  public static getRemindCard<T extends SRSDeckItem = SRSDeckItem>(
    deck: T[],
    cardStates: Record<string, SRSCardState>,
    currentLevel: number
  ): T | null {
    const now = Date.now();

    const candidates = deck.filter(item => {
      const state = cardStates[item.id];

      // Guard: Exclude if reviewed in the last 2 hours
      if (state && state.lastReviewed > 0 && (now - state.lastReviewed < TWO_HOURS_MS)) {
        return false;
      }

      // Check item difficulty level
      let itemLevel = 1;
      if (typeof item.level === 'number') {
        itemLevel = item.level;
      } else if (item.category) {
        const cat = String(item.category).toUpperCase();
        if (cat === 'EVERYDAY' || cat === 'CONVERSATION') itemLevel = 1;
        else if (cat === 'BUSINESS') itemLevel = 2;
        else if (cat === 'ACADEMIC') itemLevel = 3;
        else if (cat === 'IDIOMS') itemLevel = 4;
      }

      const isEarlierLevel = itemLevel < currentLevel;
      const hasLapses = !!(state && state.totalLapses > 0);

      return isEarlierLevel || hasLapses;
    });

    if (candidates.length === 0) {
      return null;
    }

    const randomIndex = Math.floor(Math.random() * candidates.length);
    return candidates[randomIndex];
  }

  /**
   * Calculates overall memory retention statistics across the library.
   */
  public static calculateStats(
    totalItems: number,
    cardStates: Record<string, SRSCardState>
  ): {
    totalStudied: number;
    mastered: number;
    learning: number;
    retentionRate: number;
    dueCount: number;
  } {
    const states = Object.values(cardStates);
    const now = Date.now();
    let mastered = 0;
    let learning = 0;
    let dueCount = 0;
    let totalReviews = 0;
    let totalLapses = 0;

    for (const s of states) {
      if (s.repetitions >= 3) {
        mastered += 1;
      } else {
        learning += 1;
      }

      if (s.dueDate <= now) {
        dueCount += 1;
      }

      totalReviews += s.totalReviews;
      totalLapses += s.totalLapses;
    }

    // Unseen items count as due
    const unseen = Math.max(0, totalItems - states.length);
    dueCount += unseen;

    const successfulReviews = Math.max(0, totalReviews - totalLapses);
    const retentionRate = totalReviews > 0
      ? Math.round((successfulReviews / totalReviews) * 100)
      : 100;

    return {
      totalStudied: states.length,
      mastered,
      learning,
      retentionRate,
      dueCount
    };
  }

  /** Word cards the learner can open from the Words tab. Error-ledger entries share the store but have no deck. */
  public static isWordCard(cardId: string): boolean {
    return /^(vocab|colloc|saved)-/.test(cardId);
  }

  /**
   * Returns the count of word cards currently due for review.
   */
  public static getDueCount(cardStates?: Record<string, SRSCardState>, now: number = Date.now()): number {
    if (!cardStates) {
      if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
        try {
          const raw = localStorage.getItem('STARK_ENG_STATE');
          if (raw) {
            const parsed = JSON.parse(raw);
            cardStates = parsed.cardStates || {};
          }
        } catch {
          cardStates = {};
        }
      }
    }
    const states = cardStates || {};
    let count = 0;
    for (const id in states) {
      if (!this.isWordCard(id)) continue;
      const card = states[id];
      const dueTime = card?.nextReview ?? card?.dueDate;
      if (card && typeof dueTime === 'number' && (dueTime <= now || (card.nextReview && card.nextReview <= now))) {
        count++;
      }
    }
    return count;
  }
}
