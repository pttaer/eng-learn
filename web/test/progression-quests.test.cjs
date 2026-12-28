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

const DAY = 86_400_000;
const card = (id, ago, repetitions = 1) => ({ cardId: id, repetitions, interval: 1, easeFactor: 2.5, lastReviewed: Date.now() - ago, dueDate: Date.now() + DAY, totalReviews: 1, totalLapses: 0 });
const learner = (cards, extra = {}) => loadApp({ storage: {
  STARK_ENG_STATE: { version: 4, learnerLevel: 'A1', placementDone: true, cardStates: Object.fromEntries(cards.map(x => [x.cardId, x])) }, ...extra,
} });

test('today is counted from real reviews, and Undo takes a card back out', () => {
  const app = learner([card('vocab-a1', 0), card('vocab-a2', 0), card('vocab-a3', 2 * DAY)]);
  const { getToday } = app.load('core/progress.ts');
  const { StorageManager } = app.load('utils/storage.ts');
  assert.equal(getToday().tasks[0].done, 2);
  StorageManager.undoReview('vocab-a2', undefined);
  assert.equal(getToday().tasks[0].done, 1);
});

test('study time changes how many cards a day asks for', () => {
  const goal = (minutes) => learner([], { eng_daily_time_budget: String(minutes) }).load('core/progress.ts').getToday().tasks[0].goal;
  assert.deepEqual([10, 15, 30, 60].map(goal), [3, 5, 8, 12]);
});

test('a skill is measured from its own cards, can go down, and stays unknown with too few', () => {
  const cards = [1, 2, 3, 4, 5].map(i => card(`listen-${i}`, 0, i > 1 ? 1 : 0));
  const { getSkillRecall, weakestSkill } = learner([...cards, card('gram-1', 0)]).load('core/progress.ts');
  const recall = getSkillRecall();
  assert.equal(recall.listening.pct, 80);
  assert.equal(recall.grammar.pct, null);
  assert.equal(recall.vocab.pct, null);
  assert.equal(weakestSkill(), 'listening');
});

test('Miss Owl reports the same numbers as Today', () => {
  const app = learner([card('listen-1', 0)]);
  const { getToday, progressAnswer, learnerFacts } = app.load('core/progress.ts');
  const { tasks, left } = getToday();
  assert.match(progressAnswer().vi, new RegExp(`${tasks.length - left}/${tasks.length}`));
  assert.ok(learnerFacts().includes(progressAnswer().en));
});
