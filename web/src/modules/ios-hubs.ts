import { AudioSynthesizer } from '../core/audio-synthesizer';
import { backStack } from '../core/back-stack';
import { I18n, t } from '../core/i18n';
import { ProgressionEngine } from '../core/progression-engine';
import {
  GuideFeatureId,
  acknowledgeFeature,
  getDiscoveryTier,
  isFeatureHighlighted,
  isNewlyUnlocked,
  isUnlockAllToolsEnabled,
  setUnlockAllTools,
} from '../core/progressive-guide';
import { ParentHubId, RouteId } from '../core/router';
export type { ParentHubId };
import { ZenMode } from '../core/zen-mode';
import { icon, IconName } from '../utils/icons';
import { StorageManager } from '../utils/storage';
import { CommuteAudioPlayer } from '../core/commute-audio-player';
import { MistakeVault } from '../core/mistake-vault';
import { SRSEngine } from '../core/srs-engine';
import { FloatingNote } from './floating-note';
import { MultiSkillQuizModal } from './multi-skill-quiz-modal';
import { ProgressionModal } from './progression-modal';

type HubIconTone = 'indigo' | 'sky' | 'emerald' | 'amber' | 'rose' | 'neutral';

interface HubRowSpec {
  id: string;
  title: string;
  subtitle?: string;
  iconName: IconName;
  tone?: HubIconTone;
  featureId?: GuideFeatureId;
  valueText?: string;
  route?: RouteId;
  action?: () => void;
  rowClass?: string;
}

const PARENT_LABELS: Record<ParentHubId, { key: string; fallback: string }> = {
  skills: { key: 'nav.skills', fallback: 'Skills' },
  words: { key: 'nav.words', fallback: 'Words' },
  me: { key: 'nav.me', fallback: 'Me' },
};

/**
 * Shared iOS navigation back bar placed above pushed detail workspaces.
 */
export function renderIosBackBar(
  parentHub: ParentHubId,
  currentTitle: string,
  onBack: () => void,
  onReplayTip?: () => void
): HTMLElement {
  const bar = document.createElement('div');
  bar.className = 'ios-back-bar';
  const parentSpec = PARENT_LABELS[parentHub];
  const parentLabel = t(parentSpec.key, undefined, parentSpec.fallback);

  bar.innerHTML = `
    <button type="button" class="ios-back-btn" aria-label="${t('hub.back_to', { name: parentLabel }, `Back to ${parentLabel}`)}">
      ${icon('chevronLeft', 18)}
      <span>${parentLabel}</span>
    </button>
    <span class="ios-back-title">${currentTitle}</span>
    <div class="ios-back-trailing">
      ${onReplayTip ? `
        <button type="button" class="ios-help-replay-btn" title="${t('guide.replay_tip', undefined, 'Quick guide & example')}" aria-label="${t('guide.replay_tip', undefined, 'Quick guide & example')}">
          ${icon('lightbulb', 18)}
        </button>
      ` : '<span class="ios-back-spacer" aria-hidden="true"></span>'}
    </div>
  `;

  bar.querySelector('.ios-back-btn')?.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    onBack();
  });

  if (onReplayTip) {
    bar.querySelector('.ios-help-replay-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      onReplayTip();
    });
  }

  return bar;
}

function buildRowsHtml(rows: HubRowSpec[]): string {
  return rows.map((row) => {
    const badgeHtml = row.featureId && isNewlyUnlocked(row.featureId)
      ? `<span class="ios-new-pill">${t('common.new', undefined, 'NEW')}</span>`
      : '';
    const valueHtml = row.valueText
      ? `<span class="ios-row-value">${row.valueText}</span>`
      : '';
    return `
      <button type="button" class="ios-grouped-row ${row.rowClass || ''}" data-row-id="${row.id}">
        <span class="ios-row-icon is-tone-${row.tone || 'indigo'}" aria-hidden="true">${icon(row.iconName, 17, { variant: 'duotone', strokeWidth: 1.85 })}</span>
        <span class="ios-row-main">
          <span class="ios-row-title-line">
            <span class="ios-row-title">${row.title}</span>
            ${badgeHtml}
          </span>
          ${row.subtitle ? `<span class="ios-row-subtitle">${row.subtitle}</span>` : ''}
        </span>
        ${valueHtml}
        <span class="ios-row-chev" aria-hidden="true">${icon('chevronRight', 15)}</span>
      </button>
    `;
  }).join('');
}

