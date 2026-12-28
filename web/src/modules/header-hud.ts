import { onPhoneModelChange } from '../core/model-link';
import { I18n, t } from '../core/i18n';
import { AcousticHaptics } from '../core/acoustic-haptics';
import { Cefr, CEFR_ORDER, CEFR_LABELS } from '../core/cefr';
import { icon } from '../utils/icons';
import { getParentHub, HubTabId, isHub, isHubUnlocked, RouteId } from '../core/router';
import { ProfileSyncEngine } from '../core/profile-sync-engine';
import { StorageManager } from '../utils/storage';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { ProgressionEngine } from '../core/progression-engine';
import { ZenMode } from '../core/zen-mode';
import { MultiSkillQuizModal } from './multi-skill-quiz-modal';
import { PlacementQuiz } from './placement-quiz';
import { ambientMusicEngine, AmbientMusicMode } from '../core/ambient-music-engine';
import { HapticEngine } from '../core/haptic-engine';
import { CognitiveScaffoldingEngine } from '../core/cognitive-scaffolding-mode';
import { isPackUnlocked } from '../core/progressive-guide';
import { backStack } from '../core/back-stack';
import { SlideMenuDrawer } from './slide-menu-drawer';

export interface ContextualDockAction {
  id: string;
  label: string;
  iconHtml?: string;
  onClick: () => void;
  accent?: boolean;
}

export function getRouteName(route: string): string {
  return t(`nav.route_${route}`, undefined, ROUTE_NAMES[route] ?? route.toUpperCase());
}

const ROUTE_NAMES: Record<string, string> = {
  read: 'READING',
  write: 'WRITING',
  listen: 'LISTENING',
  speak: 'SPEAKING',
  vocab: 'VOCABULARY',
  colloc: 'COLLOCATIONS',
  grammar: 'GRAMMAR',
  tenses: '12 TENSES',
  habits: 'HABITS',
  singularity: 'SINGULARITY',
  mediate: 'MEDIATION',
  drills: 'DRILLS',
  escape: 'ESCAPE PATH',
  sounds: 'SOUNDS & ACCENTS',
  email: 'EMAIL BUILDER',
  tutor: 'MISS OWL',
  settings: 'SETTINGS',
  skills: 'SKILLS',
  words: 'WORDS & GRAMMAR',
  me: 'PROFILE & PROGRESS'
};

type BnavTab = 'today' | Exclude<HubTabId, 'tree'>;

function resolveTab(route: RouteId): BnavTab {
  if (route === 'tree' || route === 'singularity') return 'today';
  if (isHub(route)) return isHubUnlocked(route) ? route : 'today';
  const parent = getParentHub(route);
  return parent && parent !== 'tree' ? parent : 'today';
}

export class HeaderHUD {
  private element: HTMLElement;
  private currentRoute: string = 'tree';
  private currentTheme: 'dark' | 'light' = 'dark';
  private paintedIndex: number | null = null;
  private settleTimer: number | undefined;
  public onNavigate?: (route: RouteId) => void;
  public onNavigateToTree?: () => void;
  public onNavigateToBlitz?: () => void;
  public onNavigateToMediation?: () => void;
  public onNavigateToAnalytics?: () => void;
  public onNavigateToSettings?: () => void;
  private static instance: HeaderHUD | null = null;
  private contextualActions: ContextualDockAction[] | null = null;
  private navResize: ResizeObserver | null = null;

  public static getInstance(): HeaderHUD | null {
    return HeaderHUD.instance;
  }

  public static openSettingsModal(): void {
    const inst = HeaderHUD.instance;
    if (inst?.onNavigate) {
      inst.onNavigate('settings');
    } else if (inst?.onNavigateToSettings) {
      inst.onNavigateToSettings();
    } else if (typeof window !== 'undefined') {
      window.location.hash = '#settings';
    }
  }

