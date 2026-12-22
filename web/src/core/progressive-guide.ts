import { StorageManager } from '../utils/storage';
import { Cefr, CEFR_ORDER } from './cefr';
import { CognitiveScaffoldingEngine } from './cognitive-scaffolding-mode';
import { AudioSynthesizer } from './audio-synthesizer';
import { icon } from '../utils/icons';
import { backStack } from './back-stack';
import { t } from './i18n';
import { openBottomSheet } from './mobile-ui-kit';
import { attachWheelScrub } from './gesture-kit';
import type { RouteId } from './router';

export type GuideFeatureId =
  | 'grammar'
  | 'tenses'
  | 'blitz'
  | 'mediate'
  | 'drills'
  | 'escape'
  | 'sounds'
  | 'email'
  | 'analytics'
  | 'habits'
  | 'cockpit'
  | 'read'
  | 'write'
  | 'listen'
  | 'speak'
  | 'vocab'
  | 'colloc'
  | 'srs-flip';

export type DiscoveryPackId = 'words' | 'skills' | 'labs';

export interface DiscoveryPackOption {
  id: DiscoveryPackId;
  iconName: 'layers' | 'book' | 'wrench';
  title: string;
  desc: string;
  route: RouteId;
}

export interface DiscoveryChoicePrompt {
  title: string;
  subtitle: string;
  options: DiscoveryPackOption[];
}

interface GuideState {
  unlockAll: boolean;
  seenTips: string[];
  celebratedTier: number;
  celebratedPacks: DiscoveryPackId[];
  acknowledgedUnlocks: string[];
  dismissedWelcome: boolean;
  unlockedPacks: DiscoveryPackId[];
  completedSessions: number;
}

const GUIDE_STORAGE_KEY = 'eng_guide_state_v1';
const VALID_PACKS: readonly DiscoveryPackId[] = ['words', 'skills', 'labs'];
const CORE_PACKS: readonly DiscoveryPackId[] = ['words', 'skills'];

const DEFAULT_STATE: GuideState = {
  unlockAll: false,
  seenTips: [],
  celebratedTier: 1,
  celebratedPacks: [],
  acknowledgedUnlocks: [],
  dismissedWelcome: false,
  unlockedPacks: [],
  completedSessions: 0,
};

const FEATURE_PACK: Record<GuideFeatureId, DiscoveryPackId | 'core'> = {
  'srs-flip': 'core',
  vocab: 'words',
  colloc: 'words',
  grammar: 'words',
  tenses: 'words',
  blitz: 'words',
  read: 'skills',
  write: 'skills',
  listen: 'skills',
  speak: 'skills',
  mediate: 'skills',
  drills: 'labs',
  escape: 'labs',
  sounds: 'labs',
  email: 'labs',
  analytics: 'labs',
  habits: 'labs',
  cockpit: 'labs',
};

