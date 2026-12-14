import { StorageManager } from '../utils/storage';
import { Cefr, CEFR_ORDER } from './cefr';
import { CognitiveScaffoldingEngine } from './cognitive-scaffolding-mode';
import { AudioSynthesizer } from './audio-synthesizer';
import { icon } from '../utils/icons';
import { t } from './i18n';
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

interface GuideState {
  unlockAll: boolean;
  seenTips: string[];
  celebratedTier: number;
  acknowledgedUnlocks: string[];
  dismissedWelcome: boolean;
}

const GUIDE_STORAGE_KEY = 'eng_guide_state_v1';

const DEFAULT_STATE: GuideState = {
  unlockAll: false,
  seenTips: [],
  celebratedTier: 1,
  acknowledgedUnlocks: [],
  dismissedWelcome: false,
};

const FEATURE_MIN_TIER: Record<GuideFeatureId, 1 | 2 | 3> = {
  read: 1,
  listen: 1,
  vocab: 1,
  'srs-flip': 1,
  write: 2,
  speak: 2,
  colloc: 2,
  grammar: 2,
  tenses: 3,
  blitz: 3,
  mediate: 3,
  drills: 3,
  escape: 3,
  sounds: 3,
  email: 3,
  analytics: 3,
  habits: 3,
  cockpit: 3,
};