  constructor() {
    HeaderHUD.instance = this;
    this.element = document.createElement('header');
    this.element.className = 'hud-header interactive';

    // Initialize theme from storage or default to dark (game HUD aesthetic)
    const savedTheme = localStorage.getItem('eng_theme');
    if (savedTheme === 'light' || savedTheme === 'dark') {
      this.currentTheme = savedTheme;
    } else {
      this.currentTheme = 'dark';
    }
    document.documentElement.setAttribute('data-theme', this.currentTheme);
    CognitiveScaffoldingEngine.init();

    this.render();
    window.addEventListener('learner-level-change', () => this.render());
    window.addEventListener('time-budget-change', () => this.render());
    window.addEventListener('target-exam-date-change', () => this.render());
    window.addEventListener('target-band-change', () => this.render());
    I18n.onLocaleChange(() => this.render());

    // Live update trigger pill when XP or Level changes
    ProgressionEngine.onProgressUpdate((progState) => {
      const pill = this.element.querySelector('.btn-progression-pill');
      if (pill) {
        pill.innerHTML = `${icon('zap', 12)} ${t('nav.level', undefined, 'LVL')} ${progState.level}<span class="btn-label"> • ${progState.xp} XP</span>`;
      }
      const streakEl = this.element.querySelector('.telemetry-streak');
      if (streakEl) {
        streakEl.innerHTML = `${icon('flame')} ${progState.streak} ${t('nav.days', undefined, 'DAYS')}`;
      }
      const streakPill = this.element.querySelector('.btn-streak-pill');
      if (streakPill) {
        streakPill.innerHTML = `${icon('flame', 13)} ${t('widget.compact_streak', { count: progState.streak })}`;
        streakPill.setAttribute('title', `${t('nav.daily_streak', undefined, 'Daily Streak')}: ${progState.streak} ${t('nav.days_lower', undefined, 'days')}. ${t('nav.view_workout', undefined, 'Click to view Daily Workout on Constellation Tree')}`);
        streakPill.setAttribute('aria-label', `${t('nav.daily_streak', undefined, 'Daily Streak')}: ${progState.streak} ${t('nav.days_lower', undefined, 'days')}`);
      }
    });

    // Live update Zen button state when toggled via hotkey Z or elsewhere
    ZenMode.onChange((active) => {
      this.updateZenButtonState(active);
    });

    onPhoneModelChange(type => { if (type === 'done') this.render(); });
    window.addEventListener('eng:guide-changed', () => {
      this.paintedIndex = null;
      if (!this.contextualActions || this.contextualActions.length === 0) {
        this.render();
      }
    });

    // Bound once in constructor to avoid leaking duplicate listeners across re-renders
    window.addEventListener('ambient-music-mode-change', (e: Event) => {
      const mode = (e as CustomEvent<{ mode?: any }>).detail?.mode || ambientMusicEngine.getMode();
      this.updateAmbientButtonState(mode);
    });
  }

  public getElement(): HTMLElement {
    return this.element;
  }

