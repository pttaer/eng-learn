const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

const { forecastStudy, recordDay, dayKey } = loadApp().load('core/study-history.ts');
const TODAY = new Date(2026, 2, 10, 9);
const ago = (days) => dayKey(new Date(2026, 2, 10 - days));

test('the forecast continues the learner’s own pace', () => {
  // 2 cards a day in the first week, 4 a day in the second
  const history = {};
  for (let d = 14; d >= 1; d--) history[ago(d)] = d >= 7 ? 10 + (14 - d) * 2 : 24 + (7 - d) * 4;
  const f = forecastStudy(history, 52, TODAY);
  assert.deepEqual(f.ahead, { expected: 142, low: 112, high: 172 });
  assert.equal(f.past.length, 15);
});

test('days without study lower the pace, and forgetting never goes below zero', () => {
  assert.equal(forecastStudy({ [ago(14)]: 0, [ago(13)]: 14 }, 14, TODAY).ahead.expected, 44);
  assert.equal(forecastStudy({ [ago(10)]: 20 }, 5, TODAY).ahead.expected, 0);
});

test('there is no forecast before a week of history', () => {
  assert.equal(forecastStudy(undefined, 12, TODAY).ahead, null);
  const f = forecastStudy({ [ago(3)]: 0 }, 9, TODAY);
  assert.equal(f.ahead, null);
  assert.equal(f.daysNeeded, 4);
});

test('the first review keeps the count from before it', () => {
  assert.deepEqual(recordDay(undefined, 40, 41, TODAY), { [ago(1)]: 40, [ago(0)]: 41 });
});

test('reviews are saved per day, undone with the review, and survive a reload', () => {
  const app = loadApp();
  const { StorageManager } = app.load('utils/storage.ts');
  const { SRSEngine } = app.load('core/srs-engine.ts');
  const review = (id, rating) => StorageManager.setCardState(id, SRSEngine.rateCard(StorageManager.getCardState(id), id, rating));
  review('colloc-1', 'good');
  review('colloc-2', 'good');
  review('colloc-3', 'again');
  const today = dayKey();
  assert.equal(StorageManager.loadState().studyHistory[today], 2);
  StorageManager.undoReview('colloc-2', undefined);
  assert.equal(StorageManager.loadState().studyHistory[today], 1);
  const again = loadApp({ storage: Object.fromEntries(app.store) }).load('utils/storage.ts').StorageManager;
  assert.equal(again.loadState().studyHistory[today], 1);
});
