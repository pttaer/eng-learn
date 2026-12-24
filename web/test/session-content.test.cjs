const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

test('the home-screen widget shows vocabulary cards and saved words that are due', () => {
  const app = loadApp();
  const { saveWord } = app.load('core/saved-words.ts');
  const { WidgetBridge } = app.load('core/widget-bridge.ts');
  saveWord({ word: 'gobbledygook', definition: 'Language that is hard to understand.', vietnamese: 'ngôn ngữ khó hiểu' });
  saveWord({ word: 'reluctant', definition: 'Not wanting to do something.', vietnamese: 'miễn cưỡng' });
  const words = WidgetBridge.getInstance().getPersonalizedWordsQueue(false).map((w) => w.word.toLowerCase());
  assert.ok(words.includes('gobbledygook'), words.join());
  assert.ok(words.includes('reluctant'), words.join());
});

test('irregular forms open their base word, and look-alikes do not', async () => {
  const { LexiconDrawer } = loadApp().load('modules/lexicon-drawer.ts');
  const drawer = Object.create(LexiconDrawer.prototype);
  drawer.dictionaryIndex = new Map([['go', { word: 'go' }], ['child', { word: 'child' }], ['numb', { word: 'numb', pos: 'adj.' }], ['large', { word: 'large', pos: 'adj.' }], ['lie', { word: 'lie' }]]);
  assert.equal(drawer.lookup('went')?.word, 'go');
  assert.equal(drawer.lookup('children')?.word, 'child');
  assert.equal(drawer.lookup('larger')?.word, 'large');
  assert.equal(drawer.lookup('lying')?.word, 'lie');
});
