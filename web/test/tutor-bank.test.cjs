const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

const app = loadApp();
const { REPAIRS, QUESTIONS, PRAISE } = app.load('core/tutor-bank.ts');
const { checkSentence } = app.load('core/answer-checker.ts');

test('the checker takes every right answer and refuses the mistake', () => {
  for (const x of REPAIRS) {
    const verdict = (typed) => checkSentence(typed, x.fixed, { prompt: x.wrong, accept: x.accept }).verdict;
    for (const right of [x.fixed, ...x.accept]) assert.equal(verdict(right), 'right', `${x.id}: ${right}`);
    assert.equal(verdict(x.wrong), 'unchanged', x.id);
  }
});

test('ids are unique and every text exists in both languages', () => {
  for (const list of [REPAIRS, QUESTIONS]) assert.equal(new Set(list.map(x => x.id)).size, list.length);
  const texts = [...REPAIRS.flatMap(x => [x.why, x.snark]), ...QUESTIONS.flatMap(x => [x.q, x.a]), ...PRAISE.gentle, ...PRAISE.snark];
  for (const text of texts) for (const locale of ['vi', 'en']) assert.ok(text[locale].trim());
});

test('teasing stays about the sentence', () => {
  const rude = /(?<![\p{L}])(ngu|mày|tao|dốt|óc|béo|mập|stupid|idiot|dumb|fat)(?![\p{L}])/iu;
  for (const x of [...REPAIRS.map(r => r.snark), ...PRAISE.snark]) assert.doesNotMatch(`${x.vi} ${x.en}`, rude);
});