function loadGuideState(): GuideState {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_STATE };
  try {
    const raw = localStorage.getItem(GUIDE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    const unlockedPacks = Array.isArray(parsed.unlockedPacks)
      ? parsed.unlockedPacks.filter((p: unknown): p is DiscoveryPackId => VALID_PACKS.includes(p as DiscoveryPackId))
      : [];
    const celebratedPacks = Array.isArray(parsed.celebratedPacks)
      ? parsed.celebratedPacks.filter((p: unknown): p is DiscoveryPackId => VALID_PACKS.includes(p as DiscoveryPackId))
      : [];
    return {
      unlockAll: Boolean(parsed.unlockAll),
      seenTips: Array.isArray(parsed.seenTips) ? parsed.seenTips : [],
      celebratedTier: typeof parsed.celebratedTier === 'number' ? parsed.celebratedTier : 1,
      celebratedPacks,
      acknowledgedUnlocks: Array.isArray(parsed.acknowledgedUnlocks) ? parsed.acknowledgedUnlocks : [],
      dismissedWelcome: Boolean(parsed.dismissedWelcome),
      unlockedPacks,
      completedSessions: typeof parsed.completedSessions === 'number' ? parsed.completedSessions : 0,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

function saveGuideState(state: GuideState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(GUIDE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function getUnlockedPacks(): DiscoveryPackId[] {
  const guide = loadGuideState();
  if (guide.unlockAll || CognitiveScaffoldingEngine.isCockpit()) {
    return [...VALID_PACKS];
  }

  const appState = StorageManager.loadState();
  const reviews = appState.totalCardsReviewed || 0;
  const streak = appState.streak?.currentStreak || 0;
  const sessions = guide.completedSessions || 0;

  // Beat 3 (Full Arsenal): auto-unlock Labs once habit is well established or for legacy Tier 3 users
  if (streak >= 4 || reviews >= 40 || sessions >= 6 || guide.celebratedTier >= 3) {
    return [...VALID_PACKS];
  }

  const packs = new Set<DiscoveryPackId>(guide.unlockedPacks);
  // Beat 2 (Core Tabs): auto-unlock both Words & Skills while keeping Labs hidden longer
  if (streak >= 2 || reviews >= 15 || sessions >= 3) {
    packs.add('words');
    packs.add('skills');
  }
  // Preserve legacy Tier 2 users who had already unlocked Words before Goal-Driven packs existed
  if (guide.unlockedPacks.length === 0 && (guide.celebratedTier === 2 || reviews >= 12)) {
    packs.add('words');
  }
  return Array.from(packs);
}

export function isPackUnlocked(pack: DiscoveryPackId): boolean {
  return getUnlockedPacks().includes(pack);
}

export function unlockPack(pack: DiscoveryPackId): void {
  const guide = loadGuideState();
  if (!guide.unlockedPacks.includes(pack)) {
    guide.unlockedPacks.push(pack);
  }
  if (!guide.celebratedPacks.includes(pack)) {
    guide.celebratedPacks.push(pack);
  }
  const nextCount = new Set<DiscoveryPackId>([...getUnlockedPacks(), ...guide.unlockedPacks]).size;
  guide.celebratedTier = Math.max(guide.celebratedTier, nextCount >= 3 ? 3 : 2);
  saveGuideState(guide);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('eng:guide-changed'));
  }
}

export function recordCompletedSession(): void {
  const guide = loadGuideState();
  guide.completedSessions = (guide.completedSessions || 0) + 1;
  saveGuideState(guide);
}

/**
 * Derive current discovery tier from unlocked Goal-Driven packs:
 * - Tier 1 (First Session): Today + Me
 * - Tier 2 (1-2 packs unlocked): Focused expansion
 * - Tier 3 (All 3 packs unlocked / Streak >= 2 / Full Mode): Full Arsenal
 */
export function getDiscoveryTier(): 1 | 2 | 3 {
  const count = getUnlockedPacks().length;
  if (count >= 3) return 3;
  if (count >= 1) return 2;
  return 1;
}

export function isUnlockAllToolsEnabled(): boolean {
  return loadGuideState().unlockAll;
}

export function isFeatureHighlighted(id: GuideFeatureId): boolean {
  const pack = FEATURE_PACK[id];
  return pack === 'core' ? true : isPackUnlocked(pack);
}

export function isNewlyUnlocked(id: GuideFeatureId): boolean {
  const pack = FEATURE_PACK[id];
  if (!pack || pack === 'core') return false;
  if (!isPackUnlocked(pack)) return false;
  const guide = loadGuideState();
  if (guide.unlockAll) return false;
  return !guide.acknowledgedUnlocks.includes(id);
}

export function acknowledgeFeature(id: GuideFeatureId): void {
  const guide = loadGuideState();
  if (!guide.acknowledgedUnlocks.includes(id)) {
    guide.acknowledgedUnlocks.push(id);
    saveGuideState(guide);
  }
}

export function hasSeenTip(id: GuideFeatureId): boolean {
  return loadGuideState().seenTips.includes(id);
}

export function markTipSeen(id: GuideFeatureId): void {
  const guide = loadGuideState();
  if (!guide.seenTips.includes(id)) {
    guide.seenTips.push(id);
    saveGuideState(guide);
  }
}

export function setUnlockAllTools(enabled: boolean): void {
  const guide = loadGuideState();
  guide.unlockAll = enabled;
  if (enabled) guide.dismissedWelcome = true;
  saveGuideState(guide);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('eng:guide-changed'));
  }
}

/** Test/dev-only helper to cycle Tier 1 -> 2 -> 3 -> 1 for QA. */
export function cycleDiscoveryTierForTest(): 1 | 2 | 3 {
  const current = getDiscoveryTier();
  const next: 1 | 2 | 3 = current === 1 ? 2 : current === 2 ? 3 : 1;
  const guide = loadGuideState();

  if (next === 1) {
    guide.unlockAll = false;
    guide.unlockedPacks = [];
    guide.celebratedPacks = [];
    guide.celebratedTier = 1;
    guide.completedSessions = 0;
    const appState = StorageManager.loadState();
    appState.totalCardsReviewed = 0;
    if (appState.streak) appState.streak.currentStreak = 0;
    StorageManager.saveState(appState);
  } else if (next === 2) {
    guide.unlockAll = false;
    guide.unlockedPacks = ['words'];
    guide.celebratedPacks = ['words'];
    guide.celebratedTier = 2;
    const appState = StorageManager.loadState();
    appState.totalCardsReviewed = Math.max(appState.totalCardsReviewed || 0, 3);
    if (appState.streak && appState.streak.currentStreak >= 2) {
      appState.streak.currentStreak = 0;
    }
    StorageManager.saveState(appState);
  } else {
    guide.unlockAll = true;
    guide.unlockedPacks = ['words', 'skills', 'labs'];
    guide.celebratedPacks = ['words', 'skills', 'labs'];
    guide.celebratedTier = 3;
  }

  saveGuideState(guide);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('eng:guide-changed'));
  }
  return next;
}

