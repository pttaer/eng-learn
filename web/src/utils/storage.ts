import { Cefr, isCefr } from '../core/cefr';
import { SKILL_BRANCHES } from '../core/skill-tree-data';
import { SRSCardState } from '../core/srs-engine';
import { StudyHistory, countRemembered, recordDay } from '../core/study-history';
import { advanceStreak, liveStreak } from './streak';
import type { ImportMode, ImportResult, UnifiedProfile } from '../core/profile-sync-engine';

export type { ImportMode, ImportResult, UnifiedProfile };

export interface ProfileSyncEngineAdapter {
  exportProfile(triggerDownload?: boolean): string;
  importProfile(jsonStr: string, mode?: ImportMode): ImportResult;
}

/** Daily study time the learner can pick in Settings. */
export const DAILY_MINUTES: readonly number[] = [10, 15, 30, 60];

export type SkillId = 'vocab' | 'grammar' | 'reading' | 'listening' | 'writing' | 'speaking';

export const ALL_SKILLS: readonly SkillId[] = ['vocab', 'grammar', 'reading', 'listening', 'writing', 'speaking'];

export interface SkillProfile {
  overall: Cefr;
  skills: Record<SkillId, Cefr>;
  assessedAt: string;
}

export type ErrorCode = 'G' | 'V' | 'WF' | 'C' | 'Sp' | 'P' | 'WO' | 'R' | 'Coh' | 'Pr';

export const ALL_ERROR_CODES: readonly ErrorCode[] = [
  'G', 'V', 'WF', 'C', 'Sp', 'P', 'WO', 'R', 'Coh', 'Pr'
];

export interface ErrorTaxonomyRecord {
  id: string;
  code: ErrorCode;
  subcategory?: string;
  contextPhrase: string;
  userFault: string;
  correction: string;
  isL1Transfer: boolean;
  l1Pattern?: string; // e.g., 'zero_copula', 'dual_conjunction', 'preposition_calque', 'final_consonant_drop'
  skill?: SkillId;
  timestamp: number;
  recurrenceCount: number;
  status: 'active' | 'in_remediation' | 'resolved';
  lastPracticedAt?: number;
  remediationCardId?: string;
}

export interface PreFlightChecklistRule {
  id: string;
  code: ErrorCode;
  ruleTitle: string;
  description: string;
  goodExample: string;
  badExample: string;
  cleanStreak: number; // Retires when >= 3
  createdAt: number;
}

export interface CatAssessmentRecord {
  skill: SkillId;
  theta: number; // Latent ability estimate (-3.0 to +3.0)
  sem: number;   // Standard Error of Measurement
  confidence: 'low' | 'medium' | 'high';
  itemsAdministered: number;
  calibratedLevel: Cefr;
  assessedAt: string;
}

export interface AppStorageState {
  version: number;
  learnerLevel: Cefr;
  skillLevels: Record<SkillId, Cefr>;
  skillProfileHistory?: SkillProfile[];
  placementDone: boolean;
  soundMuted: boolean;
  cardStates: Record<string, SRSCardState>;
  streak: {
    currentStreak: number;
    longestStreak: number;
    lastActiveDate: string; // ISO date 'YYYY-MM-DD'
  };
  habitProgress: Record<number, {
    completed: boolean;
    completedTasks: number[];
    completedAt?: number;
  }>;
  totalCardsReviewed: number;
  lastSyncTimestamp: number;
  notificationsEnabled?: boolean;
  musicVolume?: number;
  musicMode?: string;
  // v4 state extensions:
  errorLedger?: {
    records: Record<string, ErrorTaxonomyRecord>;
    checklist: PreFlightChecklistRule[];
    totalLogged: number;
    totalResolved: number;
  };
  catProfiles?: Partial<Record<SkillId, CatAssessmentRecord>>;
  onboardingProfile?: OnboardingProfile;
  /** Words saved by the learner, by card id. Ids starting with 'saved-' are words no built-in deck has. */
  savedWords?: Record<string, SavedWord>;
  /** Cards remembered at the end of each study day, for the progress chart. */
  studyHistory?: StudyHistory;
}

export interface SavedWord {
  word: string;
  definition: string;
  vietnamese: string;
  ipa?: string;
  pos?: string;
  example?: string;
  cefrLevel?: Cefr;
  savedAt: number;
}

export type LearnerJourney = 'fresh' | 'restarting' | 'stuck' | 'steady';
export type LearnerPace = 'light' | 'steady' | 'focused';
export type LearnerGoal = 'speaking' | 'listening' | 'vocab' | 'reading_writing';

export interface OnboardingProfile {
  journey: LearnerJourney;
  pace: LearnerPace;
  goals: LearnerGoal[];
  completedAt: number;
}

const STORAGE_KEY = 'STARK_ENG_STATE';
// Last state that loaded cleanly (refreshed once a day), used when the main copy is unreadable
const LAST_GOOD_KEY = 'STARK_ENG_STATE_LAST_GOOD';
const LAST_GOOD_DAY_KEY = 'eng_last_good_day';
// The unreadable copy itself, kept so nothing is destroyed
const DAMAGED_KEY = 'STARK_ENG_STATE_DAMAGED';

// Marker written by the retired "every flashcard Again is an error" path. Used only to purge that data.
export const SYNTHETIC_AGAIN_FAULT = 'Again (SRS Reset)';
export const CURRENT_VERSION = 4;

