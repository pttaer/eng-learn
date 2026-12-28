import { PlacementQuiz } from './modules/placement-quiz';
import { OnboardingCheckin } from './modules/onboarding-checkin';
import { StarterLesson } from './modules/starter-lesson';
import { MultiSkillQuizModal } from './modules/multi-skill-quiz-modal';
import { icon } from './utils/icons';
import { illustration } from './utils/illustrations';
import { scoreMood } from './utils/owl';
import { AudioSynthesizer } from './core/audio-synthesizer';
import { AcousticHaptics } from './core/acoustic-haptics';
import { CursorTracker } from './core/cursor-tracker';
import { PerspectiveCanvas } from './core/perspective-canvas';
import { applyAppSkin } from './core/app-skin';
import { AccentThemeManager } from './core/accent-theme';
import { Router, RouteId, HubTabId, HUB_ORDER, getParentHub, isHub, isHubUnlocked } from './core/router';
import { backStack } from './core/back-stack';
import { MotionEngine } from './core/motion-engine';
import { SlashMotion } from './core/slash-motion';
import { HeaderHUD, getRouteName } from './modules/header-hud';
import { CornerCompass } from './modules/corner-compass';
import { SkillsHubView, WordsHubView, MeHubView, renderHubHeader, renderIosBackBar, addTitleAction } from './modules/ios-hubs';
import {
  GuideFeatureId,
  checkAndFormatTierUnlock,
  getPendingDiscoveryChoice,
  hasContextualTip,
  recordCompletedSession,
  renderContextualTip,
  unlockPack,
  type DiscoveryPackId,
} from './core/progressive-guide';
import { SkillTreeView } from './modules/skill-tree-view';
import { StorageManager } from './utils/storage';
import { adoptLegacyWordCards } from './core/saved-words';
import { escapeHtml } from './utils/html';
import { registerServiceWorker } from './core/pwa';
import { ParticleCanvas } from './core/particle-canvas';
import { SpotlightTour } from './core/spotlight-tour';
import { ProgressionEngine } from './core/progression-engine';
import { ProgressionModal } from './modules/progression-modal';
import { ZenMode } from './core/zen-mode';
import { LexiconDrawer } from './modules/lexicon-drawer';
import { FloatingNote } from './modules/floating-note';
import { initOwlDownloadPill } from './modules/owl-download-pill';
import { SerlGauntletEngine } from './core/serl-gauntlet-engine';
import { HapticEngine } from './core/haptic-engine';
import { CommuteAudioPlayer } from './core/commute-audio-player';
import { MistakeVault } from './core/mistake-vault';
import { CardTiltController, NebulaCanvas } from './core/perspective-canvas';
import { attachElasticScroll, attachTabSwipe } from './core/gesture-kit';
import { NotificationEngine } from './core/notification-engine';
import { UsageTracker } from './core/usage-tracker';
import { AmbientMusicEngine, ambientMusicEngine } from './core/ambient-music-engine';
import { ProfileSyncEngine } from './core/profile-sync-engine';
import { SpeechEvaluator } from './core/speech-evaluator';
import { ConstellationEngine } from './modules/constellation-engine';
import { ScrollAffordance } from './core/scroll-affordance';
import { syncAndroidWidget, WidgetBridge } from './core/widget-bridge';
import { I18n, t, LOCALE_EVENT } from './core/i18n';
import { FontManager } from './core/font-preset';
import { DOSSIERS, DOSSIER_ROUTES, DossierKey } from './core/route-manifest';
import { AdversaryRegistry } from './core/adversary/adversary-registry';
import { AmbushController } from './core/adversary/ambush-controller';
import { InterceptionModal } from './core/adversary/ui/interception-modal';
import { owlFollowsProgress } from './modules/owl-company-peek';