function loadGuideState(): GuideState {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_STATE };
  try {
    const raw = localStorage.getItem(GUIDE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw);
    return {
      unlockAll: Boolean(parsed.unlockAll),
      seenTips: Array.isArray(parsed.seenTips) ? parsed.seenTips : [],
      celebratedTier: typeof parsed.celebratedTier === 'number' ? parsed.celebratedTier : 1,
      acknowledgedUnlocks: Array.isArray(parsed.acknowledgedUnlocks) ? parsed.acknowledgedUnlocks : [],
      dismissedWelcome: Boolean(parsed.dismissedWelcome),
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

/**
 * Derive current discovery tier:
 * - Tier 1 (First Session, <12 reviews): 2 tabs (Today, Me)
 * - Tier 2 (Building Habit, >=12 reviews): 3 tabs (+ Words)
 * - Tier 3 (Full Arsenal, >=30 reviews or >=2-day streak): 4 tabs (+ Skills & Labs)
 */
export function getDiscoveryTier(): 1 | 2 | 3 {
  const guide = loadGuideState();
  if (guide.unlockAll) return 3;
  if (CognitiveScaffoldingEngine.isCockpit()) return 3;

  const appState = StorageManager.loadState();
  const reviews = appState.totalCardsReviewed || 0;
  const streak = appState.streak?.currentStreak || 0;
  if (reviews >= 30 || streak >= 2) return 3;
  if (reviews >= 12) return 2;
  return 1;
}

export function isUnlockAllToolsEnabled(): boolean {
  return loadGuideState().unlockAll;
}

export function isFeatureHighlighted(id: GuideFeatureId): boolean {
  const minTier = FEATURE_MIN_TIER[id] ?? 1;
  return getDiscoveryTier() >= minTier;
}

export function isNewlyUnlocked(id: GuideFeatureId): boolean {
  const minTier = FEATURE_MIN_TIER[id] ?? 1;
  if (minTier === 1) return false;
  const tier = getDiscoveryTier();
  if (tier < minTier) return false;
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

export function dismissWelcomeStarter(): void {
  const guide = loadGuideState();
  guide.dismissedWelcome = true;
  saveGuideState(guide);
}

export function checkAndFormatTierUnlock(): {
  newTier: 2 | 3;
  title: string;
  label: string;
  ctaLabel: string;
  route: RouteId;
} | null {
  const tier = getDiscoveryTier();
  const guide = loadGuideState();
  if (tier <= guide.celebratedTier || guide.unlockAll) return null;

  guide.celebratedTier = tier;
  saveGuideState(guide);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('eng:guide-changed'));
  }

  if (tier === 2) {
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
  if (tier === 3) {
    return {
      newTier: 3,
      title: t('guide.unlock_tier3_title', undefined, 'Skills Tab Unlocked'),
      label: t(
        'guide.unlock_tier3',
        undefined,
        'You are in the rhythm! The Skills tab is now open for Reading, Writing, Listening, Speaking & Labs.'
      ),
      ctaLabel: t('guide.explore_now', undefined, 'Explore now'),
      route: 'skills',
    };
  }
  return null;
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

/**
 * Inline learning-by-doing micro-coach rendered at top of a view (never blocks screen with modal).
 */
export function renderContextualTip(featureId: GuideFeatureId, forceShow = false): HTMLElement | null {
  const spec = TIP_SPECS[featureId];
  if (!spec) return null;
  if (!forceShow) {
    try {
      if (typeof localStorage !== 'undefined' && localStorage.getItem('eng_onboarding_completed') === 'true') {
        return null;
      }
    } catch {
      // Ignore
    }
    if (hasSeenTip(featureId)) return null;
  }

  const card = document.createElement('aside');
  card.className = 'ios-advisor-tip';
  card.setAttribute('role', 'note');
  card.setAttribute('aria-label', t(spec.titleKey, undefined, spec.defaultTitle));

  const baHtml = spec.beforeAfter
    ? `
      <div class="ios-before-after">
        <div class="ios-ba-row is-before"><span class="ios-ba-tag">${t('guide.before_label', undefined, 'Before')}</span> <span>${spec.beforeAfter.before}</span></div>
        <div class="ios-ba-row is-after"><span class="ios-ba-tag">${t('guide.after_label', undefined, 'After')}</span> <span>${spec.beforeAfter.after}</span></div>
      </div>
    `
    : '';

  card.innerHTML = `
    <div class="ios-advisor-head">
      <div class="ios-advisor-title-wrap">
        <span class="ios-advisor-icon" aria-hidden="true">${icon('lightbulb', 15)}</span>
        <strong class="ios-advisor-title">${t(spec.titleKey, undefined, spec.defaultTitle)}</strong>
      </div>
      <button type="button" class="ios-advisor-dismiss" aria-label="${t('guide.got_it', undefined, 'Got it')}">
        ${t('guide.got_it', undefined, 'Got it')}
      </button>
    </div>
    <p class="ios-advisor-body">${t(spec.bodyKey, undefined, spec.defaultBody)}</p>
    ${baHtml}
  `;

  card.querySelector('.ios-advisor-dismiss')?.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    markTipSeen(featureId);
    card.remove();
  });

  return card;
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
    <div class="ios-welcome-levels" role="group" aria-label="${t('nav.change_level', undefined, 'Your Level')}">
      ${CEFR_ORDER.map(lvl => `
        <button type="button" class="ios-welcome-lvl ${lvl === currentLevel ? 'is-active' : ''}" data-level="${lvl}">${lvl}</button>
      `).join('')}
    </div>
    <div class="ios-welcome-actions">
      <button type="button" class="ios-welcome-primary">${icon('zap', 15)} <span>${t('guide.try_3_cards', undefined, 'Try 3 cards now (1 min)')}</span></button>
      <button type="button" class="ios-welcome-secondary">${t('guide.optional_quiz', undefined, '2-min placement check')}</button>
    </div>
  `;

  el.querySelectorAll('.ios-welcome-lvl').forEach(btn => {
    btn.addEventListener('click', () => {
      const lvl = (btn as HTMLElement).dataset.level as Cefr;
      if (!lvl) return;
      AudioSynthesizer.play('click');
      StorageManager.setLearnerLevel(lvl);
      el.querySelectorAll('.ios-welcome-lvl').forEach(b => b.classList.toggle('is-active', b === btn));
      onPickLevel(lvl);
    });
  });

  el.querySelector('.ios-welcome-primary')?.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    dismissWelcomeStarter();
    onStartFirst();
  });

  el.querySelector('.ios-welcome-secondary')?.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    dismissWelcomeStarter();
    onLaunchQuiz();
  });

  el.querySelector('.ios-welcome-close')?.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    dismissWelcomeStarter();
    el.remove();
  });

  return el;
}