function getTodayString(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function defaultSkillLevels(level: Cefr = 'A1'): Record<SkillId, Cefr> {
  return {
    vocab: level,
    grammar: level,
    reading: level,
    listening: level,
    writing: level,
    speaking: level
  };
}

const DEFAULT_STATE: AppStorageState = {
  version: CURRENT_VERSION,
  learnerLevel: 'A1',
  skillLevels: defaultSkillLevels('A1'),
  skillProfileHistory: [],
  placementDone: false,
  soundMuted: false,
  cardStates: {},
  streak: {
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: ''
  },
  habitProgress: {},
  totalCardsReviewed: 0,
  lastSyncTimestamp: Date.now(),
  notificationsEnabled: false,
  musicVolume: 0.35,
  musicMode: 'off',
  errorLedger: {
    records: {},
    checklist: [],
    totalLogged: 0,
    totalResolved: 0
  },
  catProfiles: {}
};

const isObj = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown, fallback: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const objectsOnly = (v: unknown): Record<string, any> =>
  isObj(v) ? Object.fromEntries(Object.entries(v).filter(([, r]) => isObj(r))) : {};

export function setPref(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn('[STORAGE] Could not save preference', key, err);
  }
}

export class StorageManager {
  public static readonly CURRENT_VERSION = CURRENT_VERSION;
  private static cachedState: AppStorageState | null = null;

  public static clearCache(): void {
    this.cachedState = null;
  }

  public static loadState(): AppStorageState {
    if (this.cachedState) {
      return this.cachedState;
    }

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.cachedState = this.freshState();
        this.saveState(this.cachedState);
        return this.cachedState;
      }

