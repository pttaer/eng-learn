import { isEscapeWithinReach } from '../core/level-filter';
import type { TitleAction } from '../core/mobile-ui-kit';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { backStack } from '../core/back-stack';
import { t } from '../core/i18n';
import { ProgressionEngine, getDailyGoalXp } from '../core/progression-engine';
import {
  GuideFeatureId,
  acknowledgeFeature,
  isPackUnlocked,
  isFeatureHighlighted,
  isNewlyUnlocked,
} from '../core/progressive-guide';
import { HubTabId, ParentHubId, RouteId } from '../core/router';
export type { ParentHubId };
import { icon, IconName } from '../utils/icons';
import { StorageManager } from '../utils/storage';
import { CommuteAudioPlayer } from '../core/commute-audio-player';
import { MistakeVault } from '../core/mistake-vault';
import { SRSEngine } from '../core/srs-engine';
import { FloatingNote } from './floating-note';
import { MultiSkillQuizModal } from './multi-skill-quiz-modal';
import { ProgressionModal } from './progression-modal';
import { openSavedWords } from './saved-words-screen';
import { SlideMenuDrawer } from './slide-menu-drawer';
import { ScrollAffordance } from '../core/scroll-affordance';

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

const PARENT_LABELS: Record<HubTabId, { key: string; fallback: string }> = {
  tree: { key: 'nav.today', fallback: 'Today' },
  skills: { key: 'nav.skills', fallback: 'Skills' },
  tutor: { key: 'tutor.name', fallback: 'Miss Owl' },
  words: { key: 'nav.words', fallback: 'Words' },
  me: { key: 'nav.me', fallback: 'Me' },
};

/**
 * Shared iOS navigation back bar placed above pushed detail workspaces.
 */
export function renderIosBackBar(
  parentHub: HubTabId,
  currentTitle: string,
  onBack: () => void,
  onReplayTip?: () => void
): HTMLElement {
  const bar = document.createElement('div');
  bar.className = 'ios-back-bar';
  const parentSpec = PARENT_LABELS[parentHub];
  const parentLabel = t(parentSpec.key, undefined, parentSpec.fallback);

  bar.innerHTML = `
    <h1 class="ios-back-heading">${currentTitle}</h1>
    <button type="button" class="ios-back-btn" aria-label="${t('hub.back_to', { name: parentLabel }, `Back to ${parentLabel}`)}">
      ${icon('chevronLeft', 18)}
      <span class="ios-back-label">${currentTitle}</span>
    </button>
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

/** Put a screen's secondary job next to the help button in the title bar. */
export function addTitleAction(bar: HTMLElement | null, action: TitleAction | null): void {
  const trailing = bar?.querySelector('.ios-back-trailing');
  if (!trailing || !action) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'ios-help-replay-btn ios-title-action';
  btn.setAttribute('aria-label', action.label);
  btn.innerHTML = icon(action.icon, 20);
  btn.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    action.onTap();
  });
  trailing.prepend(btn);
}

function buildRowsHtml(rows: HubRowSpec[]): string {
  // A badge on every row says nothing: show NEW only when it singles something out.
  const newCount = rows.filter((r) => r.featureId && isNewlyUnlocked(r.featureId)).length;
  const showNew = newCount > 0 && newCount <= 2;
  return rows.map((row) => {
    const badgeHtml = showNew && row.featureId && isNewlyUnlocked(row.featureId)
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

function renderHubHeaderActions(extraHtml = ''): string {
  const streak = ProgressionEngine.getState().streak || 0;
  return `
    <div class="ios-hub-header-actions">
      ${streak > 0 ? `<span class="ios-hub-streak-pill" title="${t('nav.daily_streak', undefined, 'Daily Streak')}: ${t('widget.compact_streak', { count: streak })}">
        ${icon('flame', 13)} ${t('widget.compact_streak', { count: streak })}
      </span>` : ''}
      ${extraHtml}
      <button type="button" class="ios-hub-menu-btn btn-hud-drawer-menu" aria-label="${t('nav.open_menu', undefined, 'Open menu')}" title="${t('nav.open_menu', undefined, 'Open menu')}">
        ${icon('menu', 18)}
      </button>
    </div>
  `;
}

function bindHubMenuAction(container: HTMLElement, onNavigate?: (route: RouteId) => void): void {
  container.querySelector('.btn-hud-drawer-menu')?.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    SlideMenuDrawer.open((route) => {
      if (onNavigate) onNavigate(route);
      else window.location.hash = `#${route}`;
    });
  });
}

