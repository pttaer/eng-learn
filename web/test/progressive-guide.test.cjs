const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const filePath = path.join(__dirname, '../src/core/progressive-guide.ts');

function loadGuideModule({ reviews = 0, streak = 0, cockpit = false } = {}) {
  const store = new Map();
  global.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };

  const src = fs.readFileSync(filePath, 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  });

  const mocks = {
    '../utils/storage': {
      StorageManager: {
        loadState: () => ({ totalCardsReviewed: reviews, streak: { currentStreak: streak } }),
        isPlacementDone: () => false,
        getLearnerLevel: () => 'B2',
        setLearnerLevel: () => {},
      },
    },
    './cefr': { Cefr: {}, CEFR_ORDER: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] },
    './cognitive-scaffolding-mode': { CognitiveScaffoldingEngine: { isCockpit: () => cockpit } },
    './audio-synthesizer': { AudioSynthesizer: { play: () => {} } },
    '../utils/icons': { icon: () => '' },
    './back-stack': { backStack: { push: () => {}, remove: () => {} } },
    './i18n': { t: (_k, _p, fallback) => fallback || _k },
    './mobile-ui-kit': { openBottomSheet: () => () => {} },
    './gesture-kit': { attachWheelScrub: () => {} },
  };

  const mod = { exports: {} };
  const fn = new Function('require', 'module', 'exports', outputText);
  fn((id) => mocks[id] || require(id), mod, mod.exports);
  return { api: mod.exports, store };
}

test('progressive-guide exports goal-driven discovery APIs', () => {
  assert.ok(fs.existsSync(filePath), 'progressive-guide.ts must exist');
  const src = fs.readFileSync(filePath, 'utf8');
  for (const sym of [
    'getDiscoveryTier',
    'isPackUnlocked',
    'unlockPack',
    'getPendingDiscoveryChoice',
    'recordCompletedSession',
    'isFeatureHighlighted',
    'setUnlockAllTools',
    'checkAndFormatTierUnlock',
    'renderContextualTip',
    'renderWelcomeStarterBanner',
  ]) {
    assert.ok(src.includes(sym), `Missing symbol ${sym}`);
  }
});

test('tier 1 starts locked, unlocks choice after 3 reviews or 1 session, and branches by goal', () => {
  const { api } = loadGuideModule({ reviews: 0, streak: 0 });
  assert.equal(api.getDiscoveryTier(), 1);
  assert.equal(api.isPackUnlocked('words'), false);
  assert.equal(api.isPackUnlocked('skills'), false);
  assert.equal(api.isPackUnlocked('labs'), false);
  assert.equal(api.getPendingDiscoveryChoice(), null);

  // Completing 1 session triggers Milestone 1 even with 0 flashcards (e.g. Reading/Listening)
  api.recordCompletedSession();
  const choice1 = api.getPendingDiscoveryChoice({ accuracyPct: 90 });
  assert.ok(choice1, 'Should prompt after 1st completed session');
  assert.equal(choice1.options.length, 3);
  assert.match(choice1.title, /Great momentum/);

  // Pick 'skills' -> only skills pack opens
  api.unlockPack('skills');
  assert.equal(api.isPackUnlocked('skills'), true);
  assert.equal(api.isPackUnlocked('words'), false);
  assert.equal(api.isPackUnlocked('labs'), false);
  assert.equal(api.isFeatureHighlighted('read'), true);
  assert.equal(api.isFeatureHighlighted('vocab'), false);
  assert.equal(api.isFeatureHighlighted('escape'), false);

  // Not ready for Milestone 2 yet (only 1 session, 0 reviews)
  assert.equal(api.getPendingDiscoveryChoice(), null);

  // 2nd session with low accuracy -> supportive framing & labs prioritized
  api.recordCompletedSession();
  const choice2 = api.getPendingDiscoveryChoice({ accuracyPct: 55 });
  assert.ok(choice2, 'Should prompt after 2nd completed session');
  assert.equal(choice2.options.length, 2);
  assert.equal(choice2.options[0].id, 'labs');
  assert.match(choice2.title, /Nice start/);
});

test('auto-unlocks all packs at streak >= 2 or reviews >= 15', () => {
  const byStreak = loadGuideModule({ reviews: 1, streak: 2 }).api;
  assert.equal(byStreak.getDiscoveryTier(), 3);
  assert.equal(byStreak.isPackUnlocked('words'), true);
  assert.equal(byStreak.isPackUnlocked('skills'), true);
  assert.equal(byStreak.isPackUnlocked('labs'), true);

  const byReviews = loadGuideModule({ reviews: 15, streak: 0 }).api;
  assert.equal(byReviews.getDiscoveryTier(), 3);
  assert.equal(byReviews.getPendingDiscoveryChoice(), null);
});