// Expose engines to window for automated headless testing & telemetry inspection
(window as any).AudioSynthesizer = AudioSynthesizer;
(window as any).AcousticHaptics = AcousticHaptics;
(window as any).HapticEngine = HapticEngine;
(window as any).CommuteAudioPlayer = CommuteAudioPlayer;
(window as any).MistakeVault = MistakeVault;
(window as any).MotionEngine = MotionEngine;
(window as any).ParticleCanvas = ParticleCanvas;
(window as any).SpotlightTour = SpotlightTour;
(window as any).ProgressionEngine = ProgressionEngine;
(window as any).ProgressionModal = ProgressionModal;
(window as any).ZenMode = ZenMode;
(window as any).LexiconDrawer = LexiconDrawer;
(window as any).FloatingNote = FloatingNote;
(window as any).SerlGauntletEngine = SerlGauntletEngine;
(window as any).MultiSkillQuizModal = MultiSkillQuizModal;
(window as any).PlacementQuiz = PlacementQuiz;
(window as any).StorageManager = StorageManager;
(window as any).AdversaryRegistry = AdversaryRegistry;
(window as any).AmbushController = AmbushController;
(window as any).InterceptionModal = InterceptionModal;
(window as any).HeaderHUD = HeaderHUD;
(window as any).ProfileSyncEngine = ProfileSyncEngine;
(window as any).SpeechEvaluator = SpeechEvaluator;
(window as any).ConstellationEngine = ConstellationEngine;
(window as any).CardTiltController = CardTiltController;
(window as any).NebulaCanvas = NebulaCanvas;
(window as any).NotificationEngine = NotificationEngine;
(window as any).AmbientMusicEngine = AmbientMusicEngine;
(window as any).ambientMusicEngine = ambientMusicEngine;
(window as any).WidgetBridge = WidgetBridge;
(window as any).I18n = I18n;
(window as any).t = t;

class App {
  private router: Router;
  private headerHud: HeaderHUD;
  private cornerCompass: CornerCompass;
  private perspectiveCanvas: PerspectiveCanvas;

  private skillTreeView: SkillTreeView;
  private skillsHubView: SkillsHubView;
  private wordsHubView: WordsHubView;
  private meHubView: MeHubView;
  /** Lazily created dossier instances (route manifest driven). */
  private dossiers = new Map<DossierKey, Promise<any>>();
  private loadedDossiers = new Map<DossierKey, any>();
  /** Incremented per route change; stale async loads bail out. */
  private navSeq = 0;

  private workspaceMount: HTMLElement;
  private activeDossierHandle: any = null;
  private lastHubIndex: number | null = null;