      const parsed = JSON.parse(raw) as Partial<AppStorageState>;
      if (!isObj(parsed)) throw new Error('saved state is not an object');
      if (!isCefr(parsed.learnerLevel)) this.seedLegacyTreeProgress(parsed);
      const migratedLevel = this.migratedLevel(parsed);
      this.cachedState = this.sanitizeState(parsed, migratedLevel);
      const purged = this.purgeSyntheticAgainErrors(this.cachedState);
      if (purged || parsed.version !== CURRENT_VERSION || !parsed.skillLevels || !parsed.errorLedger) {
        this.saveState(this.cachedState);
      }
      this.rememberLastGood(raw);
      return this.cachedState;
    } catch (err) {
      console.error('[STORAGE] Saved state is unreadable, recovering.', err);
      this.cachedState = this.recoverState();
      return this.cachedState;
    }
  }

  /** A new default state. Never share DEFAULT_STATE itself: its nested objects would be mutated. */
  private static freshState(): AppStorageState {
    return { ...structuredClone(DEFAULT_STATE), lastSyncTimestamp: Date.now() };
  }

  /** Repairs each field on its own, so one bad record never costs the learner everything else. */
  public static sanitizeState(parsed: any, level: Cefr = this.migratedLevel(parsed)): AppStorageState {
    const base = this.freshState();
    const s = isObj(parsed.streak) ? parsed.streak : {};
    const cardStates = objectsOnly(parsed.cardStates);
    for (const [id, card] of Object.entries(cardStates)) {
      card.cardId = id;
      card.dueDate = num(card.dueDate, Date.now());
      card.easeFactor = Math.max(1.3, num(card.easeFactor, 2.5));
      for (const field of ['repetitions', 'interval', 'lastReviewed', 'totalReviews', 'totalLapses']) card[field] = Math.max(0, num(card[field], 0));
    }
    const habitProgress = objectsOnly(parsed.habitProgress);
    for (const day of Object.values(habitProgress)) {
      if (!Array.isArray(day.completedTasks)) day.completedTasks = [];
    }
    const state: any = {
      ...base,
      ...parsed,
      version: CURRENT_VERSION,
      learnerLevel: level,
      skillLevels: this.migratedSkillLevels(parsed, level),
      skillProfileHistory: Array.isArray(parsed.skillProfileHistory) ? parsed.skillProfileHistory.filter(isObj) : [],
      placementDone: parsed.placementDone ?? !isCefr(parsed.learnerLevel),
      streak: {
        currentStreak: Math.max(0, num(s.currentStreak, 0)),
        longestStreak: Math.max(0, num(s.longestStreak, 0)),
        lastActiveDate: typeof s.lastActiveDate === 'string' ? s.lastActiveDate : ''
      },
      habitProgress,
      cardStates,
      totalCardsReviewed: Math.max(0, num(parsed.totalCardsReviewed, 0)),
      errorLedger: this.migratedErrorLedger(parsed),
      catProfiles: objectsOnly(parsed.catProfiles)
    };
    if (parsed.treeProgress !== undefined) {
      state.treeProgress = isObj(parsed.treeProgress)
        ? Object.fromEntries(Object.entries(parsed.treeProgress).filter(([, v]) => typeof v === 'number' && Number.isFinite(v)))
        : {};
    }
    if (isObj(parsed.studyHistory)) {
      state.studyHistory = Object.fromEntries(
        Object.entries(parsed.studyHistory as Record<string, unknown>)
          .filter(([day, n]) => /^\d{4}-\d{2}-\d{2}$/.test(day) && typeof n === 'number' && Number.isFinite(n) && n >= 0)
      ) as StudyHistory;
    }
    if (parsed.savedWords !== undefined) {
      state.savedWords = Object.fromEntries(Object.entries(objectsOnly(parsed.savedWords)).filter(([, w]) => typeof w.word === 'string'));
    }
    const o = parsed.onboardingProfile;
    if (isObj(o)) state.onboardingProfile = { ...o, goals: Array.isArray(o.goals) ? o.goals : [] };
    else delete state.onboardingProfile;
    // The check-in used to save only the overall level and left every skill on A1
    if (ALL_SKILLS.every(skill => state.skillLevels[skill] === 'A1')) state.skillLevels = this.followOverallLevel(state, level);
    return state;
  }

  private static rememberLastGood(raw: string): void {
    try {
      const today = getTodayString();
      if (localStorage.getItem(LAST_GOOD_DAY_KEY) === today) return;
      localStorage.setItem(LAST_GOOD_KEY, raw);
      localStorage.setItem(LAST_GOOD_DAY_KEY, today);
    } catch { /* storage full or blocked: the spare copy is optional */ }
  }

  /** The main copy is unreadable: set it aside and restore the last good one. */
  private static recoverState(): AppStorageState {
    let state = this.freshState();
    try {
      const damaged = localStorage.getItem(STORAGE_KEY);
      const good = localStorage.getItem(LAST_GOOD_KEY);
      if (good) {
        const parsed = JSON.parse(good);
        if (isObj(parsed)) state = this.sanitizeState(parsed);
      }
      if (damaged) localStorage.setItem(DAMAGED_KEY, damaged);
    } catch { /* keep whatever was recovered so far */ }
    return state;
  }

  // v1 users saw the five B2-C2 tiers with default progress (tier 1 = 85, tier 2 = 60); freeze that so the new
  // lower tiers do not lock them out of what they had unlocked
  private static seedLegacyTreeProgress(parsed: any): void {
    const progress = parsed.treeProgress || (parsed.treeProgress = {});
    for (const branch of Object.values(SKILL_BRANCHES)) {
      for (const node of branch.nodes) {
        const legacyTier = node.level - 3;
        if (legacyTier >= 1 && progress[node.id] === undefined) progress[node.id] = legacyTier === 1 ? 85 : legacyTier === 2 ? 60 : 0;
      }
    }
  }

  // v1 states have no learnerLevel; those users were already working at B2+, so start them at B2
  private static migratedLevel(parsed: Partial<AppStorageState>): Cefr {
    return isCefr(parsed.learnerLevel) ? parsed.learnerLevel : 'B2';
  }

  private static defaultSkillLevels(level: Cefr): Record<SkillId, Cefr> {
    return {
      vocab: level,
      grammar: level,
      reading: level,
      listening: level,
      writing: level,
      speaking: level
    };
  }

  /** A skill keeps its own level only once a check has measured it; the others go by the level the learner chose. */
  private static followOverallLevel(state: AppStorageState, level: Cefr): Record<SkillId, Cefr> {
    const skills = this.migratedSkillLevels(state, level);
    if (state.skillProfileHistory?.length) return skills;
    for (const skill of ALL_SKILLS) if (!state.catProfiles?.[skill]) skills[skill] = level;
    return skills;
  }

  private static migratedSkillLevels(parsed: Partial<AppStorageState>, defaultLevel: Cefr): Record<SkillId, Cefr> {
    const raw = (parsed.skillLevels || {}) as Partial<Record<SkillId, Cefr>>;
    const result: Record<SkillId, Cefr> = this.defaultSkillLevels(defaultLevel);
    for (const skill of ALL_SKILLS) {
      if (isCefr(raw[skill])) {
        result[skill] = raw[skill] as Cefr;
      }
    }
    return result;
  }

  /**
   * Removes data written by the retired path that logged every flashcard "Again" as an error: the ledger
   * records, their SRS remediation cards (which were due immediately and fed the reminder's due-word list),
   * the counters, and checklist rules those records created. Idempotent; true only when something changed.
   * Delete this block once no build from before the fix is still in use.
   */
  private static purgeSyntheticAgainErrors(state: AppStorageState): boolean {
    const ledger = state.errorLedger;
    if (!ledger) return false;
    let changed = false;
    for (const [id, rec] of Object.entries(ledger.records)) {
      if (rec.userFault !== SYNTHETIC_AGAIN_FAULT) continue;
      if (rec.remediationCardId) delete state.cardStates[rec.remediationCardId];
      if (rec.status === 'resolved') ledger.totalResolved = Math.max(0, ledger.totalResolved - 1);
      ledger.totalLogged = Math.max(0, ledger.totalLogged - 1);
      delete ledger.records[id];
      changed = true;
    }
    const rules = ledger.checklist.filter(r => r.badExample !== SYNTHETIC_AGAIN_FAULT);
    if (rules.length !== ledger.checklist.length) {
      ledger.checklist = rules;
      changed = true;
    }
    return changed;
  }

  private static migratedErrorLedger(parsed: Partial<AppStorageState>): {
    records: Record<string, ErrorTaxonomyRecord>;
    checklist: PreFlightChecklistRule[];
    totalLogged: number;
    totalResolved: number;
  } {
    const existing = parsed.errorLedger;
    if (existing && typeof existing === 'object' && existing.records) {
      const records = objectsOnly(existing.records) as Record<string, ErrorTaxonomyRecord>;
      for (const rec of Object.values(records)) {
        rec.userFault = String(rec.userFault ?? '');
        rec.correction = String(rec.correction ?? '');
        rec.contextPhrase = String(rec.contextPhrase ?? '');
        rec.recurrenceCount = num(rec.recurrenceCount, 1);
        rec.timestamp = num(rec.timestamp, 0);
      }
      return {
        records,
        checklist: Array.isArray(existing.checklist) ? existing.checklist.filter(isObj) as PreFlightChecklistRule[] : [],
        totalLogged: typeof existing.totalLogged === 'number' ? existing.totalLogged : Object.keys(records).length,
        totalResolved: typeof existing.totalResolved === 'number' ? existing.totalResolved : 0
      };
    }
    return {
      records: {},
      checklist: [],
      totalLogged: 0,
      totalResolved: 0
    };
  }

  public static getSkillLevel(skill: SkillId): Cefr {
    const state = this.loadState();
    return state.skillLevels?.[skill] || state.learnerLevel || 'A1';
  }

  public static setSkillLevel(skill: SkillId, level: Cefr): void {
    const state = this.loadState();
    if (!state.skillLevels) {
      state.skillLevels = this.migratedSkillLevels(state, state.learnerLevel);
    }
    state.skillLevels[skill] = level;
    this.saveState(state);
  }

  public static getSkillProfile(): SkillProfile {
    const state = this.loadState();
    return {
      overall: state.learnerLevel,
      skills: { ...(state.skillLevels || this.defaultSkillLevels(state.learnerLevel)) },
      assessedAt: new Date().toISOString()
    };
  }

  public static saveSkillProfile(profile: SkillProfile): void {
    const state = this.loadState();
    state.learnerLevel = profile.overall;
    state.skillLevels = { ...profile.skills };
    state.placementDone = true;
    if (!Array.isArray(state.skillProfileHistory)) {
      state.skillProfileHistory = [];
    }
    state.skillProfileHistory.push(profile);
    this.saveState(state);
  }

  public static getLearnerLevel(): Cefr {
    return this.loadState().learnerLevel;
  }

  /** v1 users (no learnerLevel yet) never see the quiz; brand-new users do. */
  public static isPlacementDone(): boolean {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.placementDone === true) return true;
      }
    } catch (e) { }
    return this.loadState().placementDone;
  }

  public static setPlacementDone(): void {
    const state = this.loadState();
    state.placementDone = true;
    this.saveState(state);
  }

  public static setLearnerLevel(level: Cefr): void {
    const state = this.loadState();
    state.learnerLevel = level;
    state.skillLevels = this.followOverallLevel(state, level);
    this.saveState(state);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('eng:level-changed', { detail: { level } }));
    }
  }

  public static getOnboardingProfile(): OnboardingProfile | null {
    return this.loadState().onboardingProfile ?? null;
  }

  public static setOnboardingProfile(profile: OnboardingProfile): void {
    const state = this.loadState();
    state.onboardingProfile = {
      ...profile,
      goals: [...profile.goals],
    };
    state.placementDone = true;
    this.saveState(state);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('eng:onboarding-updated', { detail: state.onboardingProfile }));
    }
  }

  public static saveState(state: AppStorageState): void {
    this.cachedState = state;
    state.lastSyncTimestamp = Date.now();
    try {
      const json = JSON.stringify(state);
      try {
        localStorage.setItem(STORAGE_KEY, json);
      } catch {
        // Storage full: live progress matters more than the spare copies
        localStorage.removeItem(DAMAGED_KEY);
        localStorage.removeItem(LAST_GOOD_KEY);
        localStorage.removeItem(LAST_GOOD_DAY_KEY);
        localStorage.setItem(STORAGE_KEY, json);
      }
    } catch (err) {
      console.error('[STORAGE] Failed to persist state to localStorage:', err);
      if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('eng:save-failed'));
    }
  }

  public static getCardState(cardId: string): SRSCardState | undefined {
    const state = this.loadState();
    return state.cardStates[cardId];
  }

  public static setCardState(cardId: string, cardState: SRSCardState): void {
    const state = this.loadState();
    const before = countRemembered(state.cardStates);
    state.cardStates[cardId] = cardState;
    state.studyHistory = recordDay(state.studyHistory, before, countRemembered(state.cardStates));
    state.totalCardsReviewed += 1;
    this.touchStreak(state);
    this.saveState(state);
  }

  /** Puts a card in the review queue. Saving a word is not a review, so counts and streak stay as they are. */
  public static addCardState(cardId: string, cardState: SRSCardState): void {
    const state = this.loadState();
    state.cardStates[cardId] = cardState;
    this.saveState(state);
  }

  /** Takes back one rating: the card returns to `previous` (or leaves the queue) and the review is not counted. */
  public static undoReview(cardId: string, previous: SRSCardState | undefined): void {
    const state = this.loadState();
    if (previous) state.cardStates[cardId] = previous;
    else delete state.cardStates[cardId];
    if (state.studyHistory) state.studyHistory = recordDay(state.studyHistory, 0, countRemembered(state.cardStates));
    state.totalCardsReviewed = Math.max(0, state.totalCardsReviewed - 1);
    this.saveState(state);
  }

  public static deleteCardState(cardId: string): void {
    const state = this.loadState();
    if (state.cardStates && state.cardStates[cardId]) {
      delete state.cardStates[cardId];
      this.saveState(state);
    }
  }

  public static toggleSoundMute(): boolean {
    const state = this.loadState();
    state.soundMuted = !state.soundMuted;
    this.saveState(state);
    return state.soundMuted;
  }

  public static isSoundMuted(): boolean {
    return this.loadState().soundMuted;
  }

  public static isNotificationsEnabled(): boolean {
    // One switch for the whole app: the same key the notification engine obeys. On unless turned off.
    try {
      return localStorage.getItem('eng_notifications_enabled') !== 'false';
    } catch {
      return true;
    }
  }

  public static setNotificationsEnabled(enabled: boolean): void {
    setPref('eng_notifications_enabled', enabled ? 'true' : 'false');
    const state = this.loadState();
    state.notificationsEnabled = enabled;
    this.saveState(state);
  }

  public static isFloatingNoteEnabled(): boolean {
    try {
      const val = localStorage.getItem('eng_floating_note_enabled');
      if (val !== null) return val !== 'false';
    } catch { }
    return true;
  }

  public static setFloatingNoteEnabled(enabled: boolean): void {
    try {
      localStorage.setItem('eng_floating_note_enabled', enabled ? 'true' : 'false');
    } catch { }
  }

  public static getMusicVolume(): number {
    try {
      const v = localStorage.getItem('eng_music_volume');
      if (v !== null) {
        const parsed = parseFloat(v);
        if (!isNaN(parsed)) return Math.max(0, Math.min(1, parsed));
      }
    } catch { }
    return this.loadState().musicVolume ?? 0.35;
  }

  public static setMusicVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, vol));
    const state = this.loadState();
    state.musicVolume = clamped;
    this.saveState(state);
    try {
      localStorage.setItem('eng_music_volume', String(clamped));
    } catch { }
  }

  public static getMusicMode(): string {
    try {
      const mode = localStorage.getItem('eng_music_mode');
      if (mode) return mode;
    } catch { }
    return this.loadState().musicMode || 'off';
  }

  public static setMusicMode(mode: string): void {
    const state = this.loadState();
    state.musicMode = mode;
    this.saveState(state);
    try {
      localStorage.setItem('eng_music_mode', mode);
    } catch { }
  }

  public static setHabitTask(dayNum: number, taskIndex: number, checked: boolean, totalTasksForDay: number): void {
    const state = this.loadState();
    if (!state.habitProgress[dayNum]) {
      state.habitProgress[dayNum] = {
        completed: false,
        completedTasks: []
      };
    }

    const dayEntry = state.habitProgress[dayNum];
    const taskSet = new Set(dayEntry.completedTasks);

    if (checked) {
      taskSet.add(taskIndex);
    } else {
      taskSet.delete(taskIndex);
    }

    dayEntry.completedTasks = Array.from(taskSet).sort((a, b) => a - b);
    dayEntry.completed = dayEntry.completedTasks.length >= totalTasksForDay && totalTasksForDay > 0;
    if (dayEntry.completed) {
      dayEntry.completedAt = Date.now();
      this.touchStreak(state);
    }

    this.saveState(state);
  }

  private static touchStreak(state: AppStorageState): void {
    const today = getTodayString();
    const next = advanceStreak(state.streak.currentStreak, state.streak.lastActiveDate, today);
    state.streak.currentStreak = next.streak;
    state.streak.lastActiveDate = next.last;
    if (state.streak.currentStreak > state.streak.longestStreak) {
      state.streak.longestStreak = state.streak.currentStreak;
    }
  }

  /** Counts today as studied. `atLeast` lifts the streak to the one the XP engine holds. */
  public static touchDailyStreak(atLeast = 0): void {
    const state = this.loadState();
    this.touchStreak(state);
    state.streak.currentStreak = Math.max(state.streak.currentStreak, atLeast);
    state.streak.longestStreak = Math.max(state.streak.longestStreak, state.streak.currentStreak);
    this.saveState(state);
  }

  public static getStreak(): number {
    const { currentStreak, lastActiveDate } = this.loadState().streak;
    return liveStreak(currentStreak, lastActiveDate, getTodayString());
  }

  public static isNotificationEnabled(): boolean {
    return this.isNotificationsEnabled();
  }

  public static setNotificationEnabled(enabled: boolean): void {
    this.setNotificationsEnabled(enabled);
  }

  // =========================================================================
  // FORMATIVE ERROR TAXONOMY & SPACED ERROR RECYCLING (SERL)
  // =========================================================================

  /**
   * Records a learner error according to the 10-code CEFR error taxonomy.
   * - Automatically updates recurrence counters.
   * - Bridges into the SM-2 Spaced Repetition queue as a high-priority remediation card.
   * - Synthesizes a Pre-Flight Checklist rule when an error pattern recurs >= 3 times.
   */
  public static recordError(input: {
    id?: string;
    code: ErrorCode;
    subcategory?: string;
    contextPhrase: string;
    userFault: string;
    correction: string;
    isL1Transfer?: boolean;
    l1Pattern?: string;
    skill?: SkillId;
  }): ErrorTaxonomyRecord {
    const state = this.loadState();
    if (!state.errorLedger) {
      state.errorLedger = { records: {}, checklist: [], totalLogged: 0, totalResolved: 0 };
    }

    const ledger = state.errorLedger;
    // Look for matching existing pattern by code + normalized fault
    const normFault = input.userFault.trim().toLowerCase();
    let existingId: string | undefined;

    for (const [id, rec] of Object.entries(ledger.records)) {
      if (rec.code === input.code && rec.userFault.trim().toLowerCase() === normFault) {
        existingId = id;
        break;
      }
    }

    const errorId = input.id || existingId || `err_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const now = Date.now();
    let record: ErrorTaxonomyRecord;

    if (existingId && ledger.records[existingId]) {
      record = ledger.records[existingId];
      record.recurrenceCount += 1;
      record.timestamp = now;
      record.contextPhrase = input.contextPhrase;
      record.correction = input.correction;
      record.status = 'active';
      if (input.isL1Transfer !== undefined) record.isL1Transfer = input.isL1Transfer;
      if (input.l1Pattern) record.l1Pattern = input.l1Pattern;
    } else {
      record = {
        id: errorId,
        code: input.code,
        subcategory: input.subcategory,
        contextPhrase: input.contextPhrase,
        userFault: input.userFault,
        correction: input.correction,
        isL1Transfer: Boolean(input.isL1Transfer),
        l1Pattern: input.l1Pattern,
        skill: input.skill,
        timestamp: now,
        recurrenceCount: 1,
        status: 'active'
      };
      ledger.records[errorId] = record;
      ledger.totalLogged += 1;
    }

    // Spaced Error Recycling (SERL) bridge:
    // Create or re-queue remediation flashcard in SM-2 cardStates
    const remediationCardId = `remed_${record.code.toLowerCase()}_${record.id}`;
    record.remediationCardId = remediationCardId;

    if (!state.cardStates[remediationCardId]) {
      state.cardStates[remediationCardId] = {
        cardId: remediationCardId,
        repetitions: 0,
        interval: 1, // High frequency 1-day initial review
        easeFactor: record.isL1Transfer ? 2.30 : 2.40, // Increased cognitive load for L1 transfer traps
        dueDate: now, // Due immediately
        lastReviewed: 0,
        totalReviews: 0,
        totalLapses: 0,
        lapses: 0,
        history: []
      };
    } else {
      // Re-trigger due state for recurring lapse
      const card = state.cardStates[remediationCardId];
      card.dueDate = now;
      card.lapses = (card.lapses ?? 0) + 1;
      card.interval = 1;
    }

    // Pre-Flight Checklist Synthesis:
    // If error pattern recurs >= 3 times, mount/update a rule on the Personal Editing Checklist
    if (record.recurrenceCount >= 3) {
      this.ensureChecklistRule(state, record);
    }

    this.saveState(state);
    return record;
  }

  private static ensureChecklistRule(state: AppStorageState, record: ErrorTaxonomyRecord): void {
    if (!state.errorLedger) return;
    const checklist = state.errorLedger.checklist;
    const ruleId = `rule_${record.code}_${record.l1Pattern || record.subcategory || 'general'}`;

    const existing = checklist.find(r => r.id === ruleId);
    if (existing) {
      existing.cleanStreak = 0; // Reset clean streak when error recurs
      return;
    }

    // Generate tailored pedagogical title and guidance from error taxonomy
    let ruleTitle = `Check ${record.code} Pattern`;
    let description = `Review for recurring ${record.code} errors before submitting.`;
    if (record.code === 'G') {
      ruleTitle = record.isL1Transfer ? 'Verify Copula & Tense Inflection' : 'Check Verb Agreement & Tenses';
      description = 'Ensure every past event uses past simple and adjectives have a form of "be".';
    } else if (record.code === 'Coh') {
      ruleTitle = 'Avoid Dual Conjunction Collisions';
      description = 'Do not combine Although/Even though with But in the same sentence.';
    } else if (record.code === 'C') {
      ruleTitle = 'Verify Collocational Prepositions';
      description = 'Check fixed prepositions and verbs: e.g., depend on, spend on, increase by.';
    } else if (record.code === 'WF') {
      ruleTitle = 'Check Word Class & Derivation';
      description = 'Verify part of speech (e.g. feel lonely [adj], not feel loneliness [noun]).';
    } else if (record.code === 'WO') {
      ruleTitle = 'Check Adverbial Word Order';
      description = 'Keep Verb and Object adjacent (e.g. like English very much, not like very much English).';
    }

    const newRule: PreFlightChecklistRule = {
      id: ruleId,
      code: record.code,
      ruleTitle,
      description,
      goodExample: record.correction,
      badExample: record.userFault,
      cleanStreak: 0,
      createdAt: Date.now()
    };

    checklist.push(newRule);
    // Limit active checklist to top 5 most relevant items
    if (checklist.length > 5) {
      // Keep rules with lowest cleanStreak
      checklist.sort((a, b) => a.cleanStreak - b.cleanStreak);
      state.errorLedger.checklist = checklist.slice(0, 5);
    }
  }

  /**
   * Retrieves the current active Pre-Flight Checklist rules.
   * Rules are retired once cleanStreak >= 3.
   */
  public static getPreFlightChecklist(): PreFlightChecklistRule[] {
    const state = this.loadState();
    if (!state.errorLedger || !Array.isArray(state.errorLedger.checklist)) {
      return [];
    }
    return state.errorLedger.checklist.filter(r => r.cleanStreak < 3);
  }

  /**
   * Marks a pre-flight checklist rule as clean in a submission.
   * When cleanStreak reaches >= 3, the rule is retired.
   */
  public static markChecklistRuleClean(ruleId: string): boolean {
    const state = this.loadState();
    if (!state.errorLedger) return false;
    const rule = state.errorLedger.checklist.find(r => r.id === ruleId);
    if (!rule) return false;

    rule.cleanStreak += 1;
    this.saveState(state);
    return rule.cleanStreak >= 3;
  }

  public static getErrorRecords(): ErrorTaxonomyRecord[] {
    const state = this.loadState();
    return Object.values(state.errorLedger?.records || {});
  }

  public static getErrorRemediationQueue(): ErrorTaxonomyRecord[] {
    const state = this.loadState();
    const records = Object.values(state.errorLedger?.records || {});
    return records.filter(r => r.status === 'active' || r.status === 'in_remediation');
  }

  /** Marks a mistake as fixed once the learner has cleared it in the Mistake Vault. */
  public static resolveErrorsFor(userFault: string, correction: string): void {
    const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
    for (const rec of Object.values(this.loadState().errorLedger?.records ?? {})) {
      if (same(rec.userFault, userFault) && same(rec.correction, correction)) this.resolveErrorRecord(rec.id);
    }
  }

  public static resolveErrorRecord(errorId: string): void {
    const state = this.loadState();
    if (!state.errorLedger || !state.errorLedger.records[errorId]) return;
    const rec = state.errorLedger.records[errorId];
    if (rec.status !== 'resolved') {
      rec.status = 'resolved';
      state.errorLedger.totalResolved += 1;
      this.saveState(state);
    }
  }

  // =========================================================================
  // COMPUTERIZED ADAPTIVE TESTING (CAT) STATE PERSISTENCE
  // =========================================================================

  public static getCatProfile(skill?: SkillId): CatAssessmentRecord | Record<SkillId, CatAssessmentRecord> | null {
    const state = this.loadState();
    const profiles = state.catProfiles || {};
    if (skill) {
      return profiles[skill] || null;
    }
    return profiles as Record<SkillId, CatAssessmentRecord>;
  }

  public static saveCatProfile(skill: SkillId, record: CatAssessmentRecord): void {
    const state = this.loadState();
    if (!state.catProfiles) {
      state.catProfiles = {};
    }
    state.catProfiles[skill] = record;
    // Align skillLevels with CAT calibrated level
    if (!state.skillLevels) {
      state.skillLevels = this.migratedSkillLevels(state, state.learnerLevel);
    }
    state.skillLevels[skill] = record.calibratedLevel;
    this.saveState(state);
  }

  private static syncEngine: ProfileSyncEngineAdapter | null = null;

  public static registerSyncEngine(engine: ProfileSyncEngineAdapter): void {
    this.syncEngine = engine;
  }

  public static exportBackup(): string {
    const state = this.loadState();
    return JSON.stringify(state, null, 2);
  }

  public static exportUnifiedProfile(triggerDownload: boolean = true): string {
    if (this.syncEngine) {
      return this.syncEngine.exportProfile(triggerDownload);
    }
    if (typeof (globalThis as any).ProfileSyncEngine !== 'undefined') {
      return (globalThis as any).ProfileSyncEngine.exportProfile(triggerDownload);
    }
    return this.exportBackup();
  }

  public static importUnifiedProfile(jsonStr: string, mode: ImportMode = 'overwrite'): ImportResult {
    if (this.syncEngine) {
      return this.syncEngine.importProfile(jsonStr, mode);
    }
    if (typeof (globalThis as any).ProfileSyncEngine !== 'undefined') {
      return (globalThis as any).ProfileSyncEngine.importProfile(jsonStr, mode);
    }
    const success = this.importBackup(jsonStr);
    return {
      success,
      mode,
      detectedVersion: 4,
      migratedFromLegacy: true,
      itemsRestored: { singularityCards: 0, errorRecords: 0 }
    };
  }

  public static importBackup(jsonString: string): boolean {
    try {
      const parsed = JSON.parse(jsonString) as any;
      if (parsed && typeof parsed === 'object') {
        // Transparently handle v5 UnifiedProfile envelope
        if (parsed.version === 5 || parsed.singularity) {
          const res = this.importUnifiedProfile(jsonString, 'overwrite');
          return res.success;
        }

        // Handle v1-v4 backup formats
        if (parsed.cardStates || parsed.learnerLevel) {
          if (!isCefr(parsed.learnerLevel)) this.seedLegacyTreeProgress(parsed);
          const migratedLevel = this.migratedLevel(parsed);
          this.saveState(this.sanitizeState(parsed, migratedLevel));
          return true;
        }
      }
      return false;
    } catch (err) {
      console.error('[STORAGE] Import backup failed:', err);
      return false;
    }
  }

  public static resetAll(): void {
    this.cachedState = this.freshState();
    this.saveState(this.cachedState);
  }

  // =========================================================================
  // PERSONALIZATION & STUDY PREFERENCES (GOAL, ACCENT, TIME BUDGET, WEAKNESS)
  // =========================================================================

  public static getDailyTimeBudget(): number {
    if (typeof localStorage === 'undefined') return 30;
    const chosen = parseInt(localStorage.getItem('eng_daily_time_budget') || '', 10);
    if (DAILY_MINUTES.includes(chosen)) return chosen;
    // Not chosen yet: follow the pace, so the two never disagree
    const pace = this.getOnboardingProfile()?.pace;
    return pace === 'light' ? 10 : pace === 'steady' ? 15 : 30;
  }

  public static setDailyTimeBudget(minutes: number): void {
    if (typeof localStorage !== 'undefined') {
      setPref('eng_daily_time_budget', String(minutes));
      window.dispatchEvent(new CustomEvent('time-budget-change', { detail: { minutes } }));
    }
  }

  public static cycleDailyTimeBudget(): number {
    const cur = this.getDailyTimeBudget();
    const next = DAILY_MINUTES[(DAILY_MINUTES.indexOf(cur) + 1) % DAILY_MINUTES.length];
    this.setDailyTimeBudget(next);
    return next;
  }

  public static isWeaknessFirstEnabled(): boolean {
    if (typeof localStorage === 'undefined') return true;
    return localStorage.getItem('eng_weakness_first') !== 'false';
  }

  public static setWeaknessFirstEnabled(enabled: boolean): void {
    if (typeof localStorage !== 'undefined') {
      setPref('eng_weakness_first', enabled ? 'true' : 'false');
      window.dispatchEvent(new CustomEvent('weakness-first-change', { detail: { enabled } }));
    }
  }

  public static getStudyMode(): 'deep-study' | 'exam-sprint' {
    if (typeof localStorage === 'undefined') return 'deep-study';
    const mode = localStorage.getItem('eng_study_mode');
    return mode === 'exam-sprint' ? 'exam-sprint' : 'deep-study';
  }

  public static setStudyMode(mode: 'deep-study' | 'exam-sprint'): void {
    if (typeof localStorage !== 'undefined') {
      setPref('eng_study_mode', mode);
      window.dispatchEvent(new CustomEvent('study-mode-change', { detail: { mode } }));
    }
  }

  public static getActiveGoldenRules(): PreFlightChecklistRule[] {
    if (typeof localStorage === 'undefined') return DEFAULT_PREFLIGHT_RULES.slice(0, 3);
    try {
      const raw = localStorage.getItem('eng_active_golden_rules');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch { }
    return DEFAULT_PREFLIGHT_RULES.slice(0, 3);
  }

  public static setActiveGoldenRules(rules: PreFlightChecklistRule[]): void {
    if (typeof localStorage !== 'undefined') {
      setPref('eng_active_golden_rules', JSON.stringify(rules.slice(0, 3)));
      window.dispatchEvent(new CustomEvent('golden-rules-change', { detail: { rules } }));
    }
  }

  public static getStarredVocabTopics(): string[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const raw = localStorage.getItem('eng_vocab_starred_topics');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch { }
    return [];
  }

  public static toggleStarredVocabTopic(topic: string): boolean {
    const current = this.getStarredVocabTopics();
    const isStarred = !current.includes(topic);
    const updated = isStarred ? [...current, topic] : current.filter(t => t !== topic);
    if (typeof localStorage !== 'undefined') {
      setPref('eng_vocab_starred_topics', JSON.stringify(updated));
      window.dispatchEvent(new CustomEvent('vocab-starred-topics-change', { detail: { topics: updated } }));
    }
    return isStarred;
  }

  public static isTopicStarred(topic: string): boolean {
    return this.getStarredVocabTopics().includes(topic);
  }

  public static getUserName(): string {
    if (typeof localStorage === 'undefined') return '';
    return (localStorage.getItem('eng_user_name') || '').trim();
  }

  public static setUserName(name: string): void {
    const clean = name.trim().slice(0, 30);
    if (typeof localStorage !== 'undefined') {
      if (clean) {
        setPref('eng_user_name', clean);
      } else {
        localStorage.removeItem('eng_user_name');
      }
      window.dispatchEvent(new CustomEvent('eng:user-name-changed', { detail: { name: clean } }));
    }
  }
}

export const DEFAULT_PREFLIGHT_RULES: PreFlightChecklistRule[] = [
  {
    id: 'rule_gra_tense',
    code: 'G',
    ruleTitle: 'Verify Subject-Verb & Tense Inflections',
    description: 'Ensure past historical events use simple past, singular third-person takes -s, and compound tenses have auxiliary be/have.',
    goodExample: 'The graph illustrates trends that occurred in 2020.',
    badExample: 'The graph illustrate trends that occur in 2020.',
    cleanStreak: 0,
    createdAt: 1700000000000
  },
  {
    id: 'rule_cc_conjunction',
    code: 'Coh',
    ruleTitle: 'Eliminate Dual Conjunction Collisions',
    description: 'Never pair "Although / Even though" with "But", or "Because" with "So" in the same clause hierarchy.',
    goodExample: 'Although solar costs declined, adoption remained sluggish.',
    badExample: 'Although solar costs declined, but adoption remained sluggish.',
    cleanStreak: 0,
    createdAt: 1700000000000
  },
  {
    id: 'rule_lr_collocation',
    code: 'C',
    ruleTitle: 'Verify Collocational Prepositions',
    description: 'Lock strict verb + preposition pairs: depend on, spend money on, invest in, an increase of 15% / rose by 15%.',
    goodExample: 'Government expenditures on healthcare climbed sharply.',
    badExample: 'Government expenditures for healthcare climbed sharply.',
    cleanStreak: 0,
    createdAt: 1700000000000
  },
  {
    id: 'rule_ta_overview',
    code: 'R',
    ruleTitle: 'Clear Overview with No Raw Data Figures',
    description: 'Task 1 overview must state overall key trends/differences without quoting specific numerical stats.',
    goodExample: 'Overall, renewable power expanded while fossil fuel consumption dwindled.',
    badExample: 'Overall, renewable rose to 45% while coal dropped to 12%.',
    cleanStreak: 0,
    createdAt: 1700000000000
  },
  {
    id: 'rule_cc_paragraph',
    code: 'Coh',
    ruleTitle: 'Four-Sentence Paragraph Development',
    description: 'Each body paragraph follows: Topic sentence -> In-depth explanation -> Empirical example -> Consequential result.',
    goodExample: 'One primary factor is X. Specifically, Y occurs. For example, in Japan Z. Thus, outcome W.',
    badExample: 'Factor X is important. Also factor Y. And another thing is Z.',
    cleanStreak: 0,
    createdAt: 1700000000000
  },
  {
    id: 'rule_wf_derivation',
    code: 'WF',
    ruleTitle: 'Check Word Class & Derivational Suffixes',
    description: 'Verify part of speech: ensure adverbs modify adjectives/verbs and nouns have correct nominal suffixes (-tion, -ment, -ance).',
    goodExample: 'Economically viable solutions promote environmental sustainability.',
    badExample: 'Economic viable solutions promote environmental sustainable.',
    cleanStreak: 0,
    createdAt: 1700000000000
  }
];
