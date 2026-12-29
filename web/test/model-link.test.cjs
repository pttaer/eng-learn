const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

const row = text => `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}`;

/** A phone whose model answers with `script(id, send)`. */
function phone(script, status = { supported: true, name: 'any-model.gguf', bytes: 2e9, importing: -1 }) {
  const app = loadApp();
  const calls = [];
  app.window.AndroidOwlModel = {
    status: () => JSON.stringify(status),
    choose: () => calls.push('choose'), remove: () => calls.push('remove'), warm: () => calls.push('warm'),
    stop: id => calls.push(`stop ${id}`),
    ask: (id, body) => { calls.push(JSON.parse(body)); script?.(id, (type, text = '') => app.window.__onOwlModel(id, type, text)); },
  };
  return { app, calls, tutor: app.load('core/ai-tutor.ts'), link: app.load('core/model-link.ts') };
}

test('any model file on the phone is used without further setup', async () => {
  const { tutor, calls } = phone((_id, send) => { send('line', row('She ')); setTimeout(() => { send('line', row('goes home.')); send('line', 'data: [DONE]'); send('end'); }, 5); });
  const brain = tutor.createTutorBrain();
  assert.equal(await brain.fix('She go home.', new AbortController().signal), 'She goes home.');
  assert.equal(calls[0].chat_template_kwargs.enable_thinking, false);
  assert.equal(calls.length, 1, 'a finished answer is not stopped');
});

test('without a model, or on a phone that cannot run one, there is nothing to ask', () => {
  assert.equal(phone(null, { supported: true, name: '', bytes: 0, importing: -1 }).tutor.createTutorBrain(), null);
  const old = phone(null, { supported: false, name: 'x.gguf' });
  assert.equal(old.tutor.createTutorBrain(), null);
  assert.equal(old.link.phoneModel(), null);
});

test('stopping reaches the phone at once', async () => {
  const { tutor, calls } = phone((_id, send) => send('line', row('Well, ')));
  const stop = new AbortController();
  const answer = tutor.createTutorBrain().ask('Why?', 'en', () => stop.abort(), stop.signal);
  await assert.rejects(answer);
  assert.match(calls.at(-1), /^stop ask_/);
});

test('a model that fails is reported, and the next question works', async () => {
  let broken = true;
  const { tutor } = phone((_id, send) => { if (broken) send('error', 'out of memory'); else { send('line', row('Because.')); send('end'); } });
  const brain = tutor.createTutorBrain();
  await assert.rejects(brain.ask('Why?', 'en', () => {}, new AbortController().signal), /out of memory/);
  broken = false;
  assert.equal(await brain.ask('Why?', 'en', () => {}, new AbortController().signal), 'Because.');
});

test('her voice and ears: offered only where they can run, and news reaches the page', () => {
  const { app, link } = phone();
  assert.equal(link.speechPack(), null, 'an older app or a browser');
  let status = { supported: false };
  const calls = [];
  app.window.AndroidOwlPack = { status: () => JSON.stringify(status), download: () => calls.push('download'), cancelDownload: () => calls.push('cancel'), remove: () => calls.push('remove') };
  assert.equal(link.speechPack(), null, 'not a 64-bit ARM phone');
  status = { supported: true, ready: false, bytes: 5, downloading: -1 };
  assert.equal(link.speechPack().ready, false);
  const news = [];
  const off = link.onSpeechPackChange((...x) => news.push(x.join(' ')));
  link.onPhoneModelChange(() => news.push('model'));
  app.window.__onOwlModel('pack', 'progress', '40');
  off();
  app.window.__onOwlModel('pack', 'done', '');
  assert.deepEqual(news, ['progress 40']);
  link.downloadSpeechPack(); link.cancelSpeechPackDownload(); link.removeSpeechPack();
  assert.deepEqual(calls, ['download', 'cancel', 'remove']);
});