  constructor() {
    this.workspaceMount = document.getElementById('workspace-mount')!;
    attachElasticScroll(this.workspaceMount);
    attachTabSwipe(this.workspaceMount, {
      canSwipe: () => {
        const cur = this.router.getCurrentRoute();
        return isHub(cur) &&
          !(cur === 'tree' && this.skillTreeView.getViewMode() === '3d');
      },
      onNextTab: () => {
        const cur = this.router.getCurrentRoute() as HubTabId;
        const idx = HUB_ORDER.indexOf(cur);
        for (let i = idx + 1; i < HUB_ORDER.length; i++) {
          if (isHubUnlocked(HUB_ORDER[i])) {
            this.router.navigate(HUB_ORDER[i]);
            return;
          }
        }
      },
      onPrevTab: () => {
        const cur = this.router.getCurrentRoute() as HubTabId;
        const idx = HUB_ORDER.indexOf(cur);
        for (let i = idx - 1; i >= 0; i--) {
          if (isHubUnlocked(HUB_ORDER[i])) {
            this.router.navigate(HUB_ORDER[i]);
            return;
          }
        }
      },
    });

    // 0. Initialize theme & font preset
    const savedTheme = localStorage.getItem('eng_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    applyAppSkin();
    AccentThemeManager.init();
    FontManager.init();
    (window as any).FontManager = FontManager;
    if (localStorage.getItem('eng_motion') === 'reduce') document.documentElement.dataset.motion = 'reduce';

    // 1. Initialize Subsystems
    AudioSynthesizer.init();
    AmbientMusicEngine.init();
    AcousticHaptics.bindInteractiveElements(document);
    CursorTracker.init();
    ZenMode.init();
    adoptLegacyWordCards();
    LexiconDrawer.init();
    // An optional extra: it must never stop the app from opening
    try {
      FloatingNote.init();
    } catch (err) {
      console.error('[BOOT] Notes unavailable:', err);
    }
    try {
      initOwlDownloadPill();
    } catch (err) {
      console.error('[BOOT] Owl download pill unavailable:', err);
    }
    CardTiltController.init();

    // Global Micro-Interactions: Tactile audio & haptic feedback on button clicks
    document.addEventListener('click', (e) => {
      const target = (e.target as HTMLElement)?.closest('button, .hud-btn, .dock-btn, .compass-menu-item, .branch-summary-card');
      if (target) {
        AudioSynthesizer.play('click');
        HapticEngine.trigger('light');
      }
    }, { capture: true });

    const canvasEl = document.getElementById('canvas-2d') as HTMLCanvasElement;
    this.perspectiveCanvas = new PerspectiveCanvas(canvasEl);

    const nebulaBgEl = document.getElementById('nebula-bg-canvas') as HTMLCanvasElement | null;
    if (nebulaBgEl) {
      new NebulaCanvas(nebulaBgEl);
    }
    // Defer the collocations payload until the shell has painted
    const hydrateCanvas = () => import('./assets/data/collocations.json')
      .then(m => this.perspectiveCanvas.setCollocations((m as any).default ?? m))
      .catch(err => console.warn('[BOOT] Collocations hydrate failed:', err));
    if ('requestIdleCallback' in window) (window as any).requestIdleCallback(hydrateCanvas, { timeout: 2000 });
    else setTimeout(hydrateCanvas, 300);

    const confettiEl = document.getElementById('confettiCanvas') as HTMLCanvasElement;
    if (confettiEl) {
      ParticleCanvas.init(confettiEl);
    }

    // 2. Initialize HUD Components
    this.headerHud = new HeaderHUD();
    document.getElementById('hud-header-mount')?.appendChild(this.headerHud.getElement());

    this.cornerCompass = new CornerCompass();
    document.getElementById('compass-mount')?.appendChild(this.cornerCompass.getElement());
    (window as any).CornerCompass = this.cornerCompass;

    // 3. Initialize Study Dossiers & iOS Hubs
    this.skillTreeView = new SkillTreeView();
    this.skillsHubView = new SkillsHubView();
    this.wordsHubView = new WordsHubView();
    this.meHubView = new MeHubView();
    (window as any).__singularityApp = this;

    // 4. Initialize Router
    this.router = new Router();
    this.router.setBeforeNavigate(async (toRoute) => {
      if (this.activeDossierHandle && typeof this.activeDossierHandle.canDeactivate === 'function') {
        const allowed = await this.activeDossierHandle.canDeactivate(toRoute);
        if (!allowed) return false;
      }
      return true;
    });
    this.bindNavigation();
    this.bindKeyboardShortcuts();
    ScrollAffordance.initGlobalObserver();

    // 4.1 Initialize I18n DOM localization & listen for locale changes
    I18n.localizeDom(document.body);
    window.addEventListener(LOCALE_EVENT, () => {
      I18n.localizeDom(document.body);
      I18n.localizeDom(this.workspaceMount);
      const currentRoute = this.router.getCurrentRoute();
      if (currentRoute) {
        this.headerHud.updateTelemetry(currentRoute);
      }
    });

    // 5. Explicit deep-links (#placement/#mistakes) work both on startup and runtime hash changes
    const openDeepLinkModal = (hash: string): boolean => {
      if (hash === '#placement' || hash === '#quiz') {
        PlacementQuiz.open();
        return true;
      }
      if (hash === '#mistakes') {
        MistakeVault.open();
        return true;
      }
      return false;
    };

    window.addEventListener('hashchange', () => {
      openDeepLinkModal(window.location.hash.toLowerCase());
    });

    const initialHash = window.location.hash.toLowerCase();
    if (initialHash === '#placement' || initialHash === '#quiz' || initialHash === '#mistakes') {
      setTimeout(() => openDeepLinkModal(initialHash), 300);
    } else if (!StorageManager.isPlacementDone()) {
      setTimeout(() => OnboardingCheckin.open(() => this.openStarterLesson()), 300);
    } else if (StarterLesson.isPending() && (initialHash === '' || initialHash === '#tree')) {
      setTimeout(() => this.openStarterLesson(), 300);
    }
  }

  /** The first lesson starts straight after the check-in, so nobody has to find it on Today. */
  private openStarterLesson(): void {
    const backToToday = (): void => {
      window.dispatchEvent(new CustomEvent('learner-level-change'));
    };
    StarterLesson.open({
      level: StorageManager.getLearnerLevel() || 'A1',
      goal: StorageManager.getOnboardingProfile()?.goals[0] ?? 'vocab',
      onClose: backToToday,
      onTour: () => {
        backToToday();
        setTimeout(() => SpotlightTour.start(true), 300);
      },
    });
  }

  /** Lazily import + instantiate a dossier once; wires completion rewards from the manifest. */
  public getDossier(key: DossierKey): Promise<any> {
    let pending = this.dossiers.get(key);
    if (!pending) {
      const entry = DOSSIERS[key];
      pending = entry.load().then((DossierClass) => {
        const instance = new DossierClass();
        if (entry.windowName) (window as any)[entry.windowName] = DossierClass;
        if (entry.reward) {
          const r = entry.reward;
          instance[r.hook ?? 'onBatchComplete'] = (summary?: { accuracyPct?: number }) => {
            if (r.activity) ProgressionEngine.recordActivity(r.activity[0], r.activity[1]);
            if (r.xp) ProgressionEngine.addXP(r.xp);
            this.showCompletionReceipt(t(r.labelKey, undefined, r.fallback), summary);
          };
        }
        if (key === 'habits') {
          instance.onDayCompleted = (day: number) => {
            ProgressionEngine.addXP(100);
            this.showCompletionReceipt(t('completion.mission_day', { day }, `MISSION DAY ${day}`));
          };
        }
        this.loadedDossiers.set(key, instance);
        return instance;
      });
      // Failed chunk (e.g. offline PWA) must be retryable
      pending.catch(() => this.dossiers.delete(key));
      this.dossiers.set(key, pending);
    }
    return pending;
  }

  private renderRouteLoadError(route: RouteId): void {
    const box = document.createElement('div');
    box.className = 'route-load-error';
    box.setAttribute('role', 'alert');
    box.innerHTML = `
      <p class="route-load-error__msg">${t('nav.route_load_failed', undefined, 'This section could not be loaded. Check your connection and try again.')}</p>
      <button type="button" class="ios-unlock-milestone-btn route-load-error__retry">
        ${icon('rotateCcw', 15)} <span>${t('common.retry', undefined, 'Retry')}</span>
      </button>`;
    box.querySelector('button')?.addEventListener('click', () => this.handleRouteChange(route));
    this.workspaceMount.appendChild(box);
  }

  private bindNavigation(): void {
    // Skill Tree & Hubs navigation
    this.skillTreeView.onNavigate = (route) => {
      this.router.navigate(route);
    };
    this.skillTreeView.on3DModeChange = (active) => {
      this.perspectiveCanvas.setVisible(active);
      if (active) {
        this.workspaceMount.classList.remove('workspace-active');
      } else {
        this.workspaceMount.classList.add('workspace-active');
      }
    };
    this.skillsHubView.onNavigate = (route) => this.router.navigate(route);
    this.wordsHubView.onNavigate = (route) => this.router.navigate(route);
    this.meHubView.onNavigate = (route) => this.router.navigate(route);

    // Canvas & Urchin navigation
    this.perspectiveCanvas.onNavigate = (pillar) => {
      this.router.navigate(pillar as RouteId);
    };

    this.perspectiveCanvas.onAbsorptionStreak = () => {
      this.headerHud.updateTelemetry(this.router.getCurrentRoute());
    };

    // Keep CornerCompass suppressed in 4-tab iOS layout
    this.cornerCompass.setVisible(false);
    this.cornerCompass.onNavigate = (route) => {
      this.router.navigate(route as RouteId);
    };

    // Header navigation
    this.headerHud.onNavigate = (route) => {
      this.router.navigate(route);
    };
    this.headerHud.onNavigateToTree = () => {
      this.router.navigate('tree');
    };

    // Header Blitz navigation
    this.headerHud.onNavigateToBlitz = () => {
      this.router.navigate('blitz');
    };

    // Header Mediation navigation
    this.headerHud.onNavigateToMediation = () => {
      this.router.navigate('mediate');
    };

    // Header Analytics navigation
    this.headerHud.onNavigateToAnalytics = () => {
      this.router.navigate('analytics');
    };

    // Header Settings navigation
    this.headerHud.onNavigateToSettings = () => {
      this.router.navigate('settings');
    };

    // Route listener
    this.router.onRoute((route) => {
      this.handleRouteChange(route);
    });
  }

  private shownRoute: RouteId | null = null;

  private async handleRouteChange(route: RouteId): Promise<void> {
    const seq = ++this.navSeq;
    AudioSynthesizer.play('whoosh');
    MotionEngine.cancelAll();
    AudioSynthesizer.stopSpeech();
    AudioSynthesizer.stopFocusHum();
    AudioSynthesizer.playExamRoomAmbience(false);
    if (ZenMode.isActive()) {
      ZenMode.setZenMode(false);
    }
    PlacementQuiz.close();
    OnboardingCheckin.close();
    StarterLesson.close();
    MultiSkillQuizModal.closeActive();
    LexiconDrawer.close();
    MistakeVault.close();
    CommuteAudioPlayer.close();
    if (route !== 'tree') {
      SpotlightTour.close();
    }
    ParticleCanvas.clear();
    HeaderHUD.setContextualDock(null);

    // Clean up any stray modals or floating toasts attached to document.body
    document.querySelectorAll(
      '.completion-modal-overlay, .hud-modal-overlay, #skill-node-modal, #tour-welcome-toast, #hud-confirm-dialog, #hud-status-dialog, .ios-hub-help-overlay, .progression-modal-overlay, .mediation-exemplar-modal, .guide-tip-modal, .ui-sheet-backdrop, .cd-test-hub-overlay'
    ).forEach(el => el.remove());

    if (this.activeDossierHandle && typeof this.activeDossierHandle.teardown === 'function') {
      try {
        this.activeDossierHandle.teardown();
      } catch (err) {
        console.warn('[ROUTER] Active dossier teardown error:', err);
      }
    }
    backStack.clear();
    SpotlightTour.listenForBack();
    this.headerHud.updateTelemetry(route);
    const cutFrom = this.shownRoute;
    this.shownRoute = route;
    await SlashMotion.cut(cutFrom, route);
    // A newer navigation started while the blades were closing
    if (seq !== this.navSeq) return;
    this.workspaceMount.innerHTML = '';
    this.workspaceMount.classList.remove('tree-mode');
    this.workspaceMount.classList.remove('cockpit-mode');
    this.activeDossierHandle = null;

    window.scrollTo(0, 0);
    this.workspaceMount.scrollTop = 0;
    this.workspaceMount.scrollLeft = 0;

    // Suppress floating CornerCompass in favor of tab hubs + Back Bar
    this.cornerCompass.setVisible(false);
    this.perspectiveCanvas.setVisible(false);

    if (route === 'singularity') {
      this.workspaceMount.classList.add('tree-mode');
      const prev = this.router.getPreviousRoute();
      const backHub: HubTabId = isHub(prev) ? prev : 'tree';
      this.workspaceMount.appendChild(
        renderIosBackBar(backHub, getRouteName('singularity'), () => this.router.goBack())
      );
      this.skillTreeView.setViewMode('3d');
      this.workspaceMount.appendChild(this.skillTreeView.render());
      this.activeDossierHandle = this.skillTreeView;
      I18n.localizeDom(this.workspaceMount);
      ScrollAffordance.scan(this.workspaceMount);
      return;
    }

    this.workspaceMount.classList.add('workspace-active');

    const parentHub = getParentHub(route);
    const tipFeature = (route === 'escape' || route === 'sounds' || route === 'email' || route === 'drills' ||
      route === 'read' || route === 'write' || route === 'listen' || route === 'speak' ||
      route === 'mediate' || route === 'vocab' || route === 'colloc' || route === 'grammar' ||
      route === 'tenses' || route === 'blitz' || route === 'analytics' || route === 'habits')
      ? (route as GuideFeatureId)
      : null;

    if (parentHub) {
      const toggleTip = tipFeature && hasContextualTip(tipFeature)
        ? () => {
          const existing = document.querySelector('.ios-hub-help-overlay.ios-advisor-popup');
          if (existing) {
            existing.remove();
            return;
          }
          const popup = renderContextualTip(tipFeature, true);
          if (popup) {
            document.body.appendChild(popup);
          }
        }
        : undefined;
      const prevRoute = this.router.getPreviousRoute();
      const backHub: HubTabId = isHub(prevRoute) ? prevRoute : parentHub;
      this.workspaceMount.appendChild(
        renderIosBackBar(backHub, getRouteName(route), () => {
          // A screen with its own inner step (such as a lookup list) goes back one step first
          if (!this.activeDossierHandle?.handleBack?.()) this.router.goBack();
        }, toggleTip)
      );
    }

    if (tipFeature) {
      const tipPopup = renderContextualTip(tipFeature);
      if (tipPopup) document.body.appendChild(tipPopup);
    }

    const targetHubIdx = HUB_ORDER.indexOf(route as HubTabId);
    const slideClass = (targetHubIdx !== -1 && this.lastHubIndex !== null && targetHubIdx !== this.lastHubIndex)
      ? (targetHubIdx > this.lastHubIndex ? 'tab-enter-right' : 'tab-enter-left')
      : null;
    this.lastHubIndex = targetHubIdx !== -1 ? targetHubIdx : null;

    const mountHub = (el: HTMLElement) => {
      if (slideClass) {
        el.classList.remove('tab-enter-right', 'tab-enter-left');
        el.classList.add(slideClass);
        el.addEventListener('animationend', () => el.classList.remove('tab-enter-right', 'tab-enter-left'), { once: true });
      }
      this.workspaceMount.appendChild(el);
    };

    switch (route) {
      case 'tree':
        this.workspaceMount.classList.add('tree-mode');
        if (this.skillTreeView.getViewMode() === '3d') {
          this.skillTreeView.setViewMode(ConstellationEngine.isMobileViewport() ? 'deck' : 'map');
        }
        mountHub(this.skillTreeView.render());
        this.activeDossierHandle = this.skillTreeView;
        break;
      case 'skills':
        mountHub(this.skillsHubView.render());
        this.activeDossierHandle = this.skillsHubView;
        break;
      case 'words':
        mountHub(this.wordsHubView.render());
        this.activeDossierHandle = this.wordsHubView;
        break;
      case 'me':
        mountHub(this.meHubView.render());
        this.activeDossierHandle = this.meHubView;
        break;
      default: {
        const spec = DOSSIER_ROUTES[route];
        if (!spec) break;
        if (spec.mountClass) this.workspaceMount.classList.add(spec.mountClass);
        let instance: any;
        try {
          instance = await this.getDossier(spec.dossier);
        } catch (err) {
          if (seq !== this.navSeq) return;
          console.warn('[ROUTER] Route chunk failed to load:', route, err);
          this.renderRouteLoadError(route);
          break;
        }
        // A newer navigation started while this chunk was loading
        if (seq !== this.navSeq) return;
        spec.prepare?.(instance);
        if (route === 'tutor') mountHub(renderHubHeader(t('tutor.name', undefined, 'Miss Owl')));
        mountHub(instance.render());
        addTitleAction(this.workspaceMount.querySelector('.ios-back-bar'), instance.titleAction?.() ?? null);
        this.activeDossierHandle = instance;
        break;
      }
    }

    I18n.localizeDom(this.workspaceMount);
    ScrollAffordance.scan(this.workspaceMount);
    if (!SlashMotion.enter(this.workspaceMount)) MotionEngine.fadeSlideIn(this.workspaceMount, 'up');
  }

  private bindKeyboardShortcuts(): void {
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      // Tour and other overlays claim keys via preventDefault
      if (e.defaultPrevented) return;

      // Ignore standard shortcuts if typing inside an input/textarea, but permit exam hotkeys (Alt+N, Alt+P, Alt+F, Ctrl+Enter)
      const target = e.target as HTMLElement;
      const isInput = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (isInput) {
        if (e.key === 'Escape') target.blur();
        if (e.altKey || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
          if (this.activeDossierHandle && this.activeDossierHandle.handleGlobalKey) {
            const handled = this.activeDossierHandle.handleGlobalKey(e.key, e);
            if (handled) return;
          }
        }
        return;
      }

      // Space/Enter on a focused button or link activates it; never hijack it for card flips
      if ((e.key === ' ' || e.key === 'Enter') && target?.closest?.('button, a, summary, [role="button"]')) return;

      // Ctrl+K opens / focuses Collocations Vault instant search
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (this.router.getCurrentRoute() !== 'colloc') {
          this.router.navigate('colloc');
        }
        this.getDossier('colloc').then(d => setTimeout(() => d.focusSearch(), 50)).catch(() => {});
        return;
      }

      // Hotkey M navigates to Mediation Workbench (unless modifier key is pressed)
      if ((e.key === 'm' || e.key === 'M') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (this.router.getCurrentRoute() !== 'mediate') {
          AudioSynthesizer.play('click');
          this.router.navigate('mediate');
          return;
        }
      }

      // Forward shortcuts to active dossier
      if (this.activeDossierHandle && this.activeDossierHandle.handleGlobalKey) {
        const handled = this.activeDossierHandle.handleGlobalKey(e.key, e);
        if (handled && e.key === ' ') {
          e.preventDefault(); // Prevent page scroll on Space
        }
        if (handled) return;
      }

      // Unclaimed Escape returns to Constellation Tree
      if (e.key === 'Escape' && this.router.getCurrentRoute() !== 'tree') {
        AudioSynthesizer.play('click');
        this.router.navigate('tree');
      }
    });
  }

  private showCompletionReceipt(moduleName: string, meta?: { accuracyPct?: number }): void {
    AudioSynthesizer.play('celebration');
    recordCompletedSession();

    const state = StorageManager.loadState();
    const discoveryChoice = getPendingDiscoveryChoice(meta);
    const tierUnlock = discoveryChoice ? null : checkAndFormatTierUnlock();
    const modal = document.createElement('div');
    modal.className = 'completion-modal-overlay interactive';

    modal.innerHTML = `
      <div class="completion-receipt-card">
        <div class="modal-scroll-body">
          <div class="app-illustration-wrap" style="margin-bottom: var(--space-12, 12px);">
            ${illustration('completed', { size: 'card', mood: scoreMood(meta?.accuracyPct), ariaLabel: t('completion.directive_complete', undefined, 'SESSION COMPLETE') })}
          </div>
          <div class="telemetry-label" style="margin-bottom: 8px;">${StorageManager.getUserName() ? t('completion.directive_complete_named', { name: escapeHtml(StorageManager.getUserName().toUpperCase()) }, `GREAT JOB, ${escapeHtml(StorageManager.getUserName().toUpperCase())}!`) : t('completion.directive_complete', undefined, 'SESSION COMPLETE')}</div>
          <h2 style="font-family: var(--font-mono); font-size: var(--font-h2); font-weight: 700; margin-bottom: 16px;">
            ${moduleName}
          </h2>
          <div style="border-top: 1px solid var(--border-hairline); border-bottom: 1px solid var(--border-hairline); width: 100%; padding: 16px 0; margin-bottom: 16px; display: flex; justify-content: space-around;">
            <div>
              <div class="telemetry-label">${t('nav.daily_streak', undefined, 'STREAK')}</div>
              <div class="telemetry-value" style="font-size: var(--font-h3);">${ProgressionEngine.getState().streak}</div>
            </div>
            <div>
              <div class="telemetry-label">${t('completion.total_reviews', undefined, 'TOTAL REVIEWS')}</div>
              <div class="telemetry-value" style="font-size: var(--font-h3);">${state.totalCardsReviewed}</div>
            </div>
          </div>
          ${discoveryChoice ? `
            <div class="ios-discovery-choice-card">
              <div class="ios-discovery-choice-kicker">
                ${icon('compass', 14)} <span>${discoveryChoice.title}</span>
              </div>
              <p class="ios-discovery-choice-sub">${discoveryChoice.subtitle}</p>
              <div class="ios-discovery-pack-list">
                ${discoveryChoice.options.map(opt => `
                  <button type="button" class="ios-discovery-pack-btn" data-pack="${opt.id}" data-route="${opt.route}">
                    <span class="ios-discovery-pack-icon" aria-hidden="true">${icon(opt.iconName, 18)}</span>
                    <span class="ios-discovery-pack-copy">
                      <strong>${opt.title}</strong>
                      <span>${opt.desc}</span>
                    </span>
                    <span class="ios-discovery-pack-arrow" aria-hidden="true">${icon('arrowRight', 15)}</span>
                  </button>
                `).join('')}
              </div>
            </div>
          ` : tierUnlock ? `
            <div class="ios-unlock-milestone-card" style="width: 100%; background: var(--bg-surface, rgba(255,255,255,0.06)); border: 1px solid var(--accent-gold-soft, rgba(255,255,255,0.16)); border-radius: 14px; padding: 14px; margin-bottom: 16px; text-align: left;">
              <div style="display: flex; align-items: center; gap: 6px; font-size: var(--font-kicker); font-weight: 700; color: var(--accent-gold); margin-bottom: 4px;">
                ${icon('trophy', 14)} <span>${tierUnlock.title}</span>
              </div>
              <p style="font-size: var(--font-body-compact); line-height: 1.4; margin: 0 0 10px 0; color: var(--ink-secondary);">
                ${tierUnlock.label}
              </p>
              <button type="button" class="ios-unlock-milestone-btn" data-route="${tierUnlock.route}" style="width: 100%; justify-content: center;">
                ${icon('zap', 15)} <span>${tierUnlock.ctaLabel}</span> ${icon('arrowRight', 14)}
              </button>
            </div>
          ` : ''}
          <p style="font-size: var(--font-body-compact); line-height: 1.4; margin-bottom: 0;">
            ${t('completion.receipt_desc', undefined, 'Progress saved locally. Review intervals have been updated.')}
          </p>
        </div>
        <div class="apple-modal-footer">
          <button type="button" class="apple-bottom-close-btn btn-receipt-close">
            ${t('common.close', undefined, 'Close')}
          </button>
        </div>
      </div>
    `;

    const cleanup = () => {
      backStack.remove('completion-receipt-modal');
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('hashchange', cleanup);
      modal.remove();
    };

    const closeModal = () => {
      AudioSynthesizer.play('click');
      cleanup();
      // Mediation shows its feedback on the answer under this receipt: let the learner read it
      if (location.hash !== '#mediate') this.router.navigate('tree');
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    // A link or notification can change the screen underneath
    window.addEventListener('hashchange', cleanup);
    backStack.push('completion-receipt-modal', () => {
      closeModal();
      return true;
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });

    modal.querySelectorAll<HTMLButtonElement>('.ios-discovery-pack-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const packId = btn.dataset.pack as DiscoveryPackId | undefined;
        const route = btn.dataset.route as RouteId | undefined;
        if (!packId) return;
        AudioSynthesizer.play('click');
        unlockPack(packId);
        cleanup();
        if (route) this.router.navigate(route);
      });
    });

    modal.querySelector('.ios-unlock-milestone-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      cleanup();
      if (tierUnlock) this.router.navigate(tierUnlock.route);
    });

    const closeBtn = modal.querySelector('.btn-receipt-close');
    closeBtn?.addEventListener('click', closeModal);

    document.body.appendChild(modal);
    SlashMotion.finish(modal);
  }
}