  public render(): void {
    const isMuted = AudioSynthesizer.isMute();
    const tab = resolveTab(this.currentRoute as RouteId);
    const showBrandHeader =
      this.currentRoute === 'tree' ||
      this.currentRoute === 'singularity';
    this.element.classList.toggle('hud-header--subview', !showBrandHeader);
    const showWords = isPackUnlocked('words');
    const showTutor = isHubUnlocked('tutor');
    const showSkills = isPackUnlocked('skills') || isPackUnlocked('labs');

    this.element.innerHTML = `
      <div class="hud-brand" style="display: flex; align-items: center; gap: 8px;">
        <span class="hud-brand-title" style="font-size: var(--font-h1, 28px); font-weight: 700; letter-spacing: -0.01em; display: inline-flex; align-items: center; gap: 8px;">
          <span class="hud-brand-full">${t('nav.brand_mastery', undefined, 'ENGLISH SINGULARITY')}</span>
          <span class="hud-brand-compact">${t('nav.brand_short', undefined, 'Singularity')}</span>
        </span>
      </div>

      <nav class="hud-desktop-nav" aria-label="${t('nav.primary_nav_aria', undefined, 'Primary Navigation')}">
        <button type="button" class="hud-nav-tab ${tab === 'today' ? 'is-active' : ''}" data-route="tree">
          ${icon('calendar', 16, { variant: tab === 'today' ? 'solid' : 'outline' })} <span>${t('nav.today', undefined, 'Today')}</span>
        </button>
        ${showSkills ? `
        <button type="button" class="hud-nav-tab ${tab === 'skills' ? 'is-active' : ''}" data-route="skills">
          ${icon('book', 16, { variant: tab === 'skills' ? 'solid' : 'outline' })} <span>${t('nav.skills', undefined, 'Skills')}</span>
        </button>
        ` : ''}
        ${showTutor ? `
        <button type="button" class="hud-nav-tab ${tab === 'tutor' ? 'is-active' : ''}" data-route="tutor">
          ${icon('owl', 16)} <span>${t('tutor.name', undefined, 'Miss Owl')}</span>
        </button>
        ` : ''}
        ${showWords ? `
        <button type="button" class="hud-nav-tab ${tab === 'words' ? 'is-active' : ''}" data-route="words">
          ${icon('layers', 16, { variant: tab === 'words' ? 'solid' : 'outline' })} <span>${t('nav.words', undefined, 'Words')}</span>
        </button>
        ` : ''}
        <button type="button" class="hud-nav-tab ${tab === 'me' ? 'is-active' : ''}" data-route="me">
          ${icon('user', 16, { variant: tab === 'me' ? 'solid' : 'outline' })} <span>${t('nav.me', undefined, 'Me')}</span>
        </button>
      </nav>

      <div class="hud-actions header-actions">
        <button class="hud-btn btn-zen-toggle ${ZenMode.isZen() ? 'active' : ''}" title="${t('nav.zen_immersion_mode', undefined, 'Toggle Zen Immersion Mode (Hotkey: Z)')}" aria-label="${t('nav.zen_immersion_mode', undefined, 'Toggle Zen Immersion Mode')}" aria-pressed="${ZenMode.isZen()}">${HeaderHUD.zenLabel(ZenMode.isZen())}</button>
        <button class="hud-btn btn-theme-toggle" title="${t('nav.theme_toggle', undefined, 'Toggle Theme (Dark / Light)')}" aria-label="${t('nav.theme_toggle', undefined, 'Toggle Theme')}">${this.themeLabel()}</button>
        <button class="hud-btn btn-locale-toggle" title="${t('settings.language', undefined, 'Language')} [${I18n.getLocale() === 'en' ? 'EN' : 'VI'}]" aria-label="${t('settings.language', undefined, 'Toggle Language')}: ${I18n.getLocale() === 'en' ? 'Tiếng Việt' : 'English'}">
          ${icon('globe', 12)}<span class="btn-label"> ${I18n.getLocale() === 'en' ? 'VI' : 'EN'}</span>
        </button>
        <button class="hud-btn btn-sound-toggle" title="${t('nav.audio_mute', undefined, 'Toggle audio mute')}" aria-label="${t('nav.audio_mute', undefined, 'Toggle audio mute')}" aria-pressed="${isMuted}">${HeaderHUD.soundLabel(isMuted)}</button>
        <button class="hud-btn btn-settings" title="${t('nav.settings_data_management', undefined, 'Settings & Data Management')}" aria-label="${t('nav.settings_data_management', undefined, 'Settings')}">${icon('settings')}<span class="btn-label"> ${t('settings.title', undefined, 'Settings')}</span></button>
        <button type="button" class="hud-btn btn-hud-drawer-menu" aria-label="${t('nav.open_menu', undefined, 'Open menu')}" title="${t('nav.open_menu', undefined, 'Open menu')}">${icon('menu', 18)}</button>
      </div>

      <nav class="hud-bottom-nav" aria-label="${t('nav.mobile_menu', undefined, 'Mobile Bottom Navigation')}">
        <button class="bnav-btn bnav-tree ${tab === 'today' ? 'is-active btn-route-active' : ''}" data-route="tree" aria-label="${t('nav.today', undefined, 'Today')}" title="${t('nav.today', undefined, 'Today')}">
          <span class="bnav-icon">${icon('calendar', 20, { variant: tab === 'today' ? 'solid' : 'outline' })}</span>
          <span class="bnav-label">${t('nav.today', undefined, 'Today')}</span>
        </button>
        ${showSkills ? `
        <button class="bnav-btn bnav-skills ${tab === 'skills' ? 'is-active btn-route-active' : ''}" data-route="skills" aria-label="${t('nav.skills', undefined, 'Skills')}" title="${t('nav.skills', undefined, 'Skills')}">
          <span class="bnav-icon">${icon('book', 20, { variant: tab === 'skills' ? 'solid' : 'outline' })}</span>
          <span class="bnav-label">${t('nav.skills', undefined, 'Skills')}</span>
        </button>
        ` : ''}
        ${showTutor ? `
        <button class="bnav-btn bnav-tutor ${tab === 'tutor' ? 'is-active btn-route-active' : ''}" data-route="tutor" aria-label="${t('tutor.name', undefined, 'Miss Owl')}" title="${t('tutor.name', undefined, 'Miss Owl')}">
          <span class="bnav-icon">${icon('owl', 20)}</span>
          <span class="bnav-label">${t('tutor.name', undefined, 'Miss Owl')}</span>
        </button>
        ` : ''}
        ${showWords ? `
        <button class="bnav-btn bnav-words ${tab === 'words' ? 'is-active btn-route-active' : ''}" data-route="words" aria-label="${t('nav.words', undefined, 'Words')}" title="${t('nav.words', undefined, 'Words')}">
          <span class="bnav-icon">${icon('layers', 20, { variant: tab === 'words' ? 'solid' : 'outline' })}</span>
          <span class="bnav-label">${t('nav.words', undefined, 'Words')}</span>
        </button>
        ` : ''}
        <button class="bnav-btn bnav-me ${tab === 'me' ? 'is-active btn-route-active' : ''}" data-route="me" aria-label="${t('nav.me', undefined, 'Me')}" title="${t('nav.me', undefined, 'Me')}">
          <span class="bnav-icon">${icon('user', 20, { variant: tab === 'me' ? 'solid' : 'outline' })}</span>
          <span class="bnav-label">${t('nav.me', undefined, 'Me')}</span>
        </button>
      </nav>
    `;

    this.bindEvents();
    if (this.contextualActions && this.contextualActions.length > 0) {
      this.renderContextualDockElements();
    } else {
      this.syncBnavPaint();
    }
    this.trackNavHeight();
  }