export function dismissWelcomeStarter(): void {
  const guide = loadGuideState();
  guide.dismissedWelcome = true;
  saveGuideState(guide);
}

export function getPendingDiscoveryChoice(meta?: { accuracyPct?: number }): DiscoveryChoicePrompt | null {
  const guide = loadGuideState();
  if (guide.unlockAll || CognitiveScaffoldingEngine.isCockpit()) return null;

  const unlocked = getUnlockedPacks();
  const hasAnyCore = CORE_PACKS.some(p => unlocked.includes(p));
  // Beat 1 only: let beginners pick their first core tab (Words or Skills).
  // Beat 2 (remaining core tab) and Beat 3 (Labs) unlock automatically via checkAndFormatTierUnlock().
  if (hasAnyCore) return null;

  const appState = StorageManager.loadState();
  const reviews = appState.totalCardsReviewed || 0;
  const sessions = guide.completedSessions || 0;

  if (reviews < 3 && sessions < 1) return null;

  const coreOptions: DiscoveryPackOption[] = [
    {
      id: 'words',
      iconName: 'layers',
      title: t('guide.pack_words_title', undefined, 'Vocabulary & Grammar'),
      desc: t('guide.pack_words_desc', undefined, 'Unlock Words tab: Flashcards, Collocations, 12 Tenses & Mistake Vault'),
      route: 'words',
    },
    {
      id: 'skills',
      iconName: 'book',
      title: t('guide.pack_skills_title', undefined, 'Real-World Skills'),
      desc: t('guide.pack_skills_desc', undefined, 'Unlock Skills tab: Reading, Listening, Writing, Speaking & Mediation'),
      route: 'skills',
    },
  ];

  const isStruggling = typeof meta?.accuracyPct === 'number' && meta.accuracyPct < 70;
  if (isStruggling) {
    // Prioritize foundational Vocabulary & Grammar first when accuracy was low
    coreOptions.sort((a, b) => (a.id === 'words' ? -1 : b.id === 'words' ? 1 : 0));
  }

  return {
    title: isStruggling
      ? t('guide.choice_title_support', undefined, 'Nice start! Pick a helper tool')
      : t('guide.choice_title_well', undefined, 'Great momentum! What would help you most next?'),
    subtitle: isStruggling
      ? t('guide.choice_desc_support', undefined, 'Unlock one area below to reinforce fundamentals at your own pace.')
      : t('guide.choice_desc_well', undefined, 'Choose what you want to unlock next — the rest opens as you keep practicing.'),
    options: coreOptions,
  };
}

