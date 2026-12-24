const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

test('practice is counted per category for today', () => {
  const { ProgressionEngine } = loadApp().load('core/progression-engine.ts');
  ProgressionEngine.recordActivity('sounds', 1);
  ProgressionEngine.recordActivity('sounds', 1);
  assert.equal(ProgressionEngine.activityToday('sounds'), 2);
  assert.equal(ProgressionEngine.activityToday('mediation'), 0);
});

test('both streaks agree after practising, whichever side is touched first', () => {
  for (const viaStorage of [true, false]) {
    const app = loadApp();
    const { ProgressionEngine } = app.load('core/progression-engine.ts');
    const { StorageManager } = app.load('utils/storage.ts');
    if (viaStorage) StorageManager.touchDailyStreak(3);
    else ProgressionEngine.recordActivity('srs', 1);
    assert.equal(ProgressionEngine.getState().streak, StorageManager.getStreak(), String(viaStorage));
    assert.equal(StorageManager.getStreak(), viaStorage ? 3 : 1);
  }
});

test('planner quests are translated by action, not by index', () => {
  const app = loadApp();
  const { questKey } = app.load('core/progression-engine.ts');
  assert.equal(questKey('quest_goap_act_mistake_blitz_2'), 'quest.act_mistake_blitz');
  assert.equal(questKey('srs_daily'), 'quest.srs_daily');
});

test('every planner quest can be completed by a category some screen records', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const src = path.join(__dirname, '..', 'src');
  const recorded = new Set();
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'assets' ? undefined : walk(p);
    if (!p.endsWith('.ts')) return;
    for (const m of fs.readFileSync(p, 'utf8').matchAll(/recordActivity\('([a-z_]+)'|activity: \['([a-z_]+)'/g)) recorded.add(m[1] || m[2]);
  });
  walk(src);
  for (const [quest, categories] of Object.entries({
    mistake_blitz: ['mistake', 'serl'], weakness_drill: ['drill'], listening_traps: ['listening', 'sounds', 'speech'],
  })) assert.ok(categories.some((c) => recorded.has(c)), `${quest}: nothing records ${categories.join('/')}`);
});
