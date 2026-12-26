const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

const app = loadApp();
const { AskPartner, FixPartner, hintFor, ownMistakes, pickRound, ROUND } = app.load('core/owl-practice.ts');
const { REPAIRS, QUESTIONS } = app.load('core/tutor-bank.ts');
const { nextTopic, rememberTopic, TALK_TOPICS } = app.load('core/owl-talk.ts');

test('a round has five sentences near the level, also for the lowest and the highest', () => {
  for (const level of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) {
    const round = pickRound(level, [], {});
    assert.equal(round.length, ROUND, level);
    if (level === 'A1') assert.ok(round.every(x => x.level === 'A1'));
  }
});

test('sentences already put right come back last', () => {
  const first = pickRound('A2', [], {});
  const next = pickRound('A2', [], Object.fromEntries(first.map(x => [x.id, 1])));
  assert.equal(next.filter(x => first.includes(x)).length, 0);
  const all = Object.fromEntries(REPAIRS.map((x, i) => [x.id, i + 1]));
  assert.equal(pickRound('A2', [], all).length, ROUND, 'she never runs out');
});

test('every hint says where to look without giving the answer', () => {
  for (const x of REPAIRS) {
    const hint = hintFor(x.wrong, x.fixed);
    assert.ok(hint.en && hint.vi && !hint.en.includes(x.fixed), x.id);
    assert.doesNotMatch(`${hint.en}${hint.vi}`, /undefined|""|“”/, x.id);
  }
});

test('one hint, then the answer; only a first try counts', async () => {
  const items = REPAIRS.slice(0, 2);
  const talk = new FixPartner(items, 'gentle');
  const open = talk.open();
  assert.deepEqual([open.task, open.step], [items[0].wrong, '1/2']);
  const hint = await talk.answer(items[0].wrong);
  assert.match(hint.line.en, /not changed/);
  assert.ok(!hint.pause);
  const shown = await talk.answer('No idea.');
  assert.ok(shown.pause);
  assert.deepEqual({ ...shown.marked }, { text: items[0].wrong, fixed: items[0].fixed });
  assert.ok(shown.line.vi.includes(items[0].why.vi));
  assert.equal(talk.next().task, items[1].wrong);
  assert.ok((await talk.answer(items[1].fixed)).pause);
  const end = talk.next();
  assert.ok(end.done);
  assert.match(end.line.en, /^1 out of 2/);
});

test("the learner's own mistakes come first, and only whole sentences are used", () => {
  const record = over => ({
    id: 'm1', cefrLevel: 'B1', prompt: 'She ____ to work by bus.', learnerInput: 'go', expectedOutput: 'goes',
    explanation: 'Add -s.', l1VietnameseTip: 'Thêm -s.', ...over,
  });
  const own = ownMistakes([record(), record({ id: 'm2', prompt: 'Choose the right word: ____ or ____' }), record({ id: 'm3', prompt: 'a ____ of milk' })]);
  assert.deepEqual(own.map(x => `${x.wrong} > ${x.fixed}`), ['She go to work by bus. > She goes to work by bus.']);
  assert.equal(pickRound('A2', own, {})[0].id, 'm1');
  assert.equal(pickRound('A2', own, { m1: 1 }).some(x => x.id === 'm1'), false, 'put right once is enough');
});

test('every common question can be reached and gets its own answer', async () => {
  for (const locale of ['vi', 'en']) {
    const talk = new AskPartner(locale);
    let turn = talk.open();
    let asked = 0;
    while (!turn.done) {
      assert.ok(turn.choose);
      const pick = turn.hints[0];
      turn = await talk.answer(pick);
      assert.equal(turn.line.en, QUESTIONS.find(x => x.q[locale] === pick).a.en);
      asked++;
    }
    assert.equal(asked, QUESTIONS.length);
  }
  const talk = new AskPartner('vi');
  const first = talk.open().hints;
  assert.equal(talk.others().filter(x => first.includes(x)).length, 0);
});

test('she starts with a topic she has not used lately', () => {
  const seen = TALK_TOPICS.map(() => { const x = nextTopic(); rememberTopic(x.id); return x.id; });
  assert.deepEqual(seen, TALK_TOPICS.map(x => x.id));
  assert.equal(nextTopic().id, TALK_TOPICS[0].id);
});