export function checkAndFormatTierUnlock(): {
  newTier: 2 | 3;
  title: string;
  label: string;
  ctaLabel: string;
  route: RouteId;
} | null {
  const guide = loadGuideState();
  if (guide.unlockAll) return null;

  const unlocked = getUnlockedPacks();
  const uncelebrated = unlocked.filter(p => !guide.celebratedPacks.includes(p));
  if (uncelebrated.length === 0) return null;

  const tier = getDiscoveryTier();
  // Celebrate one newly unlocked pack at a time, preferring core packs before Labs.
  const ordered: DiscoveryPackId[] = ['words', 'skills', 'labs'];
  const nextPack = ordered.find(p => uncelebrated.includes(p));
  if (!nextPack) return null;

  guide.celebratedPacks.push(nextPack);
  guide.celebratedTier = Math.max(guide.celebratedTier, tier);
  saveGuideState(guide);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('eng:guide-changed'));
  }

  if (nextPack === 'words') {
    return {
      newTier: 2,
      title: t('guide.unlock_tier2_title', undefined, 'Words Tab Unlocked'),
      label: t(
        'guide.unlock_tier2',
        undefined,
        'Words you practice are saved in the new Words tab for quick review & collocations.'
      ),
      ctaLabel: t('guide.explore_now', undefined, 'Explore now'),
      route: 'words',
    };
  }
  if (nextPack === 'skills') {
    return {
      newTier: 2,
      title: t('guide.unlock_tier3_title', undefined, 'Skills Tab Unlocked'),
      label: t(
        'guide.unlock_tier3',
        undefined,
        'You are in the rhythm! The Skills tab is now open for Reading, Writing, Listening & Speaking.'
      ),
      ctaLabel: t('guide.explore_now', undefined, 'Explore now'),
      route: 'skills',
    };
  }
  return {
    newTier: 3,
    title: t('guide.unlock_labs_title', undefined, 'Labs & Smart Insights Unlocked'),
    label: t(
      'guide.unlock_labs',
      undefined,
      'You built a real habit! VN-EN Escape Path, IPA Sounds, Drills, Analytics & Quick Notes are now open.'
    ),
    ctaLabel: t('guide.explore_now', undefined, 'Explore now'),
    route: 'escape',
  };
}

interface TipCopySpec {
  titleKey: string;
  defaultTitle: string;
  bodyKey: string;
  defaultBody: string;
  beforeAfter?: { before: string; after: string };
}

