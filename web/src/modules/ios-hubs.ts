import { AudioSynthesizer } from '../core/audio-synthesizer';
import { I18n, t } from '../core/i18n';
import { ProgressionEngine } from '../core/progression-engine';
import {
  GuideFeatureId,
  acknowledgeFeature,
  getDiscoveryTier,
  isFeatureHighlighted,
  isNewlyUnlocked,
  setUnlockAllTools,
} from '../core/progressive-guide';
import { ParentHubId, RouteId } from '../core/router';
export type { ParentHubId };
import { ZenMode } from '../core/zen-mode';
import { icon, IconName } from '../utils/icons';
import { StorageManager } from '../utils/storage';
import { CommuteAudioPlayer } from '../core/commute-audio-player';
import { MistakeVault } from '../core/mistake-vault';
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

function renderProgressiveDisclosureBlock(
  hiddenRows: HubRowSpec[],
  onSelect: (row: HubRowSpec) => void,
  onUnlockAll: () => void
): HTMLElement {
  const wrap = document.createElement('section');
  wrap.className = 'ios-grouped-section';
  wrap.innerHTML = `
    <div class="ios-more-tools-head">
      <span class="ios-section-kicker">${t('hub.unlock_later_kicker', undefined, 'UNLOCKING AS YOU PRACTICE')}</span>
      <button type="button" class="btn-unlock-all-tools">
        ${t('hub.unlock_all_tools', undefined, 'Show all')}
      </button>
    </div>
    <details class="ios-more-tools">
      <summary class="ios-more-tools-summary">
        <span>${t('hub.more_tools_summary', { count: hiddenRows.length }, `Explore ${hiddenRows.length} more tools when ready`)}</span>
        <span class="ios-row-chev" aria-hidden="true">${icon('chevronRight', 16)}</span>
      </summary>
      <div class="ios-grouped-list ios-more-tools-list">
        ${buildRowsHtml(hiddenRows)}
      </div>
    </details>
  `;

  wrap.querySelector('.btn-unlock-all-tools')?.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    setUnlockAllTools(true);
    onUnlockAll();
  });

  const rowMap = new Map(hiddenRows.map((r) => [r.id, r]));
  wrap.querySelectorAll<HTMLButtonElement>('.ios-grouped-row').forEach((btn) => {
    btn.addEventListener('click', () => {
      const spec = rowMap.get(btn.dataset.rowId || '');
      if (spec) onSelect(spec);
    });
  });

  return wrap;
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
        title: t('hub.skill_read_title', undefined, 'Reading'),
        subtitle: t('hub.skill_read_desc', undefined, '4-pass articles, 60s skimming & extensive reader'),
      },
      {
        id: 'write',
        featureId: 'write',
        iconName: 'edit',
        tone: 'indigo',
        route: 'write',
        title: t('hub.skill_write_title', undefined, 'Writing'),
        subtitle: t('hub.skill_write_desc', undefined, 'Guided sentence rewriting & line-by-line diff'),
      },
      {
        id: 'listen',
        featureId: 'listen',
        iconName: 'headphones',
        tone: 'emerald',
        route: 'listen',
        title: t('hub.skill_listen_title', undefined, 'Listening'),
        subtitle: t('hub.skill_listen_desc', undefined, 'Active dictation loops with speed controls'),
      },
      {
        id: 'speak',
        featureId: 'speak',
        iconName: 'mic',
        tone: 'amber',
        route: 'speak',
        title: t('hub.skill_speak_title', undefined, 'Speaking'),
        subtitle: t('hub.skill_speak_desc', undefined, '4-3-2 timed speaking fluency rounds'),
      },
      {
        id: 'mediate',
        featureId: 'mediate',
        iconName: 'scale',
        tone: 'sky',
        route: 'mediate',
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
        <h1 class="ios-hub-title">${t('hub.skills_title', undefined, 'Skills')}</h1>
        <p class="ios-hub-subtitle">${t('hub.skills_subtitle', undefined, 'Pick one short session to practice right away.')}</p>
      </header>
    `;

    const visibleCore = coreRows.filter(r => !r.featureId || isFeatureHighlighted(r.featureId));
    const visibleLabs = labRows.filter(r => !r.featureId || isFeatureHighlighted(r.featureId));
    const deferred = [...coreRows, ...labRows].filter(r => r.featureId && !isFeatureHighlighted(r.featureId));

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
    if (deferred.length > 0) {
      this.container.appendChild(
        renderProgressiveDisclosureBlock(deferred, this.handleRowActivate, () => this.render())
      );
    }

    return this.container;
  }
}

export class WordsHubView extends BaseHubView {
  constructor() {
    super('Vocabulary & Grammar');
  }

  public render(): HTMLElement {
    const coreRows: HubRowSpec[] = [
      {
        id: 'vocab',
        featureId: 'vocab',
        iconName: 'layers',
        tone: 'indigo',
        route: 'vocab',
        title: t('hub.words_vocab_title', undefined, 'Academic Vocabulary'),
        subtitle: t('hub.words_vocab_desc', undefined, 'Root families, pronunciation & spaced flashcards'),
      },
      {
        id: 'colloc',
        featureId: 'colloc',
        iconName: 'grid',
        tone: 'sky',
        route: 'colloc',
        title: t('hub.words_colloc_title', undefined, 'Collocations'),
        subtitle: t('hub.words_colloc_desc', undefined, '1,000 high-frequency natural word pairs'),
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
        action: () => MistakeVault.open(),
      },
    ];

    this.container.innerHTML = `
      <header class="ios-hub-header">
        <h1 class="ios-hub-title">${t('hub.words_title', undefined, 'Words')}</h1>
        <p class="ios-hub-subtitle">${t('hub.words_subtitle', undefined, 'Build natural phrasing, grammar accuracy, and instant recall.')}</p>
      </header>
    `;

    const visibleCore = coreRows.filter(r => !r.featureId || isFeatureHighlighted(r.featureId));
    const deferred = coreRows.filter(r => r.featureId && !isFeatureHighlighted(r.featureId));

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

    if (deferred.length > 0) {
      const hidden = getDiscoveryTier() < 2 ? [...deferred, ...toolRows] : deferred;
      this.container.appendChild(
        renderProgressiveDisclosureBlock(hidden, this.handleRowActivate, () => this.render())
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
    ];

    this.container.innerHTML = `
      <header class="ios-hub-header">
        <h1 class="ios-hub-title">${t('hub.me_title', undefined, 'Me')}</h1>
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
    const visibleExamTools = examToolRows.filter(r => !r.featureId || isFeatureHighlighted(r.featureId));
    const deferred = [...progressRows, ...examToolRows].filter(r => r.featureId && !isFeatureHighlighted(r.featureId));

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

    if (deferred.length > 0) {
      this.container.appendChild(
        renderProgressiveDisclosureBlock(deferred, this.handleRowActivate, () => this.render())
      );
    }

    return this.container;
  }
}
