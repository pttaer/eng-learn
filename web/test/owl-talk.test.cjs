const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

const { TALK_TOPICS, ScriptedPartner, ModelPartner, fixCommonMistakes } = loadApp().load('core/owl-talk.ts');
const first = (topic = 0, tone = 'gentle') => new ScriptedPartner(TALK_TOPICS[topic], tone);

test('every suggested reply is good English and gets an answer of its own', async () => {
  const generic = [];
  for (const topic of TALK_TOPICS) {
    for (let at = 0; at < topic.steps.length; at++) {
      const step = topic.steps[at];
      for (const hint of step.hints) {
        assert.equal(fixCommonMistakes(hint), null, hint);
        const talk = new ScriptedPartner(topic, 'gentle');
        for (let i = 0; i < at; i++) await talk.answer('Hmm.');
        const turn = await talk.answer(hint);
        if (turn.line.en.startsWith(step.other.en)) generic.push(hint);
      }
    }
  }
  assert.deepEqual(generic, ['I do not know.', 'I love the word "sunshine".', 'Butterfly.']);
});

test('all lines are in both languages', () => {
  const walk = (x) => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (!x || typeof x !== 'object') return;
    if ('en' in x) assert.ok(x.en && x.vi, JSON.stringify(x));
    Object.values(x).forEach(walk);
  };
  walk(TALK_TOPICS);
});

test('a talk goes through every question and then ends', async () => {
  for (const tone of ['gentle', 'snark']) for (const topic of TALK_TOPICS) {
    const talk = new ScriptedPartner(topic, tone);
    assert.ok(talk.open().line.en.endsWith(topic.steps[0].ask.en));
    for (let i = 1; i <= topic.steps.length; i++) {
      const turn = await talk.answer('Something else.');
      assert.equal(turn.done, i === topic.steps.length);
      if (!turn.done) assert.ok(turn.line.en.endsWith(topic.steps[i].ask.en));
    }
  }
});

test('she reacts to what was said', async () => {
  assert.match((await first().answer('i’m so tired')).line.en, /^Oh no\./);
  assert.match((await first().answer('It was not bad')).line.en, /^Not bad is good/);
  assert.match((await first().answer('I love you')).line.en, /cheeks/);
});

test('Vietnamese and "say again" keep the same question', async () => {
  for (const said of ['Hôm nay mệt quá', 'Can you repeat that?']) {
    const talk = first();
    const turn = await talk.answer(said);
    assert.ok(turn.line.en.endsWith(TALK_TOPICS[0].steps[0].ask.en), said);
  }
  const turn = await first().answer('I ate phở and it was good');
  assert.ok(turn.line.en.endsWith(TALK_TOPICS[0].steps[1].ask.en));
});

test('common mistakes are put right and said back', async () => {
  const cases = {
    'I very like it': 'I really like it',
    'I am agree with you.': 'I agree with you.',
    'yesterday I go to school': 'Yesterday I went to school',
    'I eat pizza last night.': 'I ate pizza last night.',
    'I have 20 years old': 'I am 20 years old',
    'she don’t like me': "She doesn't like me",
    'I no like fish': "I don't like fish",
    'I can to cook': 'I can cook',
    'I listen music': 'I listen to music',
  };
  for (const [wrong, right] of Object.entries(cases)) assert.equal(fixCommonMistakes(wrong), right);
  const turn = await first().answer('I very like it');
  assert.equal(turn.fixed, 'I really like it');
  assert.match(turn.line.en, /^Almost! Say: I really like it\. /);
});

test('good English is never corrected', () => {
  for (const ok of [
    'I like cooking.', 'I like to eat.', 'I like play dough.'.replace('play dough', 'plays'), 'Why do I not like it?', 'Should I not know?',
    'I study what I learned yesterday.', 'I have homework from yesterday.', 'I go to work now, but yesterday I stayed home.',
    'I went home.', 'I listened to music.', 'They don’t know.', 'I have ten books.', 'I do not agree.', 'I play last.',
  ]) assert.equal(fixCommonMistakes(ok), null, ok);
});

test('with a model, a failed answer can be sent again', async () => {
  const seen = [];
  let fail = true;
  const talk = new ModelPartner({
    startScene() {},
    async reply(lines) { seen.push(lines.length); if (fail) throw new Error('offline'); return 'Nice.'; },
  }, 'gentle', 'A2');
  await assert.rejects(talk.answer('Hello', new AbortController().signal));
  fail = false;
  assert.equal((await talk.answer('Hello', new AbortController().signal)).line.en, 'Nice.');
  assert.deepEqual(seen, [2, 2]);
});
