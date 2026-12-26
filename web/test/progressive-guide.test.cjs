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
        getStreak: () => streak,
        isPlacementDone: () => false,
        getLearnerLevel: () => 'B2',
        setLearnerLevel: () => {},
      },
    },
    './level-filter': { isEscapeWithinReach: () => true },
    './cefr': { Cefr: {}, CEFR_ORDER: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] },
    './cognitive-scaffolding-mode': { CognitiveScaffoldingEngine: { isCockpit: () => cockpit } },
    './audio-synthesizer': { AudioSynthesizer: { play: () => {} } },
    '../utils/icons': { icon: () => '' },
    './back-stack': { backStack: { push: () => {}, remove: () => {} } },
    './i18n': { t: (_k, _p, fallback) => fallback || _k },
    './guide-screen': { renderGuideScreen: () => null },
    './mobile-ui-kit': { openBottomSheet: () => () => {} },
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

test('beat 1 starts locked, offers only Words or Skills choice, and honors low-accuracy sort', () => {
  const { api } = loadGuideModule({ reviews: 0, streak: 0 });
  assert.equal(api.getDiscoveryTier(), 1);
  assert.equal(api.isPackUnlocked('words'), false);
  assert.equal(api.isPackUnlocked('skills'), false);
  assert.equal(api.isPackUnlocked('labs'), false);
  assert.equal(api.getPendingDiscoveryChoice(), null);

  // Completing 1 session triggers Beat 1 with ONLY core packs (no Labs)
  api.recordCompletedSession();
  const choice1 = api.getPendingDiscoveryChoice({ accuracyPct: 90 });
  assert.ok(choice1, 'Should prompt after 1st completed session');
  assert.equal(choice1.options.length, 2);
  assert.deepEqual(choice1.options.map((o) => o.id), ['words', 'skills']);
  assert.match(choice1.title, /Great momentum/);

  // Low accuracy keeps only core packs and prioritizes Words fundamentals
  const struggling = api.getPendingDiscoveryChoice({ accuracyPct: 55 });
  assert.ok(struggling);
  assert.equal(struggling.options.length, 2);
  assert.equal(struggling.options[0].id, 'words');
  assert.match(struggling.title, /Nice start/);

  // Pick 'skills' -> only skills pack opens, no redundant choice or celebration banner
  api.unlockPack('skills');
  assert.equal(api.isPackUnlocked('skills'), true);
  assert.equal(api.isPackUnlocked('words'), false);
  assert.equal(api.isPackUnlocked('labs'), false);
  assert.equal(api.isFeatureHighlighted('read'), true);
  assert.equal(api.isFeatureHighlighted('vocab'), false);
  assert.equal(api.isFeatureHighlighted('escape'), false);
  assert.equal(api.getPendingDiscoveryChoice(), null);
  assert.equal(api.checkAndFormatTierUnlock(), null);
});

test('beat 2 auto-unlocks remaining core tab at streak >= 2 or reviews >= 15 while keeping labs locked', () => {
  const byStreak = loadGuideModule({ reviews: 1, streak: 2 }).api;
  assert.equal(byStreak.getDiscoveryTier(), 2);
  assert.equal(byStreak.isPackUnlocked('words'), true);
  assert.equal(byStreak.isPackUnlocked('skills'), true);
  assert.equal(byStreak.isPackUnlocked('labs'), false);
  assert.equal(byStreak.getPendingDiscoveryChoice(), null);

  // Celebrates the newly unlocked core packs in order, one per check
  const firstBanner = byStreak.checkAndFormatTierUnlock();
  assert.ok(firstBanner);
  assert.equal(firstBanner.route, 'words');
  assert.match(firstBanner.title, /Words Tab Unlocked/);

  const secondBanner = byStreak.checkAndFormatTierUnlock();
  assert.ok(secondBanner);
  assert.equal(secondBanner.route, 'skills');
  assert.match(secondBanner.title, /Skills Tab Unlocked/);
  assert.equal(byStreak.checkAndFormatTierUnlock(), null);

  const byReviews = loadGuideModule({ reviews: 15, streak: 0 }).api;
  assert.equal(byReviews.getDiscoveryTier(), 2);
  assert.equal(byReviews.isPackUnlocked('words'), true);
  assert.equal(byReviews.isPackUnlocked('skills'), true);
  assert.equal(byReviews.isPackUnlocked('labs'), false);
  assert.equal(byReviews.getPendingDiscoveryChoice(), null);
});

test('beat 3 auto-unlocks labs at streak >= 4 or reviews >= 40 and celebrates once', () => {
  const byStreak = loadGuideModule({ reviews: 1, streak: 4 }).api;
  assert.equal(byStreak.getDiscoveryTier(), 3);
  assert.equal(byStreak.isPackUnlocked('words'), true);
  assert.equal(byStreak.isPackUnlocked('skills'), true);
  assert.equal(byStreak.isPackUnlocked('labs'), true);

  // Mark words & skills already celebrated, then only Labs banner appears
  byStreak.unlockPack('words');
  byStreak.unlockPack('skills');
  const labsBanner = byStreak.checkAndFormatTierUnlock();
  assert.ok(labsBanner);
  assert.equal(labsBanner.newTier, 3);
  assert.equal(labsBanner.route, 'escape');
  assert.match(labsBanner.title, /Labs & Smart Insights Unlocked/);
  assert.equal(byStreak.checkAndFormatTierUnlock(), null);

  const byReviews = loadGuideModule({ reviews: 40, streak: 0 }).api;
  assert.equal(byReviews.getDiscoveryTier(), 3);
  assert.equal(byReviews.isPackUnlocked('labs'), true);
});

test('full mode bypasses gating and suppresses unlock banners', () => {
  const { api } = loadGuideModule({ reviews: 0, streak: 0 });
  api.setUnlockAllTools(true);
  assert.equal(api.getDiscoveryTier(), 3);
  assert.equal(api.isPackUnlocked('labs'), true);
  assert.equal(api.getPendingDiscoveryChoice(), null);
  assert.equal(api.checkAndFormatTierUnlock(), null);
});

