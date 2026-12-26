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

test('no mistake is a right answer to any sentence', () => {
  for (const x of REPAIRS) {
    for (const { id, wrong } of REPAIRS) {
      const { verdict } = checkSentence(wrong, x.fixed, { prompt: x.wrong, accept: x.accept });
      assert.ok(verdict !== 'right' && verdict !== 'spelling', `${x.id} takes the mistake of ${id}`);
    }
  }
});

test('other ways to say it are right, and half a repair is not', () => {
  const answers = {
    'good-in': ['She is good at maths.', 'She is good on maths.'],
    'although-but': ['Although it rained, we still went out.', 'Although it rained, but we still went out.'],
    'because-so': ['I was sick, so I stayed home.', 'Since I was sick, so I stayed at home.'],
    'live-since': ['Since 2015, I have lived here.', 'Since 2015, I live here.'],
    'look-forward': ["I've been looking forward to meeting you.", "I've been looking forward to meet you."],
    born: ['I was born in Đà Nẵng.', 'I born in Đà Nẵng.'],
    suggest: ['He suggested that we should go by bus.', 'He suggested us to go by bus.'],
    'hair-cut': ['Yesterday, I had my hair cut at the salon.', 'Yesterday, I had cut my hair at the salon.'],
    'third-cond': ['Had I known, I would have come.', 'Had I known, I would come.'],
    'object-to': ['They objected to having to pay more.', 'They objected to have to pay more.'],
  };
  for (const [id, [right, half]] of Object.entries(answers)) {
    const x = REPAIRS.find(item => item.id === id);
    const verdict = (typed) => checkSentence(typed, x.fixed, { prompt: x.wrong, accept: x.accept }).verdict;
    assert.equal(verdict(right), 'right', right);
    assert.ok(!['right', 'spelling'].includes(verdict(half)), half);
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