  /** Large system text makes the bottom bar taller; screens must keep clear of its real height. */
  private trackNavHeight(): void {
    if (typeof ResizeObserver === 'undefined') return;
    const nav = this.element.querySelector<HTMLElement>('.hud-bottom-nav');
    if (!nav) return;
    this.navResize?.disconnect();
    this.navResize = new ResizeObserver(() => {
      const root = document.documentElement.style;
      const safeArea = parseFloat(getComputedStyle(nav).paddingBottom) || 0;
      const height = Math.ceil(nav.offsetHeight - safeArea);
      if (height > 58) {
        root.setProperty('--bottom-nav-height', `${height}px`);
        root.setProperty('--safe-bottom-dock', `${height + 28}px`);
      } else {
        root.removeProperty('--bottom-nav-height');
        root.removeProperty('--safe-bottom-dock');
      }
    });
    this.navResize.observe(nav);
  }

  public static setContextualDock(actions: ContextualDockAction[] | null): void {
    if (this.instance) {
      this.instance.setContextualDock(actions);
    }
  }

  public static closeActiveOverlay(): void {
    document.getElementById('mobile-nav-sheet')?.remove();
    document.getElementById('profile-status-dialog')?.remove();
    document.getElementById('profile-transfer-modal')?.remove();
    document.getElementById('settings-dialog')?.remove();
    document.getElementById('hud-confirm-dialog')?.remove();
  }

  public setContextualDock(actions: ContextualDockAction[] | null): void {
    this.contextualActions = actions;
    const nav = this.element.querySelector<HTMLElement>('.hud-bottom-nav');
    if (!nav) return;

    if (!actions || actions.length === 0) {
      nav.classList.remove('is-contextual');
      this.render();
    } else {
      this.renderContextualDockElements();
    }
  }