// Bootstrap Application on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  (window as any).__showExitBackToast = () => {
    const existing = document.getElementById('es-exit-back-toast');
    existing?.remove();
    const toast = document.createElement('div');
    toast.id = 'es-exit-back-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.textContent = t('common.press_back_again_exit', undefined, 'Press back again to exit');
    toast.style.cssText = 'position:fixed;left:50%;bottom:calc(var(--safe-bottom-dock, 84px) + env(safe-area-inset-bottom, 0px) + 16px);transform:translateX(-50%);z-index:var(--z-toast, 2500);background:var(--surface-card, rgba(19,23,34,0.94));color:var(--ink-primary, #f1f5f9);border:1px solid var(--border-hairline, rgba(255,255,255,0.14));border-radius:9999px;padding:10px 18px;font-size:13px;font-weight:600;box-shadow:var(--shadow-ambient, 0 8px 24px rgba(0,0,0,0.35));pointer-events:none;white-space:nowrap;';
    document.body.appendChild(toast);
    window.setTimeout(() => toast.remove(), 1900);
  };
  (window as any).MotionEngine = MotionEngine;
  (window as any).__singularityApp = new App();
  document.getElementById('boot')?.remove();
  registerServiceWorker();
  NotificationEngine.schedulePeriodicCheck();
  UsageTracker.start();
  owlFollowsProgress();
  syncAndroidWidget();

  window.addEventListener('eng:daily-goal-reached', (e) => {
    const goal = (e as CustomEvent).detail?.goal;
    NotificationEngine.showToast(
      t('goal.reached_title', undefined, 'Daily goal reached'),
      t('goal.reached_body', { goal }, `You earned ${goal} XP today.`),
      null
    );
  });
  let warnedSaveFailed = false;
  window.addEventListener('eng:save-failed', () => {
    if (warnedSaveFailed) return;
    warnedSaveFailed = true;
    NotificationEngine.showToast(
      t('storage.full_title', undefined, 'Progress is not being saved'),
      t('storage.full_body', undefined, 'This phone is out of storage for the app. Export a backup in Settings, then free some space.'),
      '#settings'
    );
  });

  // Quick reflex check: only on a main tab with nothing else open, never over onboarding or a drill
  let interceptTries = 0;
  const tryIntercept = (): void => {
    try {
      const candidate = AmbushController.getCandidate();
      if (!candidate) return;
      const route = window.location.hash.replace('#', '') || 'tree';
      const busy = !StorageManager.isPlacementDone()
        || document.hidden
        || !['tree', 'skills', 'words', 'me'].includes(route)
        || !!document.querySelector('.first-run, .completion-modal-overlay, .mistake-vault-modal-overlay, .ui-sheet-backdrop, .tour-overlay, .ios-hub-help-overlay, .commute-player-overlay, .fb-menu-drawer-overlay, .lexicon-drawer.open, .lexicon-drawer.is-open')
        || FloatingNote.isOpen();
      if (!busy) InterceptionModal.launch(candidate);
      else if (++interceptTries < 10) setTimeout(tryIntercept, 15_000);
    } catch { }
  };
  setTimeout(tryIntercept, 3500);
});