/** Title bar for a tab whose content is a dossier, not a hub list. */
export function renderHubHeader(title: string): HTMLElement {
  const header = document.createElement('header');
  header.className = 'ios-hub-header';
  header.innerHTML = `
    <div class="ios-hub-title-row">
      <h1 class="ios-hub-title">${title}</h1>
      ${renderHubHeaderActions()}
    </div>
  `;
  bindHubMenuAction(header);
  return header;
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
        subtitle: t('hub.skill_read_desc', undefined, '4-pass articles & 60s skimming'),
      },
      {
        id: 'write',
        featureId: 'write',
        iconName: 'edit',
        tone: 'indigo',
        route: 'write',
        valueText: StorageManager.getSkillLevel('writing'),
        title: t('hub.skill_write_title', undefined, 'Writing'),
        subtitle: t('hub.skill_write_desc', undefined, 'Sentence rewriting & instant diff'),
      },
      {
        id: 'listen',
        featureId: 'listen',
        iconName: 'headphones',
        tone: 'emerald',
        route: 'listen',
        valueText: StorageManager.getSkillLevel('listening'),
        title: t('hub.skill_listen_title', undefined, 'Listening'),
        subtitle: t('hub.skill_listen_desc', undefined, 'Dictation loops with speed control'),
      },
      {
        id: 'speak',
        featureId: 'speak',
        iconName: 'mic',
        tone: 'amber',
        route: 'speak',
        valueText: StorageManager.getSkillLevel('speaking'),
        title: t('hub.skill_speak_title', undefined, 'Speaking'),
        subtitle: t('hub.skill_speak_desc', undefined, '4-3-2 timed fluency rounds'),
      },
      {
        id: 'mediate',
        featureId: 'mediate',
        iconName: 'scale',
        tone: 'sky',
        route: 'mediate',
        valueText: StorageManager.getLearnerLevel(),
        title: t('hub.skill_mediate_title', undefined, 'Mediation'),
        subtitle: t('hub.skill_mediate_desc', undefined, 'Summarize messages & tone'),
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
        subtitle: t('hub.lab_drills_desc', undefined, '36 short sets across all skills'),
      },
      ...(isEscapeWithinReach() ? [{
        id: 'escape',
        featureId: 'escape',
        iconName: 'languages',
        tone: 'rose',
        route: 'escape',
        title: t('hub.lab_escape_title', undefined, 'Escape Path'),
        subtitle: t('hub.lab_escape_desc', undefined, 'Fix literal VN-English habits'),
      } as HubRowSpec] : []),
      {
        id: 'sounds',
        featureId: 'sounds',
        iconName: 'audioLines',
        tone: 'emerald',
        route: 'sounds',
        title: t('hub.lab_sounds_title', undefined, 'Sounds & Accents'),
        subtitle: t('hub.lab_sounds_desc', undefined, 'Interactive IPA & accents'),
      },
      {
        id: 'email',
        featureId: 'email',
        iconName: 'mail',
        tone: 'amber',
        route: 'email',
        title: t('hub.lab_email_title', undefined, 'Email Builder'),
        subtitle: t('hub.lab_email_desc', undefined, 'Polite workplace email templates'),
      },
    ];

    this.container.innerHTML = `
      <header class="ios-hub-header">
        <div class="ios-hub-title-row">
          <h1 class="ios-hub-title">${t('hub.skills_title', undefined, 'Skills')}</h1>
          ${renderHubHeaderActions(`
            <button type="button" class="ios-hub-help-btn" aria-label="${t('hub.skills_help_aria', undefined, 'About Skills tab')}">
              ${icon('helpCircle', 20)}
            </button>
          `)}
        </div>
        <p class="ios-hub-subtitle">${t('hub.skills_subtitle', undefined, 'Pick one short session to practice right away.')}</p>
      </header>
    `;

    bindHubMenuAction(this.container, this.onNavigate);
    this.container.querySelector('.ios-hub-help-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.openHelpPopup();
    });

    const visibleCore = coreRows.filter(r => !r.featureId || isFeatureHighlighted(r.featureId));
    const visibleLabs = labRows.filter(r => !r.featureId || isFeatureHighlighted(r.featureId));

    if (visibleCore.length > 0) {
      this.container.appendChild(
        renderGroupedSection(t('hub.skills_core_kicker', undefined, 'Core skills'), visibleCore, this.handleRowActivate)
      );
    }
    if (visibleLabs.length > 0) {
      this.container.appendChild(
        renderGroupedSection(t('hub.skills_labs_kicker', undefined, 'Practice labs'), visibleLabs, this.handleRowActivate)
      );
    }
    if (visibleCore.length === 0 && visibleLabs.length === 0) {
      const card = document.createElement('section');
      card.className = 'ios-locked-card';
      card.innerHTML = `
        <h2 class="ios-locked-title">${t('hub.locked_title', undefined, 'Unlocks as you practice')}</h2>
        <p class="ios-locked-desc">${t('hub.locked_skills_desc', undefined, 'Finish your first few sessions in Today to open Reading, Writing, Listening, Speaking, and Practice Labs.')}</p>
        <button type="button" class="ui-primary-cta ios-locked-cta">${t('hub.locked_cta', undefined, 'Go to Today')}</button>
      `;
      card.querySelector('.ios-locked-cta')?.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        if (this.onNavigate) this.onNavigate('tree');
        else window.location.hash = '#tree';
      });
      this.container.appendChild(card);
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
        <div class="modal-scroll-body">
          <p class="ios-hub-help-intro">${t('hub.skills_help_intro', undefined, 'This hub groups all active English practice into focused sessions, separate from your daily roadmap in Today and your vocabulary deck in Words.')}</p>
          <ul class="ios-hub-help-list">
            <li>${t('hub.skills_help_core', undefined, 'Core Skills: Reading, Writing, Listening, Speaking, and Mediation. Each tracks its own CEFR level.')}</li>
            <li>${t('hub.skills_help_labs', undefined, 'Practice Labs: Targeted drills, VN-English habit fixes (Escape Path), IPA sounds, and workplace emails.')}</li>
          </ul>
        </div>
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
    const savedCount = Object.keys(st.savedWords ?? {}).length;

    const coreRows: HubRowSpec[] = [
      {
        id: 'vocab',
        featureId: 'vocab',
        iconName: 'layers',
        tone: 'indigo',
        route: 'vocab',
        title: t('hub.words_vocab_title', undefined, 'Academic Vocabulary'),
        subtitle: t('hub.words_vocab_desc', undefined, 'Root families & flashcards'),
        valueText: vocabDue > 0 ? t('hub.due_count', { count: vocabDue }, `${vocabDue} due`) : undefined,
      },
      {
        id: 'colloc',
        featureId: 'colloc',
        iconName: 'grid',
        tone: 'sky',
        route: 'colloc',
        title: t('hub.words_colloc_title', undefined, 'Collocations'),
        subtitle: t('hub.words_colloc_desc', undefined, '1,992 high-frequency natural word pairs'),
        valueText: collocDue > 0 ? t('hub.due_count', { count: collocDue }, `${collocDue} due`) : undefined,
      },
      {
        id: 'grammar',
        featureId: 'grammar',
        iconName: 'landmark',
        tone: 'emerald',
        route: 'grammar',
        title: t('hub.words_grammar_title', undefined, 'Grammar & 12 Tenses'),
        subtitle: t('hub.words_grammar_desc', undefined, 'Rules, examples & 12 tenses'),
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
      {
        id: 'saved-words',
        iconName: 'star',
        tone: 'amber',
        title: t('saved.title'),
        subtitle: t('saved.desc'),
        valueText: savedCount > 0 ? String(savedCount) : undefined,
        action: () => openSavedWords(() => {
          if (this.container.isConnected) this.render();
        }),
      },
    ];

    const reviewed = st.totalCardsReviewed || 0;
    const cefr = (st.learnerLevel || StorageManager.getLearnerLevel() || 'A1').toUpperCase();

    this.container.innerHTML = `
      <header class="ios-hub-header">
        <div class="ios-hub-title-row">
          <h1 class="ios-hub-title">${t('hub.words_title', undefined, 'Words')}</h1>
          ${renderHubHeaderActions()}
        </div>
        <p class="ios-hub-subtitle">${t('hub.words_subtitle', undefined, 'Build natural phrasing, grammar accuracy, and instant recall.')}</p>
      </header>
      <div class="ios-words-telemetry" aria-label="${t('hub.words_title', undefined, 'Words')}">
        <span class="ios-words-stat">${t('nav.level', undefined, 'Level')} <strong>${cefr}</strong></span>
        ${reviewed > 0 ? `<span class="ios-words-sep" aria-hidden="true">·</span>
        <span class="ios-words-stat"><strong>${reviewed}</strong> ${t('completion.total_reviews', undefined, 'Reviews')}</span>` : ''}
      </div>
    `;

    const visibleCore = coreRows.filter(r => !r.featureId || isFeatureHighlighted(r.featureId));
    bindHubMenuAction(this.container, this.onNavigate);

    if (visibleCore.length > 0) {
      this.container.appendChild(
        renderGroupedSection(t('hub.words_core_kicker', undefined, 'Words & grammar'), visibleCore, this.handleRowActivate)
      );
    }

    if (isPackUnlocked('words')) {
      this.container.appendChild(
        renderGroupedSection(t('hub.words_tools_kicker', undefined, 'Review tools'), toolRows, this.handleRowActivate)
      );
    }

    if (visibleCore.length === 0 && !isPackUnlocked('words')) {
      const card = document.createElement('section');
      card.className = 'ios-locked-card';
      card.innerHTML = `
        <h2 class="ios-locked-title">${t('hub.locked_title', undefined, 'Unlocks as you practice')}</h2>
        <p class="ios-locked-desc">${t('hub.locked_words_desc', undefined, 'Complete your first daily workout in Today to unlock Vocabulary, Collocations, Grammar, and Blitz.')}</p>
        <button type="button" class="ui-primary-cta ios-locked-cta">${t('hub.locked_cta', undefined, 'Go to Today')}</button>
      `;
      card.querySelector('.ios-locked-cta')?.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        if (this.onNavigate) this.onNavigate('tree');
        else window.location.hash = '#tree';
      });
      this.container.appendChild(card);
    }

    return this.container;
  }
}