function renderGroupedSection(
  kickerText: string,
  rows: HubRowSpec[],
  onSelect: (row: HubRowSpec) => void
): HTMLElement {
  const section = document.createElement('section');
  section.className = 'ios-grouped-section';
  section.innerHTML = `
    <div class="ios-section-kicker">${kickerText}</div>
    <div class="ios-grouped-list" role="group" aria-label="${kickerText}">
      ${buildRowsHtml(rows)}
    </div>
  `;

  const rowMap = new Map(rows.map((r) => [r.id, r]));
  section.querySelectorAll<HTMLButtonElement>('.ios-grouped-row').forEach((btn) => {
    btn.addEventListener('click', () => {
      const spec = rowMap.get(btn.dataset.rowId || '');
      if (spec) onSelect(spec);
    });
  });

  return section;
}

abstract class BaseHubView {
  protected container: HTMLElement;
  public onNavigate?: (route: RouteId) => void;

  constructor(ariaLabel: string) {
    this.container = document.createElement('div');
    this.container.className = 'dossier-workspace ios-hub-shell interactive';
    this.container.setAttribute('role', 'region');
    this.container.setAttribute('aria-label', ariaLabel);

    window.addEventListener('eng:guide-changed', () => {
      if (this.container.isConnected) this.render();
    });
    window.addEventListener('eng:locale-changed', () => {
      if (this.container.isConnected) this.render();
    });
  }

  protected handleRowActivate = (row: HubRowSpec): void => {
    AudioSynthesizer.play('click');
    if (row.featureId) acknowledgeFeature(row.featureId);
    if (row.action) {
      row.action();
    } else if (row.route && this.onNavigate) {
      this.onNavigate(row.route);
    } else if (row.route) {
      window.location.hash = `#${row.route}`;
    }
  };

  public teardown(): void {
    // Stateless DOM render
  }

  public abstract render(): HTMLElement;
}

export class SkillsHubView extends BaseHubView {
  constructor() {
    super('Skills & Practice Labs');
  }

