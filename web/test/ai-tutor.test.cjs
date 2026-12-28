const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

const tutor = loadApp().load('core/ai-tutor.ts');
const show = (marks) => marks.map(m => ({ same: m.text, cut: `-${m.text}`, add: `+${m.text}` })[m.kind]).join(' | ');
const signal = () => new AbortController().signal;

test('a sentence is marked word by word, cuts before insertions', () => {
  assert.equal(show(tutor.markSentence('I am agree with you.', 'I agree with you.')), 'I | -am | agree with you.');
  assert.equal(
    show(tutor.markSentence('Yesterday I go to school and I very like it.', 'Yesterday I went to school and I really liked it.')),
    'Yesterday I | -go | +went | to school and I | -very like | +really liked | it.');
});

test('case, smart quotes and end punctuation are not mistakes', () => {
  assert.ok(tutor.isUnchanged(tutor.markSentence('i don’t know', "I don't know.")));
});

test('a chatty or unrelated model answer is not used as a correction', () => {
  assert.equal(tutor.acceptCorrection('She go home.', '"She goes home."\nBecause...'), 'She goes home.');
  assert.equal(tutor.acceptCorrection('She go home.', 'Sure! Here is a much better way that you could say the sentence today, my friend.'), null);
  assert.equal(tutor.acceptCorrection('She go home.', 'I cannot help.'), null);
  assert.equal(tutor.acceptCorrection('She go home.', ''), null);
});

test('Markdown and speaker names from the model are removed', () => {
  assert.equal(tutor.tidyAnswer('Cô Cú: She **went** home.'), 'She went home.');
});

test('only a model on this computer is ever contacted', () => {
  const used = (server) => loadApp({ storage: { eng_ai_server: server } }).load('core/ai-tutor.ts').createTutorBrain() !== null;
  assert.equal(used('http://127.0.0.1:18100/'), true);
  assert.equal(used('https://example.com'), false);
  assert.equal(used('http://127.0.0.1:1@example.com'), false);
});

test('the model answer is streamed, and a conversation never starts with the assistant', async () => {
  const sent = [];
  const rows = ['She ', 'goes home.'].map(c => `data: ${JSON.stringify({ choices: [{ delta: { content: c } }] })}\n\n`);
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (_url, init) => {
    sent.push(JSON.parse(init.body));
    return new Response(rows.join('') + 'data: [DONE]\n\n');
  };
  try {
    const brain = new tutor.LocalModelBrain('http://127.0.0.1:18100');
    assert.equal(await brain.fix('She go home.', signal()), 'She goes home.');
    const lines = Array.from({ length: 10 }, (_, i) => ({ who: i % 2 ? 'learner' : 'partner', text: `line ${i}` }));
    await brain.reply(lines, () => {}, signal());
    assert.deepEqual(sent[1].messages.map(m => m.role), ['system', 'user', 'assistant', 'user', 'assistant', 'user', 'assistant', 'user', 'assistant', 'user']);
  } finally {
    globalThis.fetch = realFetch;
  }
});