export class MeHubView extends BaseHubView {
  constructor() {
    super('Profile, Progress & Settings');
  }

  public render(): HTMLElement {
    const state = ProgressionEngine.getState();
    const cefr = StorageManager.getLearnerLevel() || 'B2';

    const toolRows: HubRowSpec[] = [
      {
        id: 'analytics',
        featureId: 'analytics',
        iconName: 'chart',
        tone: 'indigo',
        route: 'analytics',
        title: t('hub.me_analytics_title', undefined, 'Skill Analytics'),
        subtitle: t('hub.me_analytics_desc', undefined, 'See your strongest & weakest skills'),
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

    const visibleTools = toolRows.filter(r => {
      if (r.id === 'commute-audio' || r.id === 'quick-notes') {
        if (!isPackUnlocked('labs')) return false;
      }
      return !r.featureId || isFeatureHighlighted(r.featureId);
    });

    const mainRows: HubRowSpec[] = [];

    mainRows.push({
      id: 'settings',
      iconName: 'sliders',
      tone: 'neutral',
      route: 'settings',
      rowClass: 'ios-hub-row-settings',
      title: t('settings.title', undefined, 'Settings & Backup'),
      subtitle: t('hub.me_settings_desc', undefined, 'Level, audio, reminders & backup'),
    });

    const railHtml = visibleTools.length > 0 ? `
      <div class="ios-quick-rail" role="region" aria-label="${t('hub.me_tools_sheet_title', undefined, 'Tools & Progress')}">
        ${visibleTools.map(r => `
          <button type="button" class="ios-rail-tile" data-rail-id="${r.id}">
            <span class="ios-row-icon is-tone-${r.tone || 'indigo'}" aria-hidden="true">${icon(r.iconName, 17, { variant: 'duotone', strokeWidth: 1.85 })}</span>
            <span class="ios-rail-title">${r.title}</span>
          </button>
        `).join('')}
      </div>
    ` : '';

    this.container.innerHTML = `
      <header class="ios-hub-header">
        <div class="ios-hub-title-row">
          <h1 class="ios-hub-title">${t('nav.profile', undefined, 'Profile')}</h1>
          ${renderHubHeaderActions()}
        </div>
      </header>
      <button type="button" class="ios-profile-hero" aria-label="${t('nav.rpg_progression', undefined, 'Level & Quests')}">
        <div class="ios-profile-badge">${cefr}</div>
        <div class="ios-profile-meta">
          <div class="ios-profile-rank">${t('hub.daily_goal_progress', { xp: state.xpToday || 0, goal: getDailyGoalXp() }, `Today: ${state.xpToday || 0} / ${getDailyGoalXp()} XP`)}</div>
          <div class="ios-profile-sub">${t('nav.rpg_progression', undefined, 'Level & Quests')}</div>
        </div>
        <span class="ios-row-chev" aria-hidden="true">${icon('chevronRight', 16)}</span>
      </button>
      <button type="button" class="ui-primary-cta me-primary-cta">
        ${icon('compass', 18)}
        <span>${t('hub.me_radar_title', undefined, 'Quick Skill Check')}</span>
      </button>
      ${railHtml}
    `;

    const railEl = this.container.querySelector('.ios-quick-rail') as HTMLElement | null;
    if (railEl) {
      ScrollAffordance.attach(railEl);
      const toolMap = new Map(visibleTools.map(r => [r.id, r]));
      railEl.querySelectorAll<HTMLElement>('.ios-rail-tile').forEach((tile) => {
        tile.addEventListener('click', () => {
          const spec = toolMap.get(tile.dataset.railId || '');
          if (spec) this.handleRowActivate(spec);
        });
      });
    }

    bindHubMenuAction(this.container, this.onNavigate);
    this.container.querySelector('.ios-profile-hero')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      ProgressionModal.open();
    });

    this.container.querySelector('.me-primary-cta')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      MultiSkillQuizModal.open('quiz');
    });

    this.container.appendChild(
      renderGroupedSection(t('hub.me_prefs_kicker', undefined, 'Preferences'), mainRows, this.handleRowActivate)
    );

    return this.container;
  }
}