const TIP_SPECS: Partial<Record<GuideFeatureId, TipCopySpec>> = {
  vocab: {
    titleKey: 'guide.tip_vocab_title',
    defaultTitle: 'How Smart Review works',
    bodyKey: 'guide.tip_vocab_body',
    defaultBody: 'Read the prompt, try recalling the word in 3 seconds, then tap Flip Reveal to check.',
  },
  colloc: {
    titleKey: 'guide.tip_colloc_title',
    defaultTitle: 'Natural word pairs',
    bodyKey: 'guide.tip_colloc_body',
    defaultBody: 'Notice which verb/preposition naturally pairs with the noun instead of translating word by word.',
  },
  read: {
    titleKey: 'guide.tip_read_title',
    defaultTitle: 'Quick 4-step reading',
    bodyKey: 'guide.tip_read_body',
    defaultBody: 'Skim the headings in 60 seconds first, then read carefully and collect key phrases.',
  },
  write: {
    titleKey: 'guide.tip_write_title',
    defaultTitle: 'Learn style by imitating',
    bodyKey: 'guide.tip_write_body',
    defaultBody: 'Study the sample structure, rewrite the idea in your own words, then check the word-by-word diff.',
    beforeAfter: {
      before: 'Many people think remote work is good.',
      after: 'Remote work boosts autonomy while cutting commute fatigue.',
    },
  },
  listen: {
    titleKey: 'guide.tip_listen_title',
    defaultTitle: 'Active dictation loop',
    bodyKey: 'guide.tip_listen_body',
    defaultBody: 'Listen once for gist, replay at slower speed if needed, and type the key missing words.',
  },
  speak: {
    titleKey: 'guide.tip_speak_title',
    defaultTitle: 'The 4-3-2 fluency drill',
    bodyKey: 'guide.tip_speak_body',
    defaultBody: 'Speak on the same prompt across shorter rounds so your phrasing gets smoother without pausing.',
  },
  mediate: {
    titleKey: 'guide.tip_mediate_title',
    defaultTitle: 'Summarize for a real reader',
    bodyKey: 'guide.tip_mediate_body',
    defaultBody: 'Keep the key facts from the left column, drop jargon, and write concisely in your own words.',
    beforeAfter: {
      before: 'Worker thread pool exhaustion caused HTTP 504 timeouts for 35m.',
      after: 'A database lock issue paused checkout for 35 minutes; no data was lost.',
    },
  },
  grammar: {
    titleKey: 'guide.tip_grammar_title',
    defaultTitle: 'Syntax & 12 Tenses',
    bodyKey: 'guide.tip_grammar_body',
    defaultBody: 'Switch cleanly between sentence structure drills and the 12 English Tenses handbook at the top.',
  },
  tenses: {
    titleKey: 'guide.tip_tenses_title',
    defaultTitle: 'Spot the time signal',
    bodyKey: 'guide.tip_tenses_body',
    defaultBody: 'Check time markers (since, by the time, ago) first, then pick the matching verb form.',
  },
  blitz: {
    titleKey: 'guide.tip_blitz_title',
    defaultTitle: '60-second recall sprint',
    bodyKey: 'guide.tip_blitz_body',
    defaultBody: 'Answer quickly from memory. Wrong items are saved automatically to your Mistake Vault.',
  },
  drills: {
    titleKey: 'guide.tip_drills_title',
    defaultTitle: 'Focused Cambridge sets',
    bodyKey: 'guide.tip_drills_body',
    defaultBody: 'Pick a short 5-minute set, check answers in place, and read why each option works.',
  },
  escape: {
    titleKey: 'guide.tip_escape_title',
    defaultTitle: 'Fix Vietnamese-to-English habits',
    bodyKey: 'guide.tip_escape_body',
    defaultBody: 'Spot literal translations and rebuild natural English phrasing chunk by chunk.',
    beforeAfter: {
      before: 'I very like learning English every day.',
      after: 'I really enjoy practicing English every day.',
    },
  },
  sounds: {
    titleKey: 'guide.tip_sounds_title',
    defaultTitle: 'Sounds & global accents',
    bodyKey: 'guide.tip_sounds_body',
    defaultBody: 'Tap any IPA symbol to hear it clearly, or switch to World Englishes to compare accents.',
  },
  email: {
    titleKey: 'guide.tip_email_title',
    defaultTitle: 'Clean workplace emails',
    bodyKey: 'guide.tip_email_body',
    defaultBody: 'Pick a goal (follow up, request, decline politely) and assemble clear sentence blocks.',
  },
  analytics: {
    titleKey: 'guide.tip_analytics_title',
    defaultTitle: 'Your skill balance at a glance',
    bodyKey: 'guide.tip_analytics_body',
    defaultBody: 'See which skill lags behind so your next short practice targets what raises your level fastest.',
  },
  habits: {
    titleKey: 'guide.tip_habits_title',
    defaultTitle: '30-day steady rhythm',
    bodyKey: 'guide.tip_habits_body',
    defaultBody: "Check off today's tiny habit to keep momentum without burning out.",
  },
  cockpit: {
    titleKey: 'guide.tip_cockpit_title',
    defaultTitle: 'Timed exam simulator',
    bodyKey: 'guide.tip_cockpit_body',
    defaultBody: 'Try a timed Computer-Delivered test when you want realistic pacing under exam conditions.',
  },
};

