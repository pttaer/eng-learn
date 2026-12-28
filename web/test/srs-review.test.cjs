const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

const DAY = 86400000;

test('rating a card also moves an imported nextReview, so it stops being due', () => {
  const { SRSEngine } = loadApp().load('core/srs-engine.ts');
  const old = { ...SRSEngine.createInitialState('vocab-1', 1), nextReview: Date.now() - DAY };
  const next = SRSEngine.rateCard(old, 'vocab-1', 'good', 1);
  assert.equal(SRSEngine.getDueCount({ 'vocab-1': old }), 1);
  assert.equal(SRSEngine.getDueCount({ 'vocab-1': next }), 0);
});

test('only cards a deck can show are counted as due', () => {
  const { SRSEngine } = loadApp().load('core/srs-engine.ts');
  const due = { dueDate: Date.now() - DAY };
  const states = { 'vocab-1': due, 'colloc-2': due, 'saved-chiasmus': due, 'remed_x': due, 'custom-foo': due, 'word-ext-bar': due };
  assert.equal(SRSEngine.getDueCount(states), 3);
});

test('study order is due, then new, then not due yet', () => {
  const { SRSEngine } = loadApp().load('core/srs-engine.ts');
  const now = Date.now();
  const card = (id, dueDate) => ({ ...SRSEngine.createInitialState(id, 1), dueDate });
  const states = { b: card('b', now + DAY), c: card('c', now - DAY), d: card('d', now - 2 * DAY) };
  const deck = ['a', 'b', 'c', 'd'].map(id => ({ id, level: 1 }));
  assert.deepEqual(SRSEngine.studyOrder(deck, states).map(i => i.id), ['d', 'c', 'a', 'b']);
});

test('damaged card numbers are repaired instead of spreading NaN', () => {
  const app = loadApp();
  const { StorageManager } = app.load('utils/storage.ts');
  const state = StorageManager.loadState();
  state.cardStates['vocab-1'] = { dueDate: 'soon', easeFactor: null };
  StorageManager.saveState(state);
  const fresh = loadApp({ storage: Object.fromEntries(app.store) });
  const card = fresh.load('utils/storage.ts').StorageManager.getCardState('vocab-1');
  const next = fresh.load('core/srs-engine.ts').SRSEngine.rateCard(card, 'vocab-1', 'good', 1);
  for (const f of ['dueDate', 'easeFactor', 'interval', 'repetitions', 'totalReviews', 'totalLapses']) assert.ok(Number.isFinite(next[f]), f);
});

test('saving a word is not a review; undoing a review takes it back', async () => {
  const app = loadApp();
  const { StorageManager } = app.load('utils/storage.ts');
  const { SRSEngine } = app.load('core/srs-engine.ts');
  const { saveWord, ensureDeckIndex } = app.load('core/saved-words.ts');
  await ensureDeckIndex();
  const id = saveWord({ word: 'analyze', definition: 'x', vietnamese: 'y' });
  assert.ok(id.startsWith('vocab-'), id);
  assert.equal(StorageManager.loadState().totalCardsReviewed, 0);
  assert.equal(StorageManager.getStreak(), 0);

  const before = StorageManager.getCardState(id);
  StorageManager.setCardState(id, SRSEngine.rateCard(before, id, 'good', 1));
  assert.equal(StorageManager.loadState().totalCardsReviewed, 1);
  StorageManager.undoReview(id, before);
  assert.equal(StorageManager.loadState().totalCardsReviewed, 0);
  assert.equal(StorageManager.getCardState(id).repetitions, before.repetitions);
});

test('a word no deck has can be saved, shown, and removed', () => {
  const app = loadApp();
  const s = app.load('core/saved-words.ts');
  assert.equal(s.saveWord({ word: 'Zzyzx', definition: '', vietnamese: '' }), null);
  const id = s.saveWord({ word: 'Zzyzx', definition: 'a road', vietnamese: 'một con đường' });
  assert.equal(id, 'saved-zzyzx');
  assert.equal(s.wordForCard(id), 'Zzyzx');
  assert.equal(s.savedVocabItems('A1')[0].wordOrChunk, 'Zzyzx');
  s.unsaveWord(id);
  assert.equal(s.savedVocabItems('A1').length, 0);
});

test('words saved by older builds move to a card the deck can show', async () => {
  const app = loadApp();
  const { StorageManager } = app.load('utils/storage.ts');
  const { SRSEngine } = app.load('core/srs-engine.ts');
  const s = app.load('core/saved-words.ts');
  await s.ensureDeckIndex();
  StorageManager.addCardState('awl-1', { ...SRSEngine.createInitialState('awl-1', 1), totalReviews: 4 });
  StorageManager.addCardState('word-ext-analyze', SRSEngine.createInitialState('word-ext-analyze', 1));
  s.adoptLegacyWordCards();
  const cards = StorageManager.loadState().cardStates;
  assert.equal(cards['vocab-awl-1'].totalReviews, 4);
  assert.equal(cards['vocab-awl-1'].cardId, 'vocab-awl-1');
  assert.ok(cards[s.cardIdForWord('analyze')]);
  assert.ok(!cards['awl-1'] && !cards['word-ext-analyze']);
});
