/**
 * RPG PROGRESSION ENGINE
 * Singleton managing player XP, Level (Level = Math.floor(Math.sqrt(xp / 100)) + 1),
 * consecutive day streak calculation, and 3 daily quests.
 * Persists to localStorage key: 'eng_progression_v1'.
 * Zero external dependencies.
 */

import { AudioSynthesizer } from './audio-synthesizer';
import { AcousticHaptics } from './acoustic-haptics';
import { StorageManager } from '../utils/storage';
import { advanceStreak, daysSince, liveStreak } from '../utils/streak';
import { WorldStateEngine } from './goap/world-state';
import { GoalArbiter } from './goap/goal-arbiter';
import { GoapPlanner } from './goap/planner';
import { DEFAULT_GOAP_ACTIONS } from './goap/action-bank';

export interface DailyQuest {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  xpReward: number;
  completed: boolean;
  category: 'srs' | 'copywork' | 'studio' | 'reading' | 'grammar' | string;
}

export interface ProgressionState {
  xp: number;
  level: number;
  streak: number;
  lastActiveDate: string; // ISO format 'YYYY-MM-DD'
  lastQuestDate?: string; // ISO format 'YYYY-MM-DD'
  /** Practice counted since lastQuestDate rolled over, by category ('srs', 'listening', 'sounds'...). */
  activityToday?: Record<string, number>;
  xpToday?: number; // earned since lastQuestDate rolled over; compared with the daily XP goal
  quests: DailyQuest[];
}

export interface LevelInfo {
  level: number;
  xp: number;
  currentLevelBaseXP: number;
  nextLevelXP: number;
  progressInLevel: number;
  spanInLevel: number;
  percentage: number;
  rankTitle: string;
}

export const STORAGE_KEY = 'eng_progression_v1';

export const DEFAULT_DAILY_QUESTS: DailyQuest[] = [
  {
    id: 'quest_srs_colloc',
    title: 'Lexicon & SRS Drill',
    description: 'Review 15 Collocations or Spaced Repetition flashcards',
    current: 0,
    target: 15,
    xpReward: 50,
    completed: false,
    category: 'srs'
  },
  {
    id: 'quest_copywork',
    title: 'Franklin Copywork',
    description: 'Complete 1 Benjamin Franklin rhetorical writing session',
    current: 0,
    target: 1,
    xpReward: 75,
    completed: false,
    category: 'copywork'
  },
  {
    id: 'quest_studio_drill',
    title: 'Acoustic or Syntactic Studio',
    description: 'Complete 1 Speaking 4-3-2 take, Transcription, or Grammar matrix',
    current: 0,
    target: 1,
    xpReward: 75,
    completed: false,
    category: 'studio'
  }
];

const isQuest = (q: any): q is DailyQuest =>
  !!q && typeof q === 'object' && typeof q.id === 'string' && typeof q.category === 'string'
  && Number.isFinite(q.current) && Number.isFinite(q.target) && Number.isFinite(q.xpReward);

/** Daily XP target chosen in Settings. */
export function getDailyGoalXp(): number {
  try {
    const v = parseInt(localStorage.getItem('eng_daily_goal_xp') || '', 10);
    if (v > 0) return v;
  } catch { /* storage blocked */ }
  return 100;
}

export function generateDynamicQuests(): DailyQuest[] {
  try {
    const ws = WorldStateEngine.getCurrentState(StorageManager.getDailyTimeBudget());
    const goal = GoalArbiter.selectGoal(ws, StorageManager.isWeaknessFirstEnabled());
    const plan = GoapPlanner.plan(ws, goal, DEFAULT_GOAP_ACTIONS);

    if (plan && plan.actions.length > 0) {
      return plan.actions.slice(0, 3).map((act, idx) => ({
        id: `quest_goap_${act.id}_${idx}`,
        title: act.title,
        description: `One ${act.title} session`,
        current: 0,
        target: act.id === 'act_srs_review' ? 15 : (act.id === 'act_mistake_blitz' ? 2 : 1),
        xpReward: 50 + idx * 25,
        completed: false,
        category: act.id.replace('act_', '')
      }));
    }
  } catch {
    // Safe degrade to defaults if planner unavailable
  }

  return structuredClone(DEFAULT_DAILY_QUESTS);
}