export function hasContextualTip(featureId: GuideFeatureId): boolean {
  return Boolean(TIP_SPECS[featureId]);
}

const sessionShownTips = new Set<GuideFeatureId>();

/**
 * Per-app-session popup guide shown once per view on first entry (or on demand via replay).
 */
export function renderContextualTip(featureId: GuideFeatureId, forceShow = false): HTMLElement | null {
  const spec = TIP_SPECS[featureId];
  if (!spec) return null;
  if (typeof document !== 'undefined' && document.querySelector('.ios-hub-help-overlay')) {
    return null;
  }
  if (!forceShow) {
    if (hasSeenTip(featureId) || sessionShownTips.has(featureId)) return null;
    sessionShownTips.add(featureId);
  }

  const title = t(spec.titleKey, undefined, spec.defaultTitle);
  const body = t(spec.bodyKey, undefined, spec.defaultBody);
  const gotItLabel = t('guide.got_it', undefined, 'Got it');

  const overlay = document.createElement('div');
  overlay.className = 'ios-hub-help-overlay ios-advisor-popup';
  overlay.setAttribute('role', 'dialog');
  // Non-blocking hint card: the screen behind stays usable (see .ios-advisor-popup CSS)
  overlay.setAttribute('aria-modal', 'false');
  overlay.setAttribute('aria-label', title);

  const baHtml = spec.beforeAfter
    ? `
      <div class="ios-before-after">
        <div class="ios-ba-row is-before"><span class="ios-ba-tag">${t('guide.before_label', undefined, 'Before')}</span> <span>${spec.beforeAfter.before}</span></div>
        <div class="ios-ba-row is-after"><span class="ios-ba-tag">${t('guide.after_label', undefined, 'After')}</span> <span>${spec.beforeAfter.after}</span></div>
      </div>
    `
    : '';

  overlay.innerHTML = `
    <div class="ios-hub-help-card">
      <div class="ios-hub-help-head">
        <div class="ios-advisor-title-wrap">
          <span class="ios-advisor-icon" aria-hidden="true">${icon('lightbulb', 16)}</span>
          <h2 class="ios-hub-help-title">${title}</h2>
        </div>
        <button type="button" class="ios-hub-help-close" aria-label="${gotItLabel}">${icon('x', 18)}</button>
      </div>
      <div class="modal-scroll-body">
        <p class="ios-hub-help-intro">${body}</p>
        ${baHtml}
      </div>
      <button type="button" class="ios-hub-help-ok">${gotItLabel}</button>
    </div>
  `;

  let scrollArmed = false;
  let armTimer: ReturnType<typeof setTimeout> | null = null;

  const detachAutoDismiss = () => {
    if (armTimer) {
      clearTimeout(armTimer);
      armTimer = null;
    }
    document.removeEventListener('scroll', onOutsideScroll, true);
    window.removeEventListener('hashchange', onRouteChange);
  };

  // Any dismissal counts as seen; otherwise the tip returns on every launch
  const close = () => {
    detachAutoDismiss();
    backStack.remove('contextual-tip-modal');
    markTipSeen(featureId);
    overlay.remove();
  };

  const onOutsideScroll = (e: Event) => {
    if (!scrollArmed) return;
    if (!overlay.isConnected) {
      detachAutoDismiss();
      return;
    }
    const target = e.target as Node | null;
    if (target && overlay.contains(target)) return;
    close();
  };

  const onRouteChange = () => {
    detachAutoDismiss();
    backStack.remove('contextual-tip-modal');
    overlay.remove();
  };

  armTimer = setTimeout(() => {
    scrollArmed = true;
    armTimer = null;
  }, 180);

  document.addEventListener('scroll', onOutsideScroll, true);
  window.addEventListener('hashchange', onRouteChange);

  backStack.push('contextual-tip-modal', () => {
    detachAutoDismiss();
    overlay.remove();
    return true;
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) {
      AudioSynthesizer.play('click');
      close();
    }
  });
  overlay.querySelector('.ios-hub-help-close')?.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    close();
  });
  overlay.querySelector('.ios-hub-help-ok')?.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    markTipSeen(featureId);
    close();
  });

  return overlay;
}

