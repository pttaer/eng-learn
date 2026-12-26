const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

/** Loads the module with a fake browser recogniser or a fake Android bridge. */
function setup(extra) {
  const app = loadApp();
  const mod = app.load('core/speech-input.ts');
  for (const k of ['AndroidWidgetBridge', 'SpeechRecognition', 'webkitSpeechRecognition', '__onNativeSpeech']) delete app.window[k];
  Object.assign(app.window, extra);
  const log = [];
  const events = { onText: x => log.push(`text ${x}`), onDone: x => log.push(`done ${x}`), onProblem: x => log.push(`problem ${x}`) };
  return { mod, log, events, window: app.window };
}

test('browser: words arrive, then one result', () => {
  let rec;
  const { mod, log, events } = setup({ webkitSpeechRecognition: class { constructor() { rec = this; } start() {} abort() {} } });
  mod.listenOnce(events);
  rec.onresult({ results: [[{ transcript: 'I am' }]] });
  rec.onresult({ results: [[{ transcript: 'I am fine' }]] });
  rec.onend();
  rec.onend();
  assert.deepEqual(log, ['text I am', 'text I am fine', 'done I am fine']);
});

test('browser: a refused microphone is reported once', () => {
  let rec;
  const { mod, log, events } = setup({ SpeechRecognition: class { constructor() { rec = this; } start() {} abort() {} } });
  mod.listenOnce(events);
  rec.onerror({ error: 'not-allowed' });
  rec.onend();
  assert.deepEqual(log, ['problem denied']);
});

test('Android: only the current listening is heard', () => {
  const ids = [];
  const { mod, log, events, window } = setup({ AndroidWidgetBridge: { isSpeechInputAvailable: () => true, startListening: (_l, id) => ids.push(id), stopListening() {} } });
  assert.ok(mod.canListen());
  mod.listenOnce(events)();
  mod.listenOnce(events);
  window.__onNativeSpeech(ids[0], 'final', 'old');
  window.__onNativeSpeech(ids[1], 'partial', 'hel');
  window.__onNativeSpeech(ids[1], 'final', 'hello');
  assert.deepEqual(log, ['text hel', 'text hello', 'done hello']);
});

test('an older Android app without speech input shows no microphone', () => {
  const { mod } = setup({ AndroidWidgetBridge: {}, webkitSpeechRecognition: class {} });
  assert.equal(mod.canListen(), false);
});