  public render(): HTMLElement {
    const coreRows: HubRowSpec[] = [
      {
        id: 'read',
        featureId: 'read',
        iconName: 'book',
        tone: 'sky',
        route: 'read',
        valueText: StorageManager.getSkillLevel('reading'),
        title: t('hub.skill_read_title', undefined, 'Reading'),
        subtitle: t('hub.skill_read_desc', undefined, '4-pass articles, 60s skimming & extensive reader'),
      },
      {
        id: 'write',
        featureId: 'write',
        iconName: 'edit',
        tone: 'indigo',
        route: 'write',
        valueText: StorageManager.getSkillLevel('writing'),
        title: t('hub.skill_write_title', undefined, 'Writing'),
        subtitle: t('hub.skill_write_desc', undefined, 'Guided sentence rewriting & line-by-line diff'),
      },
      {
        id: 'listen',
        featureId: 'listen',
        iconName: 'headphones',
        tone: 'emerald',
        route: 'listen',
        valueText: StorageManager.getSkillLevel('listening'),
        title: t('hub.skill_listen_title', undefined, 'Listening'),
        subtitle: t('hub.skill_listen_desc', undefined, 'Active dictation loops with speed controls'),
      },
      {
        id: 'speak',
        featureId: 'speak',
        iconName: 'mic',
        tone: 'amber',
        route: 'speak',
        valueText: StorageManager.getSkillLevel('speaking'),
        title: t('hub.skill_speak_title', undefined, 'Speaking'),
        subtitle: t('hub.skill_speak_desc', undefined, '4-3-2 timed speaking fluency rounds'),
      },
      {
        id: 'mediate',
        featureId: 'mediate',
        iconName: 'scale',
        tone: 'sky',
        route: 'mediate',
        valueText: StorageManager.getLearnerLevel(),
        title: t('hub.skill_mediate_title', undefined, 'Mediation'),
        subtitle: t('hub.skill_mediate_desc', undefined, 'Summarize messages, tables & polite tone'),
      },
    ];

    const labRows: HubRowSpec[] = [
      {
        id: 'drills',
        featureId: 'drills',
        iconName: 'fileText',
        tone: 'indigo',
        route: 'drills',
        title: t('hub.lab_drills_title', undefined, 'Cambridge Drills'),
        subtitle: t('hub.lab_drills_desc', undefined, '36 short focused sets across all skills'),
      },
      {
        id: 'escape',
        featureId: 'escape',
        iconName: 'languages',
        tone: 'rose',
        route: 'escape',
        title: t('hub.lab_escape_title', undefined, 'Escape Path'),
        subtitle: t('hub.lab_escape_desc', undefined, 'Spot literal VN-English habits & natural rephrasing'),
      },
      {
        id: 'sounds',
        featureId: 'sounds',
        iconName: 'audioLines',
        tone: 'emerald',
        route: 'sounds',
        title: t('hub.lab_sounds_title', undefined, 'Sounds & Accents'),
        subtitle: t('hub.lab_sounds_desc', undefined, 'Interactive IPA chart & World Englishes'),
      },
      {
        id: 'email',
        featureId: 'email',
        iconName: 'mail',
        tone: 'amber',
        route: 'email',
        title: t('hub.lab_email_title', undefined, 'Email Builder'),
        subtitle: t('hub.lab_email_desc', undefined, 'Structured workplace emails & polite phrasing'),
      },
    ];

    this.container.innerHTML = `
      <header class="ios-hub-header">
        <div class="ios-hub-title-row">
          <h1 class="ios-hub-title">${t('hub.skills_title', undefined, 'Skills')}</h1>
          <button type="button" class="ios-hub-help-btn" aria-label="${t('hub.skills_help_aria', undefined, 'About Skills tab')}">
            ${icon('helpCircle', 20)}
          </button>
        </div>
        <p class="ios-hub-subtitle">${t('hub.skills_subtitle', undefined, 'Pick one short session to practice right away.')}</p>
      </header>
    `;

    this.container.querySelector('.ios-hub-help-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.openHelpPopup();
    });

    const visibleCore = coreRows.filter(r => !r.featureId || isFeatureHighlighted(r.featureId));
    const visibleLabs = labRows.filter(r => !r.featureId || isFeatureHighlighted(r.featureId));

    if (visibleCore.length > 0) {
      this.container.appendChild(
        renderGroupedSection(t('hub.skills_core_kicker', undefined, 'CORE SKILLS'), visibleCore, this.handleRowActivate)
      );
    }
    if (visibleLabs.length > 0) {
      this.container.appendChild(
        renderGroupedSection(t('hub.skills_labs_kicker', undefined, 'PRACTICE LABS'), visibleLabs, this.handleRowActivate)
      );
    }

    return this.container;
  }

  private openHelpPopup(): void {
    const existing = document.querySelector('.ios-hub-help-overlay');
    if (existing) return;

    const overlay = document.createElement('div');
    overlay.className = 'ios-hub-help-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', t('hub.skills_help_title', undefined, 'What is the Skills tab?'));
    overlay.innerHTML = `
      <div class="ios-hub-help-card">
        <div class="ios-hub-help-head">
          <h2 class="ios-hub-help-title">${t('hub.skills_help_title', undefined, 'What is the Skills tab?')}</h2>
          <button type="button" class="ios-hub-help-close" aria-label="${t('guide.got_it', undefined, 'Got it')}">${icon('x', 18)}</button>
        </div>
        <p class="ios-hub-help-intro">${t('hub.skills_help_intro', undefined, 'This hub groups all active English practice into focused sessions, separate from your daily roadmap in Today and your vocabulary deck in Words.')}</p>
        <ul class="ios-hub-help-list">
          <li>${t('hub.skills_help_core', undefined, 'Core Skills: Reading, Writing, Listening, Speaking, and Mediation. Each tracks its own CEFR level.')}</li>
          <li>${t('hub.skills_help_labs', undefined, 'Practice Labs: Targeted drills, VN-English habit fixes (Escape Path), IPA sounds, and workplace emails.')}</li>
        </ul>
        <button type="button" class="ios-hub-help-ok">${t('guide.got_it', undefined, 'Got it')}</button>
      </div>
    `;

    const close = () => {
      backStack.remove('skills-help-modal');
      overlay.remove();
    };

    backStack.push('skills-help-modal', () => {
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
      close();
    });

    document.body.appendChild(overlay);
  }
}

