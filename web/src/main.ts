import { PlacementQuiz } from './modules/placement-quiz';
import { OnboardingCheckin } from './modules/onboarding-checkin';
import { MultiSkillQuizModal } from './modules/multi-skill-quiz-modal';
import { icon } from './utils/icons';
import { illustration } from './utils/illustrations';
import { AudioSynthesizer } from './core/audio-synthesizer';
import { AcousticHaptics } from './core/acoustic-haptics';
import { CursorTracker } from './core/cursor-tracker';
import { PerspectiveCanvas } from './core/perspective-canvas';
import { Router, RouteId, getParentHub } from './core/router';
import { backStack } from './core/back-stack';
import { MotionEngine } from './core/motion-engine';
import { HeaderHUD, getRouteName } from './modules/header-hud';
import { CornerCompass } from './modules/corner-compass';
import { SkillsHubView, WordsHubView, MeHubView, renderIosBackBar } from './modules/ios-hubs';
import {
  GuideFeatureId,
  checkAndFormatTierUnlock,
  hasContextualTip,
  renderContextualTip,
} from './core/progressive-guide';
import { SkillTreeView } from './modules/skill-tree-view';
import { ReadingDossier } from './modules/reading-dossier';
import { WritingDossier } from './modules/writing-dossier';
import { ListeningDossier } from './modules/listening-dossier';
import { SpeakingDossier } from './modules/speaking-dossier';
import { VocabularyDossier } from './modules/vocabulary-dossier';
import { CollocationsDossier } from './modules/collocations-dossier';
import { GrammarDossier } from './modules/grammar-dossier';
import { MissionLog } from './modules/mission-log';
import { StorageManager } from './utils/storage';
import { registerServiceWorker } from './core/pwa';
import { ParticleCanvas } from './core/particle-canvas';
import { SpotlightTour } from './core/spotlight-tour';
import { ProgressionEngine } from './core/progression-engine';
import { ProgressionModal } from './modules/progression-modal';
import { ZenMode } from './core/zen-mode';
import { LexiconDrawer } from './modules/lexicon-drawer';
import { FloatingNote } from './modules/floating-note';
import { BlitzDossier } from './modules/blitz-dossier';
import { MediationDossier } from './modules/mediation-dossier';
import { DrillsDossier } from './modules/drills-dossier';
import { AnalyticsDossier } from './modules/analytics-dossier';
import { ExamCockpitDossier } from './modules/exam-cockpit-dossier';
import { SettingsDossier } from './modules/settings-dossier';
import { SerlGauntletEngine } from './core/serl-gauntlet-engine';
import { HapticEngine } from './core/haptic-engine';
import { CommuteAudioPlayer } from './core/commute-audio-player';
import { MistakeVault } from './core/mistake-vault';
import { CardTiltController, NebulaCanvas } from './core/perspective-canvas';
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
import collocationsData from './assets/data/collocations.json';
import { AdversaryRegistry } from './core/adversary/adversary-registry';
import { AmbushController } from './core/adversary/ambush-controller';
import { InterceptionModal } from './core/adversary/ui/interception-modal';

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
(window as any).BlitzDossier = BlitzDossier;
(window as any).MediationDossier = MediationDossier;
(window as any).AnalyticsDossier = AnalyticsDossier;
(window as any).ExamCockpitDossier = ExamCockpitDossier;
(window as any).SettingsDossier = SettingsDossier;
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
  private readingDossier: ReadingDossier;
  private writingDossier: WritingDossier;
  private listeningDossier: ListeningDossier;
  private speakingDossier: SpeakingDossier;
  private vocabularyDossier: VocabularyDossier;
  private collocationsDossier: CollocationsDossier;
  private grammarDossier: GrammarDossier;
  private missionLog: MissionLog;
  private blitzDossier: BlitzDossier;
  private mediationDossier: MediationDossier;
  private drillsDossier: DrillsDossier;
  private analyticsDossier: AnalyticsDossier;
  private examCockpit: ExamCockpitDossier;
  private settingsDossier: SettingsDossier;

  private workspaceMount: HTMLElement;
  private activeDossierHandle: any = null;

  constructor() {
    this.workspaceMount = document.getElementById('workspace-mount')!;

    // 0. Initialize theme & font preset
    const savedTheme = localStorage.getItem('eng_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    FontManager.init();
    (window as any).FontManager = FontManager;
    if (localStorage.getItem('eng_motion') === 'reduce') document.documentElement.dataset.motion = 'reduce';

    // 1. Initialize Subsystems
    AudioSynthesizer.init();
    AmbientMusicEngine.init();
    AcousticHaptics.bindInteractiveElements(document);
    CursorTracker.init();
    ZenMode.init();
    LexiconDrawer.init();
    FloatingNote.init();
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
    this.perspectiveCanvas = new PerspectiveCanvas(canvasEl, collocationsData);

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
    this.readingDossier = new ReadingDossier();
    this.writingDossier = new WritingDossier();
    this.listeningDossier = new ListeningDossier();
    this.speakingDossier = new SpeakingDossier();
    this.vocabularyDossier = new VocabularyDossier();
    this.collocationsDossier = new CollocationsDossier();
    this.grammarDossier = new GrammarDossier();
    this.missionLog = new MissionLog();
    this.blitzDossier = new BlitzDossier();
    this.mediationDossier = new MediationDossier();
    this.drillsDossier = new DrillsDossier();
    this.analyticsDossier = new AnalyticsDossier();
    this.examCockpit = new ExamCockpitDossier();
    this.settingsDossier = new SettingsDossier();
    (window as any).__singularityApp = this;

    // Bind Completion Rituals
    this.examCockpit.onTestSubmitted = () => {
      ProgressionEngine.recordActivity('studio', 2);
      ProgressionEngine.addXP(150);
      this.showCompletionReceipt('IELTS // CD-EXAM SIMULATION SUBMITTED');
    };
    this.mediationDossier.onBatchComplete = () => {
      ProgressionEngine.recordActivity('studio', 1);
      ProgressionEngine.addXP(65);
      this.showCompletionReceipt('MEDIATE // CEFR SPLIT-SCREEN WORKBENCH COMPLETE');
    };
    this.blitzDossier.onBatchComplete = () => {
      this.showCompletionReceipt('BLITZ // 60-SECOND SPRINT COMPLETE');
    };
    this.readingDossier.onBatchComplete = () => {
      ProgressionEngine.recordActivity('reading', 1);
      ProgressionEngine.addXP(50);
      this.showCompletionReceipt('READ // INTENSIVE 4-PASS COMPLETE');
    };
    this.writingDossier.onBatchComplete = () => {
      ProgressionEngine.recordActivity('copywork', 1);
      ProgressionEngine.addXP(75);
      this.showCompletionReceipt('WRITE // FRANKLIN COPYWORK COMPLETE');
    };
    this.listeningDossier.onBatchComplete = () => {
      ProgressionEngine.recordActivity('studio', 1);
      ProgressionEngine.addXP(50);
      this.showCompletionReceipt('LISTEN // ACTIVE TRANSCRIPTION COMPLETE');
    };
    this.speakingDossier.onBatchComplete = () => {
      ProgressionEngine.recordActivity('studio', 1);
      ProgressionEngine.addXP(75);
      this.showCompletionReceipt('SPEAK // 4-3-2 DRILL COMPLETE');
    };
    this.vocabularyDossier.onBatchComplete = () => {
      ProgressionEngine.recordActivity('srs', 5);
      ProgressionEngine.addXP(50);
      this.showCompletionReceipt('VOCAB // ROGUELIKE RUN COMPLETE');
    };
    this.collocationsDossier.onBatchComplete = () => {
      ProgressionEngine.recordActivity('srs', 10);
      ProgressionEngine.addXP(50);
      this.showCompletionReceipt('COLLOC // 1,000 VAULT BATCH COMPLETE');
    };
    this.grammarDossier.onBatchComplete = () => {
      ProgressionEngine.recordActivity('studio', 1);
      ProgressionEngine.addXP(50);
      this.showCompletionReceipt('GRAMMAR // ADVANCED SYNTACTIC MATRIX COMPLETE');
    };
    this.missionLog.onDayCompleted = (day) => {
      ProgressionEngine.addXP(100);
      this.showCompletionReceipt(`MISSION DAY ${day}`);
    };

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

    // 5. Explicit deep-links (#placement/#mistakes) work on demand; first-run opens empathetic 3-step check-in
    const hasQuizHash = window.location.hash === '#placement' || window.location.hash === '#quiz';
    const hasMistakesHash = window.location.hash === '#mistakes';
    if (hasQuizHash) {
      setTimeout(() => PlacementQuiz.open(), 300);
    } else if (hasMistakesHash) {
      setTimeout(() => MistakeVault.open(), 300);
    } else if (!StorageManager.isPlacementDone()) {
      setTimeout(() => OnboardingCheckin.open(), 300);
    }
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

    // Header Cockpit navigation
    this.headerHud.onNavigateToCockpit = () => {
      this.router.navigate('cockpit');
    };

    // Header Settings navigation
    this.headerHud.onNavigateToSettings = () => {
      this.router.navigate('settings');
    };

    // Launch standalone IELTS app cleanly while respecting active dossier exit guard
    const openIeltsApp = async () => {
      const handle = this.activeDossierHandle;
      if (handle && typeof handle.canDeactivate === 'function' && !(await handle.canDeactivate('tree'))) return;
      const target = './' + 'ielts.html';
      window.location.assign(target);
    };
    this.headerHud.onOpenIelts = openIeltsApp;
    this.meHubView.onOpenIelts = openIeltsApp;

    this.headerHud.onLaunchExternalApp = (appId) => {
      if (appId === 'ielts') {
        const target = './' + appId + '.html';
        window.location.assign(target);
      }
    };

    // Route listener
    this.router.onRoute((route) => {
      this.handleRouteChange(route);
    });
  }

  private handleRouteChange(route: RouteId): void {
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
    document.querySelectorAll('.completion-modal-overlay, .hud-modal-overlay, #skill-node-modal, #tour-welcome-toast, #hud-confirm-dialog').forEach(el => el.remove());

    if (this.activeDossierHandle && typeof this.activeDossierHandle.teardown === 'function') {
      try {
        this.activeDossierHandle.teardown();
      } catch (err) {
        console.warn('[ROUTER] Active dossier teardown error:', err);
      }
    }
    backStack.clear();
    this.headerHud.updateTelemetry(route);
    this.workspaceMount.innerHTML = '';
    this.workspaceMount.classList.remove('tree-mode');
    this.workspaceMount.classList.remove('cockpit-mode');
    this.activeDossierHandle = null;

    window.scrollTo(0, 0);
    this.workspaceMount.scrollTop = 0;
    this.workspaceMount.scrollLeft = 0;

    // Suppress floating CornerCompass in favor of 4-tab iOS Hubs + Back Bar
    this.cornerCompass.setVisible(false);
    this.perspectiveCanvas.setVisible(false);

    if (route === 'singularity') {
      this.headerHud.updateTelemetry('tree');
      this.workspaceMount.classList.add('tree-mode');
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
      route === 'tenses' || route === 'blitz' || route === 'analytics' || route === 'habits' || route === 'cockpit')
      ? (route as GuideFeatureId)
      : null;

    if (parentHub && route !== 'cockpit') {
      const toggleTip = tipFeature && hasContextualTip(tipFeature)
        ? () => {
            const existing = this.workspaceMount.querySelector('.ios-advisor-tip');
            if (existing) {
              existing.remove();
              return;
            }
            const card = renderContextualTip(tipFeature, true);
            const backBarEl = this.workspaceMount.querySelector('.ios-back-bar');
            if (card && backBarEl) {
              backBarEl.after(card);
            }
          }
        : undefined;
      this.workspaceMount.appendChild(
        renderIosBackBar(parentHub, getRouteName(route), () => this.router.navigate(parentHub), toggleTip)
      );
    }

    if (tipFeature && route !== 'cockpit') {
      const tipCard = renderContextualTip(tipFeature);
      if (tipCard) this.workspaceMount.appendChild(tipCard);
    }

    switch (route) {
      case 'tree':
        this.workspaceMount.classList.add('tree-mode');
        if (this.skillTreeView.getViewMode() === '3d') {
          this.skillTreeView.setViewMode(ConstellationEngine.isMobileViewport() ? 'deck' : 'map');
        }
        this.workspaceMount.appendChild(this.skillTreeView.render());
        this.activeDossierHandle = this.skillTreeView;
        break;
      case 'skills':
        this.workspaceMount.appendChild(this.skillsHubView.render());
        this.activeDossierHandle = this.skillsHubView;
        break;
      case 'words':
        this.workspaceMount.appendChild(this.wordsHubView.render());
        this.activeDossierHandle = this.wordsHubView;
        break;
      case 'me':
        this.workspaceMount.appendChild(this.meHubView.render());
        this.activeDossierHandle = this.meHubView;
        break;
      case 'read':
        this.workspaceMount.appendChild(this.readingDossier.render());
        this.activeDossierHandle = this.readingDossier;
        break;
      case 'write':
        this.workspaceMount.appendChild(this.writingDossier.render());
        this.activeDossierHandle = this.writingDossier;
        break;
      case 'listen':
        this.workspaceMount.appendChild(this.listeningDossier.render());
        this.activeDossierHandle = this.listeningDossier;
        break;
      case 'speak':
        this.workspaceMount.appendChild(this.speakingDossier.render());
        this.activeDossierHandle = this.speakingDossier;
        break;
      case 'vocab':
        this.workspaceMount.appendChild(this.vocabularyDossier.render());
        this.activeDossierHandle = this.vocabularyDossier;
        break;
      case 'colloc':
        this.workspaceMount.appendChild(this.collocationsDossier.render());
        this.activeDossierHandle = this.collocationsDossier;
        break;
      case 'grammar':
        this.grammarDossier.setSection('syntax');
        this.workspaceMount.appendChild(this.grammarDossier.render());
        this.activeDossierHandle = this.grammarDossier;
        break;
      case 'tenses':
        this.grammarDossier.setSection('tenses');
        this.workspaceMount.appendChild(this.grammarDossier.render());
        this.activeDossierHandle = this.grammarDossier;
        break;
      case 'habits':
        this.workspaceMount.appendChild(this.missionLog.render());
        this.activeDossierHandle = this.missionLog;
        break;
      case 'blitz':
        this.workspaceMount.appendChild(this.blitzDossier.render());
        this.activeDossierHandle = this.blitzDossier;
        break;
      case 'mediate':
        this.workspaceMount.appendChild(this.mediationDossier.render());
        this.activeDossierHandle = this.mediationDossier;
        break;
      case 'drills':
        this.drillsDossier.openLab('drills', true);
        this.workspaceMount.appendChild(this.drillsDossier.render());
        this.activeDossierHandle = this.drillsDossier;
        break;
      case 'escape':
        this.drillsDossier.openLab('escape', true);
        this.workspaceMount.appendChild(this.drillsDossier.render());
        this.activeDossierHandle = this.drillsDossier;
        break;
      case 'sounds':
        this.drillsDossier.openLab('sounds', true);
        this.workspaceMount.appendChild(this.drillsDossier.render());
        this.activeDossierHandle = this.drillsDossier;
        break;
      case 'email':
        this.drillsDossier.openLab('email', true);
        this.workspaceMount.appendChild(this.drillsDossier.render());
        this.activeDossierHandle = this.drillsDossier;
        break;
      case 'analytics':
        this.workspaceMount.appendChild(this.analyticsDossier.render());
        this.activeDossierHandle = this.analyticsDossier;
        break;
      case 'cockpit':
        this.workspaceMount.classList.add('cockpit-mode');
        this.workspaceMount.appendChild(this.examCockpit.render());
        this.activeDossierHandle = this.examCockpit;
        break;
      case 'settings':
        this.workspaceMount.appendChild(this.settingsDossier.render());
        this.activeDossierHandle = this.settingsDossier;
        break;
      default:
        break;
    }

    I18n.localizeDom(this.workspaceMount);
    ScrollAffordance.scan(this.workspaceMount);
    MotionEngine.fadeSlideIn(this.workspaceMount, 'up');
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
          setTimeout(() => this.collocationsDossier.focusSearch(), 50);
        } else {
          this.collocationsDossier.focusSearch();
        }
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

      // Hotkey C navigates to CD-IELTS Exam Cockpit (unless modifier key is pressed)
      if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (this.router.getCurrentRoute() !== 'cockpit') {
          AudioSynthesizer.play('click');
          this.router.navigate('cockpit');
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

  private showCompletionReceipt(moduleName: string): void {
    AudioSynthesizer.play('celebration');

    const state = StorageManager.loadState();
    const tierUnlock = checkAndFormatTierUnlock();
    const modal = document.createElement('div');
    modal.className = 'completion-modal-overlay interactive';

    modal.innerHTML = `
      <div class="completion-receipt-card">
        <div class="app-illustration-wrap" style="margin-bottom: var(--space-12, 12px);">
          ${illustration('completed', { size: 'card', ariaLabel: t('completion.directive_complete', undefined, 'SESSION COMPLETE') })}
        </div>
        <div class="telemetry-label" style="margin-bottom: 8px;">${t('completion.directive_complete', undefined, 'SESSION COMPLETE')}</div>
        <h2 style="font-family: var(--font-mono); font-size: var(--font-h2); font-weight: 700; margin-bottom: 16px;">
          ${moduleName}
        </h2>
        <div style="border-top: 1px solid rgba(255, 255, 255, 0.12); border-bottom: 1px solid rgba(255, 255, 255, 0.12); width: 100%; padding: 16px 0; margin-bottom: 16px; display: flex; justify-content: space-around;">
          <div>
            <div class="telemetry-label">${t('nav.daily_streak', undefined, 'STREAK')}</div>
            <div class="telemetry-value" style="font-size: var(--font-h3);">${state.streak.currentStreak} ${t('common.days', undefined, 'DAYS')}</div>
          </div>
          <div>
            <div class="telemetry-label">${t('completion.total_reviews', undefined, 'TOTAL REVIEWS')}</div>
            <div class="telemetry-value" style="font-size: var(--font-h3);">${state.totalCardsReviewed}</div>
          </div>
        </div>
        ${tierUnlock ? `
          <div class="ios-unlock-milestone-card" style="width: 100%; background: var(--bg-surface, rgba(255,255,255,0.06)); border: 1px solid var(--accent-gold-soft, rgba(255,255,255,0.16)); border-radius: 14px; padding: 14px; margin-bottom: 16px; text-align: left;">
            <div style="display: flex; align-items: center; gap: 6px; font-size: var(--font-kicker); font-weight: 700; color: var(--accent-gold); margin-bottom: 4px;">
              ${icon('sparkles', 14)} <span>${tierUnlock.title}</span>
            </div>
            <p style="font-size: var(--font-body-compact); line-height: 1.4; margin: 0 0 10px 0; color: var(--ink-secondary);">
              ${tierUnlock.label}
            </p>
            <button type="button" class="ios-unlock-milestone-btn" data-route="${tierUnlock.route}" style="width: 100%; justify-content: center;">
              ${icon('zap', 15)} <span>${tierUnlock.ctaLabel}</span> ${icon('arrowRight', 14)}
            </button>
          </div>
        ` : ''}
        <p style="font-size: var(--font-body-compact); line-height: 1.4; margin-bottom: 24px;">
          ${t('completion.receipt_desc', undefined, 'Progress saved locally. Review intervals have been updated.')}
        </p>
        <div class="apple-modal-footer">
          <button type="button" class="apple-bottom-close-btn btn-receipt-close">
            ${t('common.close', undefined, 'Close')}
          </button>
        </div>
      </div>
    `;

    const cleanup = () => {
      window.removeEventListener('keydown', onKeyDown);
      modal.remove();
    };

    const closeModal = () => {
      AudioSynthesizer.play('click');
      cleanup();
      this.router.navigate('tree');
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });

    modal.querySelector('.ios-unlock-milestone-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      cleanup();
      if (tierUnlock) this.router.navigate(tierUnlock.route);
    });

    const closeBtn = modal.querySelector('.btn-receipt-close');
    closeBtn?.addEventListener('click', closeModal);

    document.body.appendChild(modal);
  }
}

// Bootstrap Application on DOM Ready
document.addEventListener('DOMContentLoaded', () => {
  (window as any).MotionEngine = MotionEngine;
  new App();
  document.getElementById('boot')?.remove();
  registerServiceWorker();
  NotificationEngine.schedulePeriodicCheck();
  UsageTracker.start();
  syncAndroidWidget();

  // Cognitive Adversarial Flash Audit Interception Check
  setTimeout(() => {
    try {
      const candidate = AmbushController.getCandidate();
      if (candidate) {
        InterceptionModal.launch(candidate);
      }
    } catch {}
  }, 3500);
});
