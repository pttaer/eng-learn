const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const WEB = path.join(__dirname, '..');
const SRC = path.join(WEB, 'src');

function loadTs(filePath, deps = {}) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const code = ts.transpileModule(raw, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  const customRequire = (id) => {
    if (deps[id]) return deps[id];
    if (id.endsWith('.json')) return [];
    return require(id);
  };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, customRequire);
  return mod.exports;
}

test('WidgetBridge syncs cefr_level, guide_tier, reviews_count and serves starter words in Tier 1 A1', () => {
  const listeners = new Map();
  const updates = [];
  let mockTier = 1;
  let mockState = {
    learnerLevel: 'A1',
    totalCardsReviewed: 0,
    cardStates: {},
    streak: { currentStreak: 0 },
  };

  global.window = {
    addEventListener: (ev, cb) => {
      const list = listeners.get(ev) || [];
      list.push(cb);
      listeners.set(ev, list);
    },
    dispatchEvent: (ev) => {
      const list = listeners.get(ev.type) || [];
      for (const cb of list) cb(ev);
    },
    AndroidWidgetBridge: {
      updateWidgetData: (json) => updates.push(JSON.parse(json)),
      consumeWidgetQuizScore: () => 0,
    },
  };
  global.document = {
    addEventListener: () => {},
    visibilityState: 'visible',
  };

  const { WidgetBridge } = loadTs(path.join(SRC, 'core', 'widget-bridge.ts'), {
    './progression-engine': {
      ProgressionEngine: {
        getInstance: () => ({ getState: () => ({ streak: 0, level: 1, quests: [] }) }),
        addXP: () => {},
      },
    },
    '../utils/storage': {
      StorageManager: {
        loadState: () => mockState,
      },
    },
    './saved-words': { wordForCard: () => null },
    './srs-engine': {
      SRSEngine: { getDueCount: () => 0 },
    },
    './i18n': {
      I18n: {
        getLocale: () => 'vi',
        t: (_k, _p, fb) => fb || _k,
        onLocaleChange: () => {},
      },
      LOCALE_EVENT: 'eng:locale-changed',
    },
    './notification-catalog': {
      NotificationCatalog: {
        getWidgetAlertHook: () => 'Starter hook',
        getWidgetCuriosityTip: () => ({ kicker: 'TIP', text: 'Tap to begin' }),
      },
    },
    './progressive-guide': {
      getDiscoveryTier: () => mockTier,
    },
    '../assets/data/collocations.json': { __esModule: true, default: [] },
    '../assets/data/lexicon-dictionary.json': { __esModule: true, default: {} },
  });

  const bridge = WidgetBridge.getInstance();
  bridge.sync();
  assert.equal(updates.length, 1);
  assert.equal(updates[0].cefr_level, 'A1');
  assert.equal(updates[0].guide_tier, 1);
  assert.equal(updates[0].reviews_count, 0);
  assert.equal(updates[0].word, 'Adapt', 'Tier 1 A1 should default to starter pool rather than C2 Ephemeral');

  // Switch to Tier 3 C2 and dispatch level-changed event
  mockTier = 3;
  mockState = {
    learnerLevel: 'C2',
    totalCardsReviewed: 15,
    cardStates: {},
    streak: { currentStreak: 4 },
  };
  const levelCbs = listeners.get('eng:level-changed') || [];
  assert.ok(levelCbs.length > 0, 'WidgetBridge must subscribe to eng:level-changed');
  // Avoid throttle from same ms by bumping lastSyncTime back
  bridge.lastSyncTime = 0;
  for (const cb of levelCbs) cb({ detail: { level: 'C2' } });

  assert.equal(updates.length, 2);
  assert.equal(updates[1].cefr_level, 'C2');
  assert.equal(updates[1].guide_tier, 3);
  assert.equal(updates[1].reviews_count, 15);
  assert.equal(updates[1].word, 'Ephemeral');

  // Also ensure guide-changed and es:resume listeners exist
  assert.ok((listeners.get('eng:guide-changed') || []).length > 0, 'WidgetBridge must subscribe to eng:guide-changed');
  assert.ok((listeners.get('es:resume') || []).length > 0, 'WidgetBridge must subscribe to es:resume');
});

test('Android widget provider and MainActivity support 4-tab hub routes and dynamic CEFR/GMTK sync', () => {
  const mainAct = fs.readFileSync(
    path.join(WEB, 'android', 'src', 'app', 'englishsingularity', 'MainActivity.java'),
    'utf8'
  );
  const widgetProv = fs.readFileSync(
    path.join(WEB, 'android', 'src', 'app', 'englishsingularity', 'SingularityWidgetProvider.java'),
    'utf8'
  );

  for (const field of ['PREF_CEFR_LEVEL', 'PREF_GUIDE_TIER', 'PREF_REVIEWS_COUNT', 'ACTION_OPEN_SKILLS', 'ACTION_OPEN_WORDS', 'ACTION_OPEN_ME']) {
    assert.ok(mainAct.includes(field), `MainActivity.java missing ${field}`);
    assert.ok(widgetProv.includes(field), `SingularityWidgetProvider.java missing ${field}`);
  }
  assert.ok(mainAct.includes('#skills') && mainAct.includes('#words') && mainAct.includes('#me'));
  assert.ok(widgetProv.includes('widget_quiz_badge_cefr'), 'Quiz badge CEFR must update dynamically');
});
