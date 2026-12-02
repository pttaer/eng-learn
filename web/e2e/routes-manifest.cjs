'use strict';

const fs = require('fs');
const path = require('path');

const CHROME_CANDIDATES = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

function resolveBrowserExecutable() {
  for (const candidate of CHROME_CANDIDATES) {
    try {
      if (fs.existsSync(candidate)) return candidate;
    } catch (_) {
      // Ignore permission errors on probe paths
    }
  }
  throw new Error(`No Chrome/Edge executable found. Checked: ${CHROME_CANDIDATES.join(', ')}`);
}

const VIEWPORTS = [
  { id: 'android-360', width: 360, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { id: 'iphone6-375', width: 375, height: 667, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { id: 'iphonex-375', width: 375, height: 812, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { id: 'iphone15-393', width: 393, height: 852, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { id: 'tablet-768', width: 768, height: 1024, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { id: 'laptop-1280', width: 1280, height: 800, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
  { id: 'desktop-1440', width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
  { id: 'desktop-1920', width: 1920, height: 1080, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
];

const MAIN_ROUTES = [
  { id: 'tree', areaId: 'FA-03', entry: 'index.html', hash: '#tree', readySelector: '.skill-tree-view, .skill-tree-shell', interactiveSelector: '.btn-enter-dossier, .constellation-node, .btn-view-skill-deck' },
  { id: 'skills', areaId: 'FA-01', entry: 'index.html', hash: '#skills', readySelector: '.ios-hub-shell', interactiveSelector: '.ios-grouped-row' },
  { id: 'words', areaId: 'FA-01', entry: 'index.html', hash: '#words', readySelector: '.ios-hub-shell', interactiveSelector: '.ios-grouped-row' },
  { id: 'me', areaId: 'FA-01', entry: 'index.html', hash: '#me', readySelector: '.ios-hub-shell', interactiveSelector: '.ios-grouped-row, .ios-profile-hero' },
  { id: 'singularity', areaId: 'FA-03', entry: 'index.html', hash: '#singularity', readySelector: '.skill-tree-view, #canvas-2d, #canvas-container', interactiveSelector: '.hud-header button, .hud-bottom-nav button' },
  { id: 'read', areaId: 'FA-04', entry: 'index.html', hash: '#read', readySelector: '.dossier-reading', interactiveSelector: '.reading-mobile-tab-btn, .dossier-reading button' },
  { id: 'write', areaId: 'FA-05', entry: 'index.html', hash: '#write', readySelector: '.dossier-writing', interactiveSelector: '.btn-proceed-type, .btn-start-typing, .dossier-writing button, textarea' },
  { id: 'listen', areaId: 'FA-06', entry: 'index.html', hash: '#listen', readySelector: '.dossier-listening', interactiveSelector: '.dossier-listening button' },
  { id: 'speak', areaId: 'FA-06', entry: 'index.html', hash: '#speak', readySelector: '.dossier-speaking', interactiveSelector: '.dossier-speaking button' },
  { id: 'vocab', areaId: 'FA-07', entry: 'index.html', hash: '#vocab', readySelector: '.dossier-vocabulary', interactiveSelector: '.mode-tab, .btn-flip-trigger, .dossier-vocabulary button' },
  { id: 'colloc', areaId: 'FA-07', entry: 'index.html', hash: '#colloc', readySelector: '.dossier-collocations', interactiveSelector: '.dossier-collocations button, input' },
  { id: 'grammar', areaId: 'FA-07', entry: 'index.html', hash: '#grammar', readySelector: '.dossier-grammar', interactiveSelector: '.dossier-grammar button' },
  { id: 'tenses', areaId: 'FA-07', entry: 'index.html', hash: '#tenses', readySelector: '.dossier-grammar .dossier-tenses', interactiveSelector: '.view-toggle-btn, .filter-tab, #tense-select, .tenses-choice-btn' },
  { id: 'habits', areaId: 'FA-08', entry: 'index.html', hash: '#habits', readySelector: '#workspace-mount.workspace-active', interactiveSelector: '#workspace-mount button, #workspace-mount input' },
  { id: 'blitz', areaId: 'FA-08', entry: 'index.html', hash: '#blitz', readySelector: '.blitz-dossier-shell', interactiveSelector: '.blitz-dossier-shell button' },
  { id: 'mediate', areaId: 'FA-08', entry: 'index.html', hash: '#mediate', readySelector: '.mediation-dossier-shell', interactiveSelector: '.mediation-dossier-shell button, textarea' },
  { id: 'drills', areaId: 'FA-08', entry: 'index.html', hash: '#drills', readySelector: '.drills-dossier', interactiveSelector: '.drills-dossier button' },
  { id: 'escape', areaId: 'FA-08', entry: 'index.html', hash: '#escape', readySelector: '.drills-dossier .escape-path-workspace', interactiveSelector: '.drills-dossier button' },
  { id: 'sounds', areaId: 'FA-08', entry: 'index.html', hash: '#sounds', readySelector: '.drills-dossier', interactiveSelector: '.drills-sounds-switch .ios-seg-btn, .drills-dossier button' },
  { id: 'email', areaId: 'FA-08', entry: 'index.html', hash: '#email', readySelector: '.drills-dossier .email-builder', interactiveSelector: '.drills-dossier button' },
  { id: 'analytics', areaId: 'FA-09', entry: 'index.html', hash: '#analytics', readySelector: '.analytics-dossier-shell', interactiveSelector: '.analytics-dossier-shell button, canvas, svg' },
  { id: 'cockpit', areaId: 'FA-09', entry: 'index.html', hash: '#cockpit', readySelector: '.cd-cockpit-shell', interactiveSelector: '#btn-start-selected-exam, .cd-cockpit-shell button' },
  { id: 'settings', areaId: 'FA-10', entry: 'index.html', hash: '#settings', readySelector: '.settings-dossier, .settings-container', interactiveSelector: '.settings-dossier button, .settings-dossier input' },
];

const IELTS_ROUTES = [
  { id: 'home', areaId: 'FA-12', entry: 'ielts.html', hash: '#home', readySelector: '.ie-title, .ie-suite-card', interactiveSelector: '.ie-hero-workout-btn, .ie-suite-card' },
  { id: 'workout', areaId: 'FA-12', entry: 'ielts.html', hash: '#workout', readySelector: '.ie-workout-container, .ie-workout-header-card', interactiveSelector: '.ie-workout-container button' },
  { id: 'diagnostic', areaId: 'FA-12', entry: 'ielts.html', hash: '#diagnostic', readySelector: '.ie-diagnostic-view', interactiveSelector: '.ie-diagnostic-view button' },
  { id: 'reading', areaId: 'FA-13', entry: 'ielts.html', hash: '#reading', readySelector: '.ie-tabs, .ie-title', interactiveSelector: '.ie-tab, .ie-btn' },
  { id: 'reading-drills', areaId: 'FA-13', entry: 'ielts.html', hash: '#reading-drills', readySelector: '.ie-drill-tab, .ie-title', interactiveSelector: '.ie-drill-tab, .ie-btn' },
  { id: 'listening', areaId: 'FA-14', entry: 'ielts.html', hash: '#listening', readySelector: '.ie-listening-mode-tabs, .ie-tabs', interactiveSelector: '.ie-tab, .ie-btn' },
  { id: 'listening-traps', areaId: 'FA-14', entry: 'ielts.html', hash: '#listening-traps', readySelector: '.ie-traps-tracker, .ie-traps-stage', interactiveSelector: '.ie-tab, .ie-btn, input' },
  { id: 'writing', areaId: 'FA-15', entry: 'ielts.html', hash: '#writing', readySelector: '.ie-title, .ie-cards', interactiveSelector: 'button, .ie-btn' },
  { id: 'writing-studio', areaId: 'FA-15', entry: 'ielts.html', hash: '#writing-studio', readySelector: '.ie-formula-tabs, .ie-tab', interactiveSelector: '.ie-load-t2-model, .ie-run-diff, .ie-tab' },
  { id: 'speaking', areaId: 'FA-16', entry: 'ielts.html', hash: '#speaking', readySelector: '.ie-title, .ie-cards', interactiveSelector: '.ie-tab, .ie-btn' },
  { id: 'speaking-simulator', areaId: 'FA-16', entry: 'ielts.html', hash: '#speaking-simulator', readySelector: '.ie-sim-tabs, .ie-tabs', interactiveSelector: '.ie-tab, .ie-btn' },
  { id: 'vocab', areaId: 'FA-16', entry: 'ielts.html', hash: '#vocab', readySelector: '.ie-vocab-controls, .ie-vstage', interactiveSelector: '.ie-vselect, .ie-vband, .ie-star-topic-btn, .ie-btn-primary' },
  { id: 'path', areaId: 'FA-12', entry: 'ielts.html', hash: '#path', readySelector: '.ie-path-card, .ie-path-steps', interactiveSelector: '.ie-path-next-btn, .ie-path-step-btn, .ie-path-card' },
  { id: 'strategy', areaId: 'FA-16', entry: 'ielts.html', hash: '#strategy', readySelector: '.ie-strategy-tabs, .ie-tab', interactiveSelector: '.ie-tab, .ie-table-wrap' },
  { id: 'mock', areaId: 'FA-16', entry: 'ielts.html', hash: '#mock', readySelector: '.ielts-mock-hero, .btn-launch-cockpit-mock', interactiveSelector: '.btn-launch-cockpit-mock, .ie-btn' },
];

const FEATURE_AREAS = [
  { id: 'FA-01', name: 'Main Shell, HUD, Bottom Nav & Compass', app: 'main', routes: ['tree', 'singularity'] },
  { id: 'FA-02', name: 'Main Modals, Drawers & Floating Widgets', app: 'main', routes: ['tree', 'vocab'] },
  { id: 'FA-03', name: 'Constellation Skill Tree & Singularity Canvas', app: 'main', routes: ['tree', 'singularity'] },
  { id: 'FA-04', name: 'Reading & Extensive Reader Dossier', app: 'main', routes: ['read'] },
  { id: 'FA-05', name: 'Writing Franklin Copywork & Myers Diff', app: 'main', routes: ['write'] },
  { id: 'FA-06', name: 'Listening & Speaking Dossiers', app: 'main', routes: ['listen', 'speak'] },
  { id: 'FA-07', name: 'Vocabulary, Collocations, Grammar & 12 Tenses', app: 'main', routes: ['vocab', 'colloc', 'grammar', 'tenses'] },
  { id: 'FA-08', name: 'Habits, Speed Blitz, Mediation & Drills', app: 'main', routes: ['habits', 'blitz', 'mediate', 'drills'] },
  { id: 'FA-09', name: 'Analytics & Exam Cockpit Dossier', app: 'main', routes: ['analytics', 'cockpit'] },
  { id: 'FA-10', name: 'Settings Dossier & Persistence', app: 'main', routes: ['settings'] },
  { id: 'FA-11', name: 'IELTS Shell, Theme Parity & Mobile Nav', app: 'ielts', routes: ['home', 'reading'] },
  { id: 'FA-12', name: 'IELTS Home, Workout, Diagnostic & Path', app: 'ielts', routes: ['home', 'workout', 'diagnostic', 'path'] },
  { id: 'FA-13', name: 'IELTS Reading & Reading Drills', app: 'ielts', routes: ['reading', 'reading-drills'] },
  { id: 'FA-14', name: 'IELTS Listening & Listening Traps', app: 'ielts', routes: ['listening', 'listening-traps'] },
  { id: 'FA-15', name: 'IELTS Writing, Pre-Flight Modal & Studio', app: 'ielts', routes: ['writing', 'writing-studio'] },
  { id: 'FA-16', name: 'IELTS Speaking, Vocab, Strategy & Exam Mock', app: 'ielts', routes: ['speaking', 'speaking-simulator', 'vocab', 'strategy', 'mock'] },
];

const OVERLAY_SPECS = {
  settingsModal: {
    entry: 'index.html',
    hash: '#tree',
    openMethod: 'HeaderHUD.openSettingsModal',
    selector: '#settings-modal, #settings-dialog, .settings-modal-card',
    closeSelector: '.btn-modal-close',
  },
  mobileActionSheet: {
    entry: 'index.html',
    hash: '#tree',
    triggerSelector: '.btn-mobile-menu-drawer, .bnav-me',
    selector: '#mobile-action-sheet, .mobile-action-sheet',
    closeSelector: '.sheet-btn-close',
  },
  lexiconDrawer: {
    entry: 'index.html',
    hash: '#vocab',
    openMethod: 'LexiconDrawer.open',
    selector: '#lexicon-drawer, .lexicon-drawer',
    closeSelector: '#lexicon-drawer-close',
  },
  floatingNote: {
    entry: 'index.html',
    hash: '#tree',
    triggerSelector: '#floating-note-bubble',
    selector: '#floating-note-window',
    closeSelector: '#fn-btn-minimize',
  },
  mistakeVault: {
    entry: 'index.html',
    hash: '#tree',
    triggerSelector: '.sheet-btn-mistake-vault',
    selector: '.mistake-vault-modal-overlay, .mistake-vault-sheet',
    closeSelector: '.vault-btn-close',
  },
  progressionModal: {
    entry: 'index.html',
    hash: '#tree',
    triggerSelector: '.btn-progression-pill, .sheet-btn-progression',
    selector: '#progression-modal, .progression-modal-card',
    closeSelector: '.progression-btn-close',
  },
  spotlightTour: {
    entry: 'index.html',
    hash: '#tree',
    triggerSelector: '.btn-launch-tour, .sheet-btn-tour',
    selector: '#tourOverlay.open, #tourCard',
    closeSelector: '#tourCloseBtn, #tourSkipBtn',
  },
  ieltsPreflightModal: {
    entry: 'ielts.html',
    hash: '#writing',
    selector: '#preflight-rules-modal',
    closeSelector: '.btn-modal-cancel, .btn-modal-save',
  },
  ieltsConfirmDialog: {
    entry: 'ielts.html',
    hash: '#mock',
    selector: '#ielts-confirm-dialog',
    closeSelector: '.btn-confirm-cancel',
  },
};

const BANNED_PATTERNS = {
  ornamentStars: /[✦★✨]/,
  telemetryNaN: /\bundefined\b|\bNaN%?\b/,
  rawI18nLeak: /\bchart\.Task\s*1\b|\b[a-z]+\.[a-z]+[A-Z][a-zA-Z]+\b/,
  viLeaksInEn: /\b(phút|Đóng|Giải thích tiếng Việt|Báo cáo|Hoàn thành|Bắt đầu|Chọn|quy tắc|tiêu chí|tự soát)\b/i,
  enLeaksInViChrome: /\b(What Went Well|ROUND \/ ALLOTTED|Close Score Report|PRE-FLIGHT|Save & Continue)\b/,
};

const BENIGN_CONSOLE_PATTERNS = [
  /navigator\.vibrate/i,
  /chromestatus\.com/i,
  /favicon\.ico/i,
  /speechSynthesis/i,
  /autoplay/i,
];

function buildSeedState(opts = {}) {
  const theme = opts.theme === 'light' ? 'light' : 'dark';
  const locale = opts.locale === 'vi' ? 'vi' : 'en';
  const motion = opts.motion === 'reduce' ? 'reduce' : 'normal';
  const floatingNoteEnabled = opts.floatingNote === false ? 'false' : 'true';
  const starkState = {
    version: 4,
    learnerLevel: opts.learnerLevel || 'B2',
    skillLevels: {
      reading: 'B2',
      writing: 'B2',
      listening: 'B2',
      speaking: 'B2',
      vocabulary: 'B2',
      grammar: 'B2',
    },
    placementDone: true,
    soundMuted: true,
    cardStates: {
      serendipity: { reps: 2, interval: 6, ease: 2.5, due: Date.now() + 86400000 },
    },
    streak: { current: 5, best: 12, lastStudyDate: new Date().toISOString().slice(0, 10) },
    habitProgress: { day1: true, day2: true },
    totalCardsReviewed: 24,
    notificationsEnabled: false,
    errorLedger: [
      { id: 'err-1', skill: 'grammar', prompt: 'Subjunctive mood', note: 'Use base verb after suggest', ts: Date.now() - 3600000 },
    ],
    catProfiles: {},
  };
  const ieltsState = {
    attempts: [
      { id: 'att-1', module: 'reading', score: 32, total: 40, band: 7.5, date: new Date().toISOString() },
    ],
  };
  return {
    eng_theme: theme,
    eng_locale: locale,
    eng_motion: motion,
    eng_onboarding_completed: 'true',
    singularity_onboarding_completed: 'true',
    singularity_tour_completed: 'true',
    eng_placement_done: 'true',
    eng_floating_note_enabled: floatingNoteEnabled,
    eng_haptics_enabled: 'false',
    STARK_ENG_STATE: JSON.stringify(starkState),
    IELTS_STATE: JSON.stringify(ieltsState),
  };
}

module.exports = {
  CHROME_CANDIDATES,
  resolveBrowserExecutable,
  VIEWPORTS,
  MAIN_ROUTES,
  IELTS_ROUTES,
  FEATURE_AREAS,
  OVERLAY_SPECS,
  BANNED_PATTERNS,
  BENIGN_CONSOLE_PATTERNS,
  buildSeedState,
};