export class WordsHubView extends BaseHubView {
  constructor() {
    super('Vocabulary & Grammar');
  }

  public render(): HTMLElement {
    const st = StorageManager.loadState();
    const cardStates = st.cardStates || {};
    const filterStates = (prefix: string) =>
      Object.fromEntries(Object.entries(cardStates).filter(([id]) => id.startsWith(prefix)));
    const vocabDue = SRSEngine.getDueCount(filterStates('vocab-'));
    const collocDue = SRSEngine.getDueCount(filterStates('colloc-'));
    const vaultPending = MistakeVault.getPendingCount();

    const coreRows: HubRowSpec[] = [
      {
        id: 'vocab',
        featureId: 'vocab',
        iconName: 'layers',
        tone: 'indigo',
        route: 'vocab',
        title: t('hub.words_vocab_title', undefined, 'Academic Vocabulary'),
        subtitle: t('hub.words_vocab_desc', undefined, 'Root families, pronunciation & spaced flashcards'),
        valueText: vocabDue > 0 ? t('hub.due_count', { count: vocabDue }, `${vocabDue} due`) : undefined,
      },
      {
        id: 'colloc',
        featureId: 'colloc',
        iconName: 'grid',
        tone: 'sky',
        route: 'colloc',
        title: t('hub.words_colloc_title', undefined, 'Collocations'),
        subtitle: t('hub.words_colloc_desc', undefined, '1,315 high-frequency natural word pairs'),
        valueText: collocDue > 0 ? t('hub.due_count', { count: collocDue }, `${collocDue} due`) : undefined,
      },
      {
        id: 'grammar',
        featureId: 'grammar',
        iconName: 'landmark',
        tone: 'emerald',
        route: 'grammar',
        title: t('hub.words_grammar_title', undefined, 'Grammar & 12 Tenses'),
        subtitle: t('hub.words_grammar_desc', undefined, 'Syntax drills, timelines & tense challenge'),
      },
      {
        id: 'blitz',
        featureId: 'blitz',
        iconName: 'zap',
        tone: 'amber',
        route: 'blitz',
        title: t('hub.words_blitz_title', undefined, '60-Second Blitz'),
        subtitle: t('hub.words_blitz_desc', undefined, 'Rapid timed recall sprint'),
      },
    ];

    const toolRows: HubRowSpec[] = [
      {
        id: 'mistake-vault',
        iconName: 'target',
        tone: 'rose',
        title: t('hub.words_vault_title', undefined, 'Mistake Vault'),
        subtitle: t('hub.words_vault_desc', undefined, 'Review items you missed recently'),
        valueText: vaultPending > 0 ? t('hub.pending_count', { count: vaultPending }, `${vaultPending} pending`) : undefined,
        action: () => MistakeVault.open(),
      },
    ];

    const reviewed = st.totalCardsReviewed || 0;
    const cefr = (st.learnerLevel || StorageManager.getLearnerLevel() || 'A1').toUpperCase();

    this.container.innerHTML = `
      <header class="ios-hub-header">
        <h1 class="ios-hub-title">${t('hub.words_title', undefined, 'Words')}</h1>
        <p class="ios-hub-subtitle">${t('hub.words_subtitle', undefined, 'Build natural phrasing, grammar accuracy, and instant recall.')}</p>
      </header>
      <div class="ios-words-telemetry" aria-label="${t('hub.words_title', undefined, 'Words')}">
        <span class="ios-words-stat">${t('nav.level', undefined, 'Level')} <strong>${cefr}</strong></span>
        <span class="ios-words-sep" aria-hidden="true">·</span>
        <span class="ios-words-stat"><strong>${reviewed}</strong> ${t('completion.total_reviews', undefined, 'Reviews')}</span>
      </div>
    `;

    const visibleCore = coreRows.filter(r => !r.featureId || isFeatureHighlighted(r.featureId));

    if (visibleCore.length > 0) {
      this.container.appendChild(
        renderGroupedSection(t('hub.words_core_kicker', undefined, 'LEXICON & GRAMMAR'), visibleCore, this.handleRowActivate)
      );
    }

    if (getDiscoveryTier() >= 2) {
      this.container.appendChild(
        renderGroupedSection(t('hub.words_tools_kicker', undefined, 'REVIEW TOOLS'), toolRows, this.handleRowActivate)
      );
    }

    return this.container;
  }
}