/**
 * Play-before-lecture starter card shown inline on Today for brand-new learners.
 */
export function renderWelcomeStarterBanner(
  onPickLevel: (lvl: Cefr) => void,
  onLaunchQuiz: () => void,
  onStartFirst: () => void
): HTMLElement | null {
  const guide = loadGuideState();
  const state = StorageManager.loadState();
  if (guide.dismissedWelcome || StorageManager.isPlacementDone() || (state.totalCardsReviewed || 0) > 0) {
    return null;
  }

  const currentLevel = StorageManager.getLearnerLevel() || 'B2';
  const el = document.createElement('section');
  el.className = 'ios-welcome-card';
  el.setAttribute('aria-label', t('guide.welcome_title', undefined, 'Quick Start'));

  el.innerHTML = `
    <div class="ios-welcome-top">
      <div>
        <div class="ios-welcome-kicker">${t('guide.welcome_kicker', undefined, 'START IN 60 SECONDS')}</div>
        <h3 class="ios-welcome-title">${t('guide.welcome_title', undefined, 'Learn by doing, with no long tutorial')}</h3>
      </div>
      <button type="button" class="ios-welcome-close" aria-label="${t('common.close', undefined, 'Close')}">✕</button>
    </div>
    <p class="ios-welcome-desc">${t('guide.welcome_desc', undefined, 'Pick your comfort level or jump straight into 3 quick flashcards. More tools unlock naturally as you practice.')}</p>
    <div class="ios-welcome-actions">
      <button type="button" class="ui-filter-pill ios-welcome-level-pill">${t('nav.change_level', undefined, 'Level')}: ${currentLevel} ▾</button>
      <button type="button" class="ios-welcome-primary">${icon('zap', 15)} <span>${t('guide.try_3_cards', undefined, 'Try 3 cards now (1 min)')}</span></button>
    </div>
  `;

  const lvlPill = el.querySelector('.ios-welcome-level-pill') as HTMLElement | null;
  if (lvlPill) {
    attachWheelScrub(lvlPill, {
      onStep: (delta) => {
        const cur = StorageManager.getLearnerLevel() || 'B2';
        const idx = Math.max(0, CEFR_ORDER.indexOf(cur));
        const next = CEFR_ORDER[(idx + delta + CEFR_ORDER.length) % CEFR_ORDER.length];
        StorageManager.setLearnerLevel(next);
        lvlPill.textContent = `${t('nav.change_level', undefined, 'Level')}: ${next} ▾`;
        onPickLevel(next);
      },
    });
  }
  lvlPill?.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    const cur = StorageManager.getLearnerLevel() || 'B2';
    openBottomSheet({
      title: t('nav.change_level', undefined, 'Your Level'),
      items: [
        ...CEFR_ORDER.map(lvl => ({
          id: lvl,
          label: lvl,
          active: lvl === cur,
          onSelect: () => {
            StorageManager.setLearnerLevel(lvl);
            if (lvlPill) lvlPill.textContent = `${t('nav.change_level', undefined, 'Level')}: ${lvl} ▾`;
            onPickLevel(lvl);
          },
        })),
        {
          id: 'placement-quiz',
          label: t('guide.optional_quiz', undefined, '2-min placement check'),
          onSelect: () => {
            dismissWelcomeStarter();
            onLaunchQuiz();
          },
        },
      ],
    });
  });

  el.querySelector('.ios-welcome-primary')?.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    dismissWelcomeStarter();
    onStartFirst();
  });

  el.querySelector('.ios-welcome-close')?.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    dismissWelcomeStarter();
    el.remove();
  });

  return el;
}