  private renderContextualDockElements(): void {
    const nav = this.element.querySelector<HTMLElement>('.hud-bottom-nav');
    if (!nav || !this.contextualActions || this.contextualActions.length === 0) return;

    nav.classList.add('is-contextual');
    nav.innerHTML = `
      <button class="bnav-btn bnav-done" aria-label="${t('common.done', undefined, 'Exit drill and return')}" title="${t('common.done', undefined, 'Done / Back')}">
        <span class="bnav-icon">✕</span>
        <span class="bnav-label">${t('common.done', undefined, 'Done')}</span>
      </button>
      ${this.contextualActions.map(act => `
        <button class="bnav-btn bnav-context-act ${act.accent ? 'is-accent' : ''}" data-act-id="${act.id}" aria-label="${act.label}">
          <span class="bnav-icon">${act.iconHtml || '☆'}</span>
          <span class="bnav-label">${act.label}</span>
        </button>
      `).join('')}
    `;

    nav.querySelector('.bnav-done')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      HapticEngine.trigger('light');
      this.setContextualDock(null);
      if (this.onNavigateToTree) {
        this.onNavigateToTree();
      } else {
        window.location.hash = '#tree';
      }
    });

    this.contextualActions.forEach(act => {
      nav.querySelector(`[data-act-id="${act.id}"]`)?.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        HapticEngine.trigger('light');
        act.onClick();
      });
    });
  }

  // Tab label sweep: the tapped label fills from grey to app color in the direction of travel,
  // and the previous label drains the same way. A re-render replays from the last stop.
  private paintBnav(btn: HTMLElement): void {
    const nav = btn.closest<HTMLElement>('.hud-bottom-nav');
    if (!nav) return;
    const btns = Array.from(nav.querySelectorAll<HTMLElement>('.bnav-btn'));
    const next = btns.indexOf(btn);
    const prevIdx = this.paintedIndex;
    if (prevIdx !== null && prevIdx !== next && btns[prevIdx]) {
      const prev = btns[prevIdx];
      nav.dataset.sweep = next > prevIdx ? 'ltr' : 'rtl';
      prev.classList.add('is-painted');
      void nav.offsetWidth;
      prev.classList.remove('is-painted');
      prev.classList.add('is-leaving');
      window.setTimeout(() => prev.classList.remove('is-leaving'), 460);
    }
    btn.classList.add('is-painted');
    // Settle only after the sweep: a route re-render inside that window still sweeps from the old tab
    window.clearTimeout(this.settleTimer);
    this.settleTimer = window.setTimeout(() => { this.paintedIndex = next; }, 460);
  }

  private syncBnavPaint(): void {
    this.element.querySelectorAll<HTMLElement>('.bnav-label').forEach((label) => {
      label.dataset.text = label.textContent ?? '';
    });
    const active = this.element.querySelector<HTMLElement>('.bnav-btn.is-active');
    if (active) {
      this.paintBnav(active);
      return;
    }
    const nav = this.element.querySelector<HTMLElement>('.hud-bottom-nav');
    const stop = nav?.querySelectorAll<HTMLElement>('.bnav-btn')[this.paintedIndex ?? -1];
    if (stop) this.paintBnav(stop);
  }

  private themeLabel(): string {
    return this.currentTheme === 'dark' ? `${icon('sun')}<span class="btn-label"> ${t('settings.light', undefined, 'Light')}</span>` : `${icon('moon')}<span class="btn-label"> ${t('settings.dark', undefined, 'Dark')}</span>`;
  }

  private static soundLabel(muted: boolean): string {
    return muted ? `${icon('mute')}<span class="btn-label"> ${t('nav.muted', undefined, 'Muted')}</span>` : `${icon('volume')}<span class="btn-label"> ${t('settings.sound_music', undefined, 'Sound')}</span>`;
  }

  private static zenLabel(active: boolean): string {
    return `${icon('eye', 12)}<span class="btn-label"> ${t('nav.zen_badge', undefined, 'ZEN')}</span>${active ? '<span class="zen-dot" style="color: var(--accent-gold); margin-left: 2px;">●</span>' : ''}`;
  }

  private static ambientLabel(mode: AmbientMusicMode): string {
    switch (mode) {
      case 'calm-chords': return t('ambient.chords', undefined, 'Chords');
      case 'celestial-void': return t('ambient.void', undefined, 'Void');
      case 'zen-drone': return t('ambient.zen', undefined, 'Zen');
      case 'alpha-baroque': return t('ambient.baroque', undefined, 'Baroque Flow');
      case 'lofi-study': return t('ambient.lofi', undefined, 'Lo-Fi Study');
      case 'gamma-focus': return t('ambient.gamma', undefined, 'Gamma 40Hz');
      case 'rain-piano': return t('ambient.rain', undefined, 'Rain & Piano');
      case 'binaural-theta': return t('ambient.theta', undefined, 'Theta 6Hz');
      case 'synthwave-drive': return t('ambient.synthwave', undefined, 'Synth Sprint');
      default: return t('ambient.music', undefined, 'Music');
    }
  }

  private updateAmbientButtonState(mode: AmbientMusicMode): void {
    const musicBtn = this.element.querySelector('.btn-ambient-music') as HTMLButtonElement | null;
    if (musicBtn) {
      const playing = ambientMusicEngine.isPlaying();
      musicBtn.classList.toggle('active', playing);
      musicBtn.title = `${t('nav.ambient_music', undefined, 'Ambient Music')}: ${mode}`;
      musicBtn.setAttribute('aria-label', `${t('nav.ambient_music', undefined, 'Ambient Music')}: ${mode}`);
      musicBtn.innerHTML = `${icon('music', 12)}<span class="btn-label"> ${HeaderHUD.ambientLabel(mode)}</span>`;
    }
  }

  private updateZenButtonState(active: boolean): void {
    const zenBtn = this.element.querySelector('.btn-zen-toggle') as HTMLButtonElement | null;
    if (zenBtn) {
      zenBtn.classList.toggle('active', active);
      zenBtn.setAttribute('aria-pressed', String(active));
      zenBtn.innerHTML = HeaderHUD.zenLabel(active);
    }
  }

  private toggleTheme(): void {
    this.currentTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', this.currentTheme);
    localStorage.setItem('eng_theme', this.currentTheme);
    AudioSynthesizer.play('click');
    const themeBtn = this.element.querySelector('.btn-theme-toggle');
    if (themeBtn) {
      themeBtn.innerHTML = this.themeLabel();
    }
  }

  private bindEvents(): void {
    const navigateTo = (route: RouteId) => {
      AudioSynthesizer.play('click');
      if (this.onNavigate) {
        this.onNavigate(route);
      } else {
        window.location.hash = `#${route}`;
      }
    };

    this.element.querySelector('.btn-level')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.openLevelPicker();
    });

    this.element.querySelector('.btn-zen-toggle')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      ZenMode.toggle();
    });

    this.element.querySelector('.btn-theme-toggle')?.addEventListener('click', () => {
      this.toggleTheme();
    });

    this.element.querySelector('.btn-locale-toggle')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      AcousticHaptics.tap();
      HapticEngine.trigger('selection');
      I18n.toggleLocale();
    });

    const soundBtn = this.element.querySelector('.btn-sound-toggle') as HTMLButtonElement | null;
    soundBtn?.addEventListener('click', () => {
      const muted = AudioSynthesizer.toggleMute();
      AudioSynthesizer.play('click');
      if (soundBtn) {
        soundBtn.innerHTML = HeaderHUD.soundLabel(muted);
        soundBtn.setAttribute('aria-pressed', String(muted));
      }
    });

    this.element.querySelector('.btn-streak-pill')?.addEventListener('click', () => {
      navigateTo('tree');
      setTimeout(() => {
        const workoutBanner = document.querySelector('.workout-banner, .workout-panel, .daily-workout-card');
        if (workoutBanner) {
          workoutBanner.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 50);
    });

    this.element.querySelector('.btn-settings')?.addEventListener('click', () => {
      if (this.onNavigateToSettings) {
        AudioSynthesizer.play('click');
        this.onNavigateToSettings();
      } else {
        navigateTo('settings');
      }
    });

    this.element.querySelector('.btn-hud-drawer-menu')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      SlideMenuDrawer.open((route) => navigateTo(route));
    });

    this.element.querySelectorAll<HTMLElement>('.hud-nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        const route = btn.dataset.route as RouteId;
        if (route) navigateTo(route);
      });
    });

    this.element.querySelectorAll<HTMLElement>('.bnav-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const route = btn.dataset.route as RouteId;
        if (route) navigateTo(route);
      });
    });
  }

  private openLevelPicker(): void {
    document.getElementById('level-modal')?.remove();
    let selectedLevel: Cefr = StorageManager.getLearnerLevel();
    const current = selectedLevel;
    const opener = document.activeElement as HTMLElement | null;

    const modal = document.createElement('div');
    modal.id = 'level-modal';
    modal.className = 'completion-modal-overlay interactive';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', t('nav.change_level', undefined, 'Choose your level'));
    modal.innerHTML = `
      <div class="completion-receipt-card" style="max-width: 420px; width: 100%; max-height: calc(100dvh - 32px); box-sizing: border-box;">
        <div class="telemetry-label" style="margin-bottom: 8px;">${t('nav.change_level', undefined, 'YOUR LEVEL')}</div>
        <div class="modal-scroll-body">
          <div class="action-stack" style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; width: 100%;">
            <button class="hud-btn btn-open-placement-test" style="width: 100%; box-sizing: border-box; justify-content: center; padding: 10px 14px; font-weight: 700; color: var(--accent-cyan, #38bdf8); border-color: var(--accent-cyan, #38bdf8); white-space: normal; line-height: 1.3; text-align: center;">
              ${icon('compass', 16)}<span>${t('settings.reset_placement', undefined, 'Take 2-Min Placement Test')}</span>
            </button>
            <button class="hud-btn btn-open-skill-radar" style="width: 100%; box-sizing: border-box; justify-content: center; padding: 10px 14px; font-weight: 700; color: var(--accent-gold); border-color: var(--accent-gold); white-space: normal; line-height: 1.3; text-align: center;">
              ${icon('target', 16)}<span>${t('dossier.celestial_radar', undefined, 'Skill Radar Diagnostic')}</span>
            </button>
          </div>
          <div class="level-picker-grid" style="width: 100%; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 6px;">
            ${CEFR_ORDER.map(l => `
              <button class="hud-btn level-option ${l === current ? 'active' : ''}" data-level="${l}" aria-pressed="${l === current}" style="width: 100%; box-sizing: border-box; justify-content: flex-start; padding: 10px 12px; font-weight: 600; min-height: 48px; ${l === current ? 'background: var(--btn-active-bg) !important; color: var(--btn-active-fg) !important; border-color: var(--btn-active-border) !important; font-weight: 700;' : ''}">
                <span style="font-family: var(--font-mono); font-weight: 800; font-size: 13px; margin-right: 6px;">${l}</span>
                <span style="font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${t('cefr.desc.' + l, undefined, CEFR_LABELS[l])}</span>
              </button>
            `).join('')}
          </div>
        </div>
        <div class="apple-modal-footer" style="display: flex; flex-direction: row !important; gap: 10px; width: 100%;">
          <button type="button" class="apple-bottom-close-btn btn-modal-close" style="flex: 1 1 0; min-width: 0; width: auto !important;">${t('common.cancel', undefined, 'Cancel')}</button>
          <button type="button" class="hud-btn btn-modal-done" style="flex: 1; justify-content: center; min-height: 44px; font-weight: 700; border: none; background: var(--cta-bg); color: var(--cta-fg); border-radius: var(--radius-btn, 10px);">${t('common.done', undefined, 'Done')}</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const close = () => {
      backStack.remove('hud-level-modal');
      modal.remove();
      document.removeEventListener('keydown', onKey, true);
      opener?.focus();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    };
    document.addEventListener('keydown', onKey, true);
    backStack.push('hud-level-modal', () => {
      close();
      return true;
    });

    modal.querySelector('.btn-open-placement-test')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      close();
      PlacementQuiz.open();
    });

    modal.querySelector('.btn-open-skill-radar')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      close();
      MultiSkillQuizModal.open('radar');
    });

    const levelButtons = Array.from(modal.querySelectorAll<HTMLElement>('.level-option'));
    levelButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        selectedLevel = (btn.dataset.level as Cefr) || selectedLevel;
        levelButtons.forEach(b => {
          const isSel = b === btn;
          b.classList.toggle('active', isSel);
          b.setAttribute('aria-pressed', isSel ? 'true' : 'false');
          b.style.background = isSel ? 'var(--btn-active-bg)' : '';
          b.style.color = isSel ? 'var(--btn-active-fg)' : '';
          b.style.borderColor = isSel ? 'var(--btn-active-border)' : '';
          b.style.fontWeight = isSel ? '700' : '600';
        });
      });
    });
    modal.querySelector('.btn-modal-done')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      StorageManager.setLearnerLevel(selectedLevel);
      close();
      window.dispatchEvent(new CustomEvent('learner-level-change'));
    });
    modal.querySelector('.btn-modal-close')?.addEventListener('click', close);
    (modal.querySelector('.level-option.active') as HTMLElement | null)?.focus();
  }

  public static exportUnifiedProfile(silent = false): string {
    AudioSynthesizer.play('click');
    const report = (ok: boolean): void => {
      if (silent) return;
      HeaderHUD.showStatusDialog(ok ? {
        title: t('hud.profile_exported_title', undefined, 'PROFILE EXPORTED'),
        message: t('hud.profile_exported_msg', undefined, 'Backup saved. It holds your progress, notes and settings.'),
        type: 'success'
      } : {
        title: t('hud.profile_export_failed_title', undefined, 'BACKUP NOT SAVED'),
        message: t('hud.profile_export_failed_msg', undefined, 'No file was saved. Please try again.'),
        type: 'error'
      });
    };
    // Android answers after the learner picks a place to save, or cancels
    (window as any).__onBackupSaved = report;
    const jsonStr = StorageManager.exportUnifiedProfile(true);
    if (ProfileSyncEngine.lastExport !== 'native') report(ProfileSyncEngine.lastExport === 'download');
    return jsonStr;
  }

  public static async importUnifiedProfile(file: File): Promise<boolean> {
    const currentState = StorageManager.loadState();
    const hasActiveData = (
      (currentState.cardStates && Object.keys(currentState.cardStates).length > 0) ||
      currentState.totalCardsReviewed > 0 ||
      (currentState.streak && currentState.streak.currentStreak > 0)
    );

    if (hasActiveData) {
      const confirmed = await HeaderHUD.showConfirmDialog({
        title: t('hud.profile_import_confirm_title', undefined, 'IMPORT STUDENT PROFILE'),
        message: t('hud.profile_import_confirm_msg', undefined, 'Active student progress detected in local storage.\n\nImporting this profile will merge or overwrite your current progress.\n\nProceed?'),
        type: 'warning'
      });
      if (!confirmed) return false;
    }

    return new Promise<boolean>((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const raw = e.target?.result as string;
          const result = StorageManager.importUnifiedProfile(raw, 'overwrite');
          if (result && result.success) {
            AudioSynthesizer.play('level-up');
            const restored = result.itemsRestored;
            const details = restored
              ? t('hud.profile_import_details', {
                cards: restored.singularityCards,
                errors: restored.errorRecords
              }, `Restored: ${restored.singularityCards} SRS cards, ${restored.errorRecords} error patterns.`)
              : t('hud.profile_import_details_default', undefined, 'All profile and progress records restored.');
            HeaderHUD.showStatusDialog({
              title: t('hud.profile_import_success_title', undefined, 'PROFILE IMPORT SUCCESS'),
              message: t('hud.profile_import_success_msg', {
                version: result.detectedVersion || 5,
                details
              }, `Unified Student Profile successfully restored (Schema v${result.detectedVersion || 5}).\n${details}`),
              type: 'success',
              onConfirm: () => {
                window.location.reload();
              }
            });
            resolve(true);
          } else {
            AudioSynthesizer.play('alarm');
            HeaderHUD.showStatusDialog({
              title: t('hud.profile_import_failed_title', undefined, 'IMPORT FAILED'),
              message: t('hud.profile_import_failed_msg', undefined, 'Invalid profile data or unsupported schema version.'),
              type: 'error'
            });
            resolve(false);
          }
        } catch (err) {
          console.error('[HEADER_HUD] Profile import parse failed:', err);
          AudioSynthesizer.play('alarm');
          HeaderHUD.showStatusDialog({
            title: t('hud.profile_import_failed_title', undefined, 'IMPORT FAILED'),
            message: t('hud.profile_import_failed_msg', undefined, 'Invalid profile data or unsupported schema version.'),
            type: 'error'
          });
          resolve(false);
        }
      };
      reader.onerror = () => {
        AudioSynthesizer.play('alarm');
        HeaderHUD.showStatusDialog({
          title: t('hud.file_read_error_title', undefined, 'FILE READ ERROR'),
          message: t('hud.file_read_error_msg', undefined, 'Could not read that backup file. Check that it is a valid .json export and try again.'),
          type: 'error'
        });
        resolve(false);
      };
      reader.readAsText(file);
    });
  }

  public static showStatusDialog(options: {
    title: string;
    message: string;
    type?: 'success' | 'error' | 'info';
    onConfirm?: () => void;
  }): HTMLElement {
    document.getElementById('hud-status-dialog')?.remove();
    const type = options.type || 'info';
    const typeColor = type === 'success' ? 'var(--good, #22c55e)' : type === 'error' ? 'var(--urgent, #ef4444)' : 'var(--accent-gold, #f59e0b)';
    const typeIcon = type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ';

    const dialog = document.createElement('div');
    dialog.id = 'hud-status-dialog';
    dialog.className = 'completion-modal-overlay interactive hud-status-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', options.title);

    dialog.innerHTML = `
      <div class="completion-receipt-card" style="max-width: 440px; width: 100%; max-height: calc(100dvh - 32px); box-sizing: border-box; border-top: 3px solid ${typeColor};">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
          <span style="font-size: var(--font-h3); color: ${typeColor}; font-weight: 700;">${typeIcon}</span>
          <div class="telemetry-label" style="color: ${typeColor}; font-weight: 700;">${options.title}</div>
        </div>
        <div class="modal-scroll-body">
          <div style="font-size: var(--font-h4); line-height: 1.6; color: var(--ink-primary); margin-bottom: 8px; white-space: pre-line;">${options.message}</div>
        </div>
        <button class="hud-btn btn-status-confirm" style="width: 100%; justify-content: center; padding: 10px 0; margin-top: 12px; font-weight: 700; color: ${typeColor}; border: none; border-radius: var(--radius-btn, 10px);">
          ${t('common.ok', undefined, 'OK')}
        </button>
      </div>
    `;

    document.body.appendChild(dialog);

    const close = () => {
      backStack.remove('hud-status-dialog');
      dialog.remove();
      document.removeEventListener('keydown', onKey, true);
      if (options.onConfirm) options.onConfirm();
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    };
    document.addEventListener('keydown', onKey, true);
    backStack.push('hud-status-dialog', () => {
      close();
      return true;
    });

    dialog.querySelector('.btn-status-confirm')?.addEventListener('click', close);
    (dialog.querySelector('.btn-status-confirm') as HTMLElement | null)?.focus();

    return dialog;
  }

  public static showConfirmDialog(options: {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'warning' | 'danger' | 'info';
  }): Promise<boolean> {
    document.getElementById('hud-confirm-dialog')?.remove();
    return new Promise<boolean>((resolve) => {
      const type = options.type || 'warning';
      const typeColor = type === 'danger'
        ? 'var(--urgent, #ef4444)'
        : type === 'warning'
          ? 'var(--accent-gold, #f59e0b)'
          : 'var(--accent-cyan, #38bdf8)';
      const typeIcon = type === 'danger' ? '⚠️' : type === 'warning' ? '⚠️' : 'ℹ️';

      const isVi = I18n.getLocale() === 'vi';
      const confirmLabel = options.confirmText || (isVi ? 'Xác nhận' : 'Confirm');
      const cancelLabel = options.cancelText || (isVi ? 'Huỷ' : 'Cancel');

      const dialog = document.createElement('div');
      dialog.id = 'hud-confirm-dialog';
      dialog.className = 'completion-modal-overlay interactive hud-confirm-dialog';
      dialog.setAttribute('role', 'dialog');
      dialog.setAttribute('aria-modal', 'true');
      dialog.setAttribute('aria-label', options.title);

      dialog.innerHTML = `
        <div class="completion-receipt-card" style="max-width: 440px; width: 100%; max-height: calc(100dvh - 32px); box-sizing: border-box; border-top: 3px solid ${typeColor};">
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
            <span style="font-size: var(--font-h3); color: ${typeColor}; font-weight: 700;">${typeIcon}</span>
            <div class="telemetry-label" style="color: ${typeColor}; font-weight: 700;">${options.title}</div>
          </div>
          <div class="modal-scroll-body">
            <div style="font-size: var(--font-h4); line-height: 1.6; color: var(--ink-primary); margin-bottom: 8px; white-space: pre-line;">${options.message}</div>
          </div>
          <div class="action-stack" style="display: flex; flex-direction: column; gap: 12px; width: 100%; margin-top: 12px;">
            <button type="button" class="hud-btn btn-confirm-cancel apple-press" style="width: 100%; min-height: 46px; justify-content: center; padding: 12px; font-weight: 700; background: var(--cta-bg); color: var(--cta-fg); border: 1px solid var(--accent-gold, #f59e0b); border-radius: var(--radius-btn, 10px);">
              ${cancelLabel}
            </button>
            <button type="button" class="hud-btn btn-confirm-proceed apple-press" style="width: 100%; min-height: 46px; justify-content: center; padding: 12px; font-weight: 600; color: var(--urgent, #ef4444); border: none; border-radius: var(--radius-btn, 10px); background: rgba(239, 68, 68, 0.08);">
              ${confirmLabel}
            </button>
          </div>
        </div>
      `;

      document.body.appendChild(dialog);

      let finished = false;
      const finish = (result: boolean) => {
        if (finished) return;
        finished = true;
        backStack.remove('hud-confirm-dialog');
        document.removeEventListener('keydown', onKey, true);
        dialog.remove();
        resolve(result);
      };

      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopPropagation();
          finish(false);
        }
      };
      document.addEventListener('keydown', onKey, true);
      backStack.push('hud-confirm-dialog', () => {
        finish(false);
        return true;
      });

      dialog.querySelector('.btn-confirm-cancel')?.addEventListener('click', () => finish(false));
      dialog.querySelector('.btn-confirm-proceed')?.addEventListener('click', () => finish(true));
      (dialog.querySelector('.btn-confirm-cancel') as HTMLElement | null)?.focus();
    });
  }

  public updateTelemetry(routeName: string): void {
    this.currentRoute = routeName;
    if (routeName === 'tree' || routeName === 'singularity') {
      this.contextualActions = null;
    }
    this.render();
  }
}