export class MeHubView extends BaseHubView {
  public onOpenIelts?: () => void | Promise<void>;

  constructor() {
    super('Profile, Progress & Settings');
  }

  public render(): HTMLElement {
    const levelInfo = ProgressionEngine.getLevelInfo();
    const state = ProgressionEngine.getState();
    const cefr = StorageManager.getLearnerLevel() || 'B2';
    const timeBudget = StorageManager.getDailyTimeBudget();
    const isDark = (localStorage.getItem('eng_theme') || 'dark') === 'dark';

    const progressRows: HubRowSpec[] = [
      {
        id: 'analytics',
        featureId: 'analytics',
        iconName: 'chart',
        tone: 'indigo',
        route: 'analytics',
        title: t('hub.me_analytics_title', undefined, 'Skill Analytics & SERL'),
        subtitle: t('hub.me_analytics_desc', undefined, '6-skill balance radar & recovery drills'),
      },
      {
        id: 'habits',
        featureId: 'habits',
        iconName: 'calendar',
        tone: 'emerald',
        route: 'habits',
        title: t('hub.me_habits_title', undefined, '30-Day Habit Log'),
        subtitle: t('hub.me_habits_desc', undefined, 'Track daily consistency milestones'),
      },
      {
        id: 'radar-check',
        featureId: 'analytics',
        iconName: 'compass',
        tone: 'sky',
        title: t('hub.me_radar_title', undefined, 'Quick Skill Check'),
        subtitle: t('hub.me_radar_desc', undefined, 'Short multi-skill diagnostic snapshot'),
        action: () => MultiSkillQuizModal.open('radar'),
      },
    ];

    const examToolRows: HubRowSpec[] = [
      {
        id: 'cockpit',
        featureId: 'cockpit',
        iconName: 'graduationCap',
        tone: 'amber',
        route: 'cockpit',
        title: t('hub.me_cockpit_title', undefined, 'CD-IELTS Exam Station'),
        subtitle: t('hub.me_cockpit_desc', undefined, 'Timed computer-delivered practice tests'),
      },
      {
        id: 'ielts-suite',
        iconName: 'rocket',
        tone: 'indigo',
        title: t('hub.me_ielts_suite_title', undefined, 'Open Standalone IELTS App'),
        subtitle: t('hub.me_ielts_suite_desc', undefined, 'Dedicated IELTS Academic Reading, Writing & Mock suite'),
        action: () => {
          void this.onOpenIelts?.();
        },
      },
      {
        id: 'commute-audio',
        iconName: 'headphones',
        tone: 'sky',
        title: t('hub.me_commute_title', undefined, 'Hands-Free Commute Audio'),
        subtitle: t('hub.me_commute_desc', undefined, 'Continuous listening loop for commuting'),
        action: () => CommuteAudioPlayer.open(),
      },
      {
        id: 'quick-notes',
        iconName: 'note',
        tone: 'amber',
        title: t('hub.me_notes_title', undefined, 'Study Notes'),
        subtitle: t('hub.me_notes_desc', undefined, 'Open floating quick study pad'),
        action: () => FloatingNote.open(),
      },
    ];

    const prefRows: HubRowSpec[] = [
      {
        id: 'settings',
        iconName: 'sliders',
        tone: 'neutral',
        route: 'settings',
        rowClass: 'ios-hub-row-settings',
        title: t('settings.title', undefined, 'Settings & Backup'),
        subtitle: t('hub.me_settings_desc', undefined, 'Level, audio, reminders & JSON export/import'),
      },
      {
        id: 'lang-toggle',
        iconName: 'globe',
        tone: 'sky',
        title: t('settings.language_label', undefined, 'Interface Language'),
        valueText: I18n.getLocale() === 'en' ? 'English' : 'Tiếng Việt',
        action: () => {
          I18n.toggleLocale();
          this.render();
        },
      },
      {
        id: 'theme-toggle',
        iconName: isDark ? 'sun' : 'moon',
        tone: 'amber',
        title: t('nav.theme_toggle', undefined, 'Appearance'),
        valueText: isDark ? t('settings.dark', undefined, 'Dark') : t('settings.light', undefined, 'Light'),
        action: () => {
          const next = isDark ? 'light' : 'dark';
          document.documentElement.setAttribute('data-theme', next);
          localStorage.setItem('eng_theme', next);
          this.render();
        },
      },
      {
        id: 'budget-toggle',
        iconName: 'clock',
        tone: 'emerald',
        title: t('drawer.time_budget_label', undefined, 'Daily Study Budget'),
        valueText: `${timeBudget}m`,
        action: () => {
          StorageManager.cycleDailyTimeBudget();
          this.render();
        },
      },
      {
        id: 'zen-toggle',
        iconName: 'eye',
        tone: 'indigo',
        title: t('nav.zen_immersion_mode', undefined, 'Zen Focus Mode'),
        valueText: ZenMode.isZen() ? t('nav.active', undefined, 'On') : t('nav.off', undefined, 'Off'),
        action: () => {
          ZenMode.toggle();
          this.render();
        },
      },
      {
        id: 'full-mode-toggle',
        iconName: 'sparkles',
        tone: 'indigo',
        title: t('hub.me_full_mode_title', undefined, 'Full Mode (All Tabs & Tools)'),
        subtitle: t('hub.me_full_mode_desc', undefined, 'Show Skills, Words & all practice tools right away'),
        valueText: isUnlockAllToolsEnabled() ? t('nav.active', undefined, 'On') : t('nav.off', undefined, 'Off'),
        action: () => {
          setUnlockAllTools(!isUnlockAllToolsEnabled());
          this.render();
        },
      },
    ];

    this.container.innerHTML = `
      <header class="ios-hub-header">
        <h1 class="ios-hub-title">${t('nav.profile', undefined, 'Profile')}</h1>
      </header>
      <button type="button" class="ios-profile-hero" aria-label="${t('nav.rpg_progression', undefined, 'Level & Quests')}">
        <div class="ios-profile-badge">${cefr}</div>
        <div class="ios-profile-meta">
          <div class="ios-profile-rank">${t('nav.level', undefined, 'Level')} ${levelInfo.level} · ${levelInfo.xp} XP</div>
          <div class="ios-profile-sub">${t('hub.streak_summary', { days: state.streak }, `${state.streak}-day streak`)}</div>
        </div>
        <span class="ios-row-chev" aria-hidden="true">${icon('chevronRight', 16)}</span>
      </button>
    `;

    this.container.querySelector('.ios-profile-hero')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      ProgressionModal.open();
    });

    const visibleProgress = progressRows.filter(r => !r.featureId || isFeatureHighlighted(r.featureId));
    const visibleExamTools = getDiscoveryTier() >= 3
      ? examToolRows.filter(r => !r.featureId || isFeatureHighlighted(r.featureId))
      : [];

    if (visibleProgress.length > 0) {
      this.container.appendChild(
        renderGroupedSection(t('hub.me_progress_kicker', undefined, 'PROGRESS'), visibleProgress, this.handleRowActivate)
      );
    }
    if (visibleExamTools.length > 0) {
      this.container.appendChild(
        renderGroupedSection(t('hub.me_exam_kicker', undefined, 'EXAM & AUDIO TOOLS'), visibleExamTools, this.handleRowActivate)
      );
    }

    this.container.appendChild(
      renderGroupedSection(t('hub.me_prefs_kicker', undefined, 'PREFERENCES'), prefRows, this.handleRowActivate)
    );

    return this.container;
  }
}