export function getTodayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getYesterdayString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const getDaysBetween = (d1: string, d2: string): number =>
  (!d1 || !d2) ? 999 : Math.abs(daysSince(d1, d2));

export function calculateLevelFromXP(xp: number): number {
  const validXp = Math.max(0, xp || 0);
  return Math.floor(Math.sqrt(validXp / 100)) + 1;
}

/** i18n key stem for a quest. Planner quests are 'quest_goap_<actionId>_<index>': translate them by action. */
export function questKey(id: string): string {
  const m = id.match(/^quest_goap_(act_[a-z_]+?)_\d+$/);
  return 'quest.' + (m ? m[1] : id);
}

export function getRankTitle(level: number): string {
  if (level <= 1) return 'NOVICE INITIATE';
  if (level <= 2) return 'APPRENTICE SCHOLAR';
  if (level <= 4) return 'ADEPT LINGUIST';
  if (level <= 6) return 'RHETORICAL PRACTITIONER';
  if (level <= 9) return 'C2 SYNTACTIC MASTER';
  return 'APEX C2 SCHOLAR';
}

export class ProgressionEngine {
  private static instance: ProgressionEngine | null = null;
  private state: ProgressionState;
  private listeners: Set<(state: ProgressionState) => void> = new Set();

  private constructor() {
    this.state = this.loadInitialState();
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      // The app is often left open overnight: roll the quests over when it comes back
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && this.rollDay()) this.notifyListeners();
      });
    }
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      const replan = () => {
        this.rollDay();
        // Apply new study settings today, unless today's quests are already under way
        if (this.state.quests.every(q => !q.completed && q.current === 0)) this.resetDailyQuests();
      };
      window.addEventListener('time-budget-change', replan);
      window.addEventListener('weakness-first-change', replan);
    }
  }

  /** New local day: fresh quests and a fresh XP count. True when the day changed. */
  private rollDay(): boolean {
    const today = getTodayString();
    if (this.state.lastQuestDate === today) return false;
    this.state.quests = generateDynamicQuests();
    this.state.lastQuestDate = today;
    this.state.xpToday = 0;
    this.state.activityToday = {};
    this.persist(this.state);
    return true;
  }

  public static getInstance(): ProgressionEngine {
    if (!this.instance) {
      this.instance = new ProgressionEngine();
    }
    return this.instance;
  }

  // Static Convenience Facade
  public static getState(): ProgressionState {
    return this.getInstance().getState();
  }

  public static getLevelInfo(): LevelInfo {
    return this.getInstance().getLevelInfo();
  }

  public static addXP(amount: number): void {
    this.getInstance().addXP(amount);
  }

  public static recordActivity(category: string, amount: number = 1): void {
    this.getInstance().recordActivity(category, amount);
  }

  /** How many times something was practised today. */
  public static activityToday(category: string): number {
    return this.getInstance().getState().activityToday?.[category] ?? 0;
  }

  public static onProgressUpdate(callback: (state: ProgressionState) => void): () => void {
    return this.getInstance().onProgressUpdate(callback);
  }

  public static resetDailyQuests(): void {
    this.getInstance().resetDailyQuests();
  }

  public static resetAll(): void {
    this.getInstance().resetAll();
  }

  private loadInitialState(): ProgressionState {
    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<ProgressionState>;
          if (parsed && typeof parsed === 'object') {
            const xp = Math.max(0, Number.isFinite(parsed.xp) ? parsed.xp as number : 0);
            const level = calculateLevelFromXP(xp);
            const loadedState: ProgressionState = {
              xp,
              level,
              streak: Math.max(0, Number.isFinite(parsed.streak) ? parsed.streak as number : 0),
              lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : '',
              lastQuestDate: typeof parsed.lastQuestDate === 'string' ? parsed.lastQuestDate : getTodayString(),
              xpToday: Number.isFinite(parsed.xpToday) ? parsed.xpToday : 0,
              activityToday: parsed.activityToday && typeof parsed.activityToday === 'object' ? parsed.activityToday : {},
              // The planner may set fewer than three quests, so any non-empty valid list counts
              quests: Array.isArray(parsed.quests) && parsed.quests.length > 0 && parsed.quests.every(isQuest)
                ? parsed.quests
                : generateDynamicQuests()
            };

            // Check if day changed to reset daily quests
            const today = getTodayString();
            if (loadedState.lastQuestDate && loadedState.lastQuestDate !== today) {
              loadedState.quests = generateDynamicQuests();
              loadedState.lastQuestDate = today;
              loadedState.xpToday = 0;
              loadedState.activityToday = {};
            }

            return loadedState;
          }
        }
      }
    } catch (err) {
      console.warn('[PROGRESSION] Failed to parse localStorage state:', err);
    }

    // Default Fresh State
    let initialStreak = 0;
    let initialLastActive = '';
    try {
      const storageState = StorageManager.loadState();
      if (storageState?.streak?.currentStreak) {
        initialStreak = storageState.streak.currentStreak;
        initialLastActive = storageState.streak.lastActiveDate || '';
      }
    } catch {
      // StorageManager unavailable or not initialized
    }

    const defaultState: ProgressionState = {
      xp: 0,
      level: 1,
      streak: initialStreak,
      lastActiveDate: initialLastActive,
      lastQuestDate: getTodayString(),
      quests: generateDynamicQuests()
    };

    this.persist(defaultState);
    return defaultState;
  }

  private persist(stateToSave: ProgressionState): void {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
      }
    } catch (err) {
      console.error('[PROGRESSION] Failed to save state to localStorage:', err);
    }
  }

  /**
   * The saved cards keep a streak of their own. When it is ahead (a review in the 3D view, a restored backup),
   * follow it, so every screen shows the same number.
   */
  private followStorageStreak(): void {
    try {
      const saved = StorageManager.loadState().streak;
      if (!saved?.lastActiveDate || saved.lastActiveDate < this.state.lastActiveDate) return;
      const streak = Math.max(saved.currentStreak, liveStreak(this.state.streak, this.state.lastActiveDate, saved.lastActiveDate));
      if (streak === this.state.streak && saved.lastActiveDate === this.state.lastActiveDate) return;
      this.state.streak = streak;
      this.state.lastActiveDate = saved.lastActiveDate;
      this.persist(this.state);
    } catch { /* storage unavailable */ }
  }

  public getState(): ProgressionState {
    this.rollDay();
    this.followStorageStreak();
    return {
      ...this.state,
      streak: liveStreak(this.state.streak, this.state.lastActiveDate, getTodayString()),
      quests: this.state.quests.map(q => ({ ...q }))
    };
  }

  public getLevelInfo(): LevelInfo {
    const xp = this.state.xp;
    const level = this.state.level;
    const currentLevelBaseXP = Math.pow(level - 1, 2) * 100;
    const nextLevelXP = Math.pow(level, 2) * 100;
    const progressInLevel = Math.max(0, xp - currentLevelBaseXP);
    const spanInLevel = Math.max(1, nextLevelXP - currentLevelBaseXP);
    const percentage = Math.min(100, Math.max(0, Math.round((progressInLevel / spanInLevel) * 100)));
    const rankTitle = getRankTitle(level);

    return {
      level,
      xp,
      currentLevelBaseXP,
      nextLevelXP,
      progressInLevel,
      spanInLevel,
      percentage,
      rankTitle
    };
  }

  public touchStreak(): void {
    this.followStorageStreak();
    const today = getTodayString();
    if (this.state.lastActiveDate === today) {
      return;
    }

    // Rest Day Shield: exactly one missed day preserves streak continuity
    const shielded = !!this.state.lastActiveDate && daysSince(this.state.lastActiveDate, today) === 2;
    const next = advanceStreak(this.state.streak, this.state.lastActiveDate, today);
    this.state.streak = next.streak;
    this.state.lastActiveDate = next.last;
    try {
      StorageManager.touchDailyStreak(next.streak);
    } catch { /* storage unavailable */ }
    if (shielded) {
      try {
        AcousticHaptics.chime();
      } catch { }
    }
  }

  public addXP(amount: number, touch: boolean = true): void {
    if (!(amount > 0)) return;
    this.rollDay();

    if (touch) {
      this.touchStreak();
    }

    const oldLevel = this.state.level;
    this.state.xp += amount;
    const goal = getDailyGoalXp();
    const before = this.state.xpToday || 0;
    this.state.xpToday = before + amount;
    const goalReached = before < goal && this.state.xpToday >= goal;
    this.state.level = calculateLevelFromXP(this.state.xp);

    const leveledUp = this.state.level > oldLevel;
    if (leveledUp) {
      try {
        AudioSynthesizer.play('level-up');
        if (typeof window !== 'undefined' && (window as any).ParticleCanvas) {
          (window as any).ParticleCanvas.burst();
        }
      } catch {
        // Safe fallback in test environments
      }
    } else {
      try {
        AudioSynthesizer.playXpPickup();
      } catch {
        // Safe fallback in test environments
      }
    }

    this.persist(this.state);
    this.notifyListeners();
    if (goalReached && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent('eng:daily-goal-reached', { detail: { goal } }));
    }
  }

  public recordActivity(category: string, amount: number = 1): void {
    if (!(amount > 0)) return;
    this.rollDay();
    // Studying counts for the streak even when no quest matches
    this.touchStreak();

    let completedAny = false;

    // Normalize category
    const cat = category.toLowerCase().trim();
    this.state.activityToday = { ...this.state.activityToday, [cat]: (this.state.activityToday?.[cat] ?? 0) + amount };
    const ALIASES: Record<string, string[]> = {
      srs: ['colloc', 'vocab', 'srs', 'flashcard', 'srs_review'],
      srs_review: ['colloc', 'vocab', 'srs', 'flashcard', 'srs_review'],
      mistake_blitz: ['mistake', 'mistake_blitz', 'serl', 'rehab'],
      listening_traps: ['listening', 'listening_traps', 'speech', 'sounds'],
      weakness_drill: ['drill', 'drills', 'weakness_drill'],
      franklin_studio: ['writing', 'copywork', 'franklin_studio'],
      studio: ['speech', 'speaking', 'listening', 'grammar', 'mediation', 'studio'],
      copywork: ['writing', 'copywork']
    };

    for (const quest of this.state.quests) {
      if (quest.completed) continue;

      const matches = quest.category === cat || (ALIASES[quest.category]?.includes(cat) ?? false);

      if (matches) {
        quest.current = Math.min(quest.target, quest.current + amount);

        if (quest.current >= quest.target && !quest.completed) {
          quest.completed = true;
          completedAny = true;
          // Award XP bonus for quest completion
          this.addXP(quest.xpReward, false);
        }
      }
    }

    if (completedAny) {
      try {
        const allCompletedNow = this.state.quests.every(q => q.completed);
        if (allCompletedNow) {
          AcousticHaptics.chime();
        } else {
          AudioSynthesizer.play('absorb');
        }
        if (typeof window !== 'undefined' && (window as any).ParticleCanvas) {
          (window as any).ParticleCanvas.burst();
        }
      } catch {
        // Safe fallback
      }
    }

    this.persist(this.state);
    this.notifyListeners();
  }

  public resetDailyQuests(): void {
    this.state.quests = generateDynamicQuests();
    this.state.lastQuestDate = getTodayString();
    this.persist(this.state);
    this.notifyListeners();
  }

  public resetAll(): void {
    this.state = {
      xp: 0,
      level: 1,
      streak: 0,
      lastActiveDate: '',
      lastQuestDate: getTodayString(),
      xpToday: 0,
      activityToday: {},
      quests: generateDynamicQuests()
    };
    this.persist(this.state);
    this.notifyListeners();
  }

  public onProgressUpdate(callback: (state: ProgressionState) => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  private notifyListeners(): void {
    const currentState = this.getState();
    this.listeners.forEach((callback) => {
      try {
        callback(currentState);
      } catch (err) {
        console.error('[PROGRESSION] Error in progress listener:', err);
      }
    });
  }
}
