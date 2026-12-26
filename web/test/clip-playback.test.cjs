const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const WEB = path.join(__dirname, '..');
const CORE = path.join(WEB, 'src', 'core');
const MANIFEST = path.join(CORE, 'kokoro-audio-manifest.ts');

function loadTs(filePath, deps = {}) {
  const code = ts.transpileModule(fs.readFileSync(filePath, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, id => {
    if (deps[id]) return deps[id];
    if (id === './vowel-formants') return {};
    throw new Error(`Unexpected import: ${id}`);
  });
  return mod.exports;
}

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

/** mode: 'loading' never starts, 'broken' fails to load, 'ok' plays and ends. */
function setup(mode, { clips = true, clipFor = text => (clips ? `./audio/${text}.ogg` : null) } = {}) {
  const spoken = [];
  const audios = [];
  global.window = global;
  global.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  global.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  const voices = [
    { name: 'Microsoft Zira', lang: 'en-US' },
    { name: 'Microsoft Hazel', lang: 'en-GB' },
    { name: 'Microsoft David', lang: 'en-US' },
    { name: 'Microsoft George', lang: 'en-GB' },
  ];
  global.speechSynthesis = {
    getVoices: () => voices,
    cancel() {},
    resume() {},
    speak(u) {
      spoken.push({ text: u.text, voice: u.voice?.name, pitch: u.pitch });
      setTimeout(() => u.onend?.(), 1);
    },
  };
  global.Audio = class {
    constructor(url) { this.url = url; audios.push(this); }
    play() {
      return new Promise((resolve, reject) => {
        this.reject = reject;
        if (mode === 'broken') setTimeout(() => reject(new Error('NotSupportedError')), 1);
        if (mode === 'ok') setTimeout(() => { resolve(); this.onended?.(); }, 1);
      });
    }
    // Browsers reject a pending play() when the element is paused
    pause() { this.reject?.(new Error('AbortError')); }
  };

  const { AudioSynthesizer } = loadTs(path.join(CORE, 'audio-synthesizer.ts'), {
    '../utils/storage': { StorageManager: { toggleSoundMute: () => true, isSoundMuted: () => false } },
    './haptic-engine': { HapticEngine: {} },
    './acoustic-haptics': { AcousticHaptics: { setMuted() {} } },
    './kokoro-audio-manifest': { getKokoroAudioUrl: clipFor },
  });
  const { DialoguePlayer } = loadTs(path.join(CORE, 'dialogue-player.ts'), {
    './audio-synthesizer': { AudioSynthesizer },
  });
  return { AudioSynthesizer, DialoguePlayer, spoken, audios };
}

const turns = [
  { speaker: 'Tom', voice: 'm', text: 'one' },
  { speaker: 'Linh', voice: 'f', text: 'two' },
  { speaker: 'Sam', voice: 'm', text: 'three' },
];

test('stopping a dialogue while its clip loads stays silent', async () => {
  const { DialoguePlayer, spoken } = setup('loading');
  DialoguePlayer.play(turns, 1);
  await wait(5);
  DialoguePlayer.stop();
  await wait(30);
  assert.deepEqual(spoken, []);
});

test('a new clip replaces a loading one without the fallback voice', async () => {
  const { AudioSynthesizer, spoken, audios } = setup('loading');
  let ended = 0;
  AudioSynthesizer.speak('first', { onEnd: () => { ended += 1; } });
  AudioSynthesizer.speak('second');
  await wait(30);
  assert.equal(audios.length, 2);
  assert.deepEqual(spoken, []);
  assert.equal(ended, 0);
  AudioSynthesizer.stopSpeech();
});

test('a clip that cannot load falls back once, with a distinct voice per speaker', async () => {
  const { DialoguePlayer, spoken } = setup('broken');
  await new Promise(resolve => DialoguePlayer.play(turns, 1, resolve));
  assert.deepEqual(spoken.map(s => s.text), ['one', 'two', 'three']);
  assert.equal(new Set(spoken.map(s => `${s.voice}|${s.pitch}`)).size, 3);
  assert.match(spoken[1].voice, /Zira|Hazel/);
});

test('a dialogue with working clips plays every turn and never uses the fallback', async () => {
  const { DialoguePlayer, spoken, audios } = setup('ok');
  await new Promise(resolve => DialoguePlayer.play(turns, 1, resolve));
  assert.equal(audios.length, 3);
  assert.deepEqual(spoken, []);
});

test('mute and voice volume reach a clip that is already playing', () => {
  const { AudioSynthesizer, audios } = setup('loading');
  AudioSynthesizer.speak('first');
  AudioSynthesizer.setVoiceVolume(0.4);
  assert.equal(audios[0].volume, 0.4);
  AudioSynthesizer.setMuted(true);
  assert.equal(audios[0].volume, 0);
  AudioSynthesizer.setMuted(false);
  assert.equal(audios[0].volume, 0.4);
  AudioSynthesizer.stopSpeech();
});

test('joined texts play one clip after another, and only when all of them are recorded', async () => {
  const recorded = ['Sure. Take a seat.', 'Is it "urgent?"'];
  const clipFor = text => (recorded.includes(text) ? text : null);
  const full = setup('ok', { clipFor });
  await new Promise(resolve => full.AudioSynthesizer.speak('Sure. Take a seat. Is it "urgent?"', { onEnd: resolve }));
  assert.deepEqual(full.audios.map(a => a.url), recorded);
  assert.deepEqual(full.spoken, []);

  const partial = setup('ok', { clipFor });
  await new Promise(resolve => partial.AudioSynthesizer.speak('Sure. Take a seat. Not recorded.', { onEnd: resolve }));
  assert.equal(partial.audios.length, 0);
  assert.equal(partial.spoken.length, 1);
});

test('stopping between joined clips plays nothing more', async () => {
  const { AudioSynthesizer, audios } = setup('loading', { clipFor: text => (/^\w+\.$/.test(text) ? text : null) });
  AudioSynthesizer.speak('One. Two.');
  AudioSynthesizer.stopSpeech();
  await wait(20);
  assert.equal(audios.length, 1);
});

test('an accent sample uses the clip of that accent, or the phone voice when there is none', async () => {
  const { AudioSynthesizer, audios, spoken } = setup('ok', { clipFor: text => (text === 'uk-rp: Hi there' ? text : null) });
  await new Promise(resolve => AudioSynthesizer.speak('Hi there', { accent: 'uk-rp', onEnd: resolve }));
  await new Promise(resolve => AudioSynthesizer.speak('Hi there', { accent: 'australian', onEnd: resolve }));
  assert.deepEqual(audios.map(a => a.url), ['uk-rp: Hi there']);
  assert.equal(spoken.length, 1);
});

test('the shipped clips and the manifest list the same files', () => {
  const listed = [...fs.readFileSync(MANIFEST, 'utf8').matchAll(/"([0-9a-f]{12})"/g)].map(m => `${m[1]}.ogg`).sort();
  const shipped = fs.readdirSync(path.join(WEB, 'public', 'audio')).filter(f => f.endsWith('.ogg')).sort();
  assert.deepEqual(shipped, listed);
});

test('every text the app reads aloud has a clip', () => {
  const { getKokoroAudioUrl } = loadTs(MANIFEST);
  const { listSpokenTexts } = require('../scripts/list-spoken-texts.cjs');
  const vocabulary = JSON.parse(fs.readFileSync(path.join(WEB, 'src', 'assets', 'data', 'vocabulary.json'), 'utf8'));
  const keys = [...listSpokenTexts().map(x => x.key), ...vocabulary.flatMap(v => [v.wordOrChunk, v.contextSentence || v.wordOrChunk])];
  const missing = [...new Set(keys.filter(key => !getKokoroAudioUrl(key)))];
  assert.equal(missing.length, 0, `${missing.length} texts have no clip, for example: ${missing.slice(0, 5).join(' | ')}`);
});

test('every listening line has a clip', () => {
  const { getKokoroAudioUrl } = loadTs(MANIFEST);
  const { samplePassages } = JSON.parse(fs.readFileSync(path.join(WEB, 'src', 'assets', 'data', 'listening.json'), 'utf8'));
  const lines = samplePassages.flatMap(p => (p.turns?.length ? p.turns.map(turn => turn.text) : [p.audioText]));
  assert.ok(lines.length > 0);
  assert.deepEqual(lines.filter(line => !getKokoroAudioUrl(line)), []);
});
