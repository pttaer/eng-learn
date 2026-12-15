// web/scripts/verify-android-tts-bridge.cjs
// Verifies Android WebView native TTS bridge, media playback settings, and IELTS AudioSynthesizer init.

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const ts = require('typescript');

const WEB = path.join(__dirname, '..');
const SRC = path.join(WEB, 'src');

function loadTs(filePath, deps = {}) {
  const raw = fs.readFileSync(filePath, 'utf8');
  const code = ts.transpileModule(raw, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  }).outputText;
  const mod = { exports: {} };
  const customRequire = (id) => {
    if (deps[id]) return deps[id];
    if (id.startsWith('./') || id.startsWith('../')) {
      const resolved = path.resolve(path.dirname(filePath), id);
      const candidates = [resolved, resolved + '.ts', resolved + '.js', path.join(resolved, 'index.ts')];
      for (const c of candidates) {
        if (fs.existsSync(c)) return loadTs(c, deps);
      }
    }
    return require(id);
  };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, customRequire);
  return mod.exports;
}

// 1. Static Android Shell & IELTS Entrypoint Invariants
const mainActivity = fs.readFileSync(
  path.join(WEB, 'android', 'src', 'app', 'englishsingularity', 'MainActivity.java'),
  'utf8'
);
assert(mainActivity.includes('setMediaPlaybackRequiresUserGesture(false)'), 'MainActivity must enable WebAudio/media without strict autoplay block');
assert(mainActivity.includes('public void speakText('), 'MainActivity WidgetBridge must expose speakText');
assert(mainActivity.includes('public void stopSpeak('), 'MainActivity WidgetBridge must expose stopSpeak');
assert(mainActivity.includes('public boolean isTtsAvailable('), 'MainActivity WidgetBridge must expose isTtsAvailable');
assert(mainActivity.includes('public String getTtsInfo('), 'MainActivity WidgetBridge must expose getTtsInfo');
assert(mainActivity.includes('public void setPreferredTtsVoice('), 'MainActivity WidgetBridge must expose setPreferredTtsVoice');
assert(mainActivity.includes('public boolean openTtsSettings('), 'MainActivity WidgetBridge must expose openTtsSettings');
assert(mainActivity.includes('__onNativeTtsEvent'), 'MainActivity must emit __onNativeTtsEvent callbacks to WebView');
assert(mainActivity.includes('onPermissionRequest'), 'MainActivity WebChromeClient must handle mic PermissionRequest');

const singularityMain = fs.readFileSync(path.join(SRC, 'main.ts'), 'utf8');
assert(singularityMain.includes('AudioSynthesizer.init()'), 'Singularity main.ts must initialize AudioSynthesizer for mobile AudioContext priming');

// 2. Runtime Behavioral Test in Simulated Android WebView (no window.speechSynthesis)
const spokenCalls = [];
let stopCalls = 0;

global.window = {
  addEventListener: () => {},
  removeEventListener: () => {},
  AndroidWidgetBridge: {
    isTtsAvailable: () => true,
    speakText: (text, lang, rate, pitch, utteranceId) => {
      spokenCalls.push({ text, lang, rate, pitch, utteranceId });
    },
    stopSpeak: () => {
      stopCalls++;
    },
    getTtsInfo: () => JSON.stringify({
      ready: true,
      engine: 'com.google.android.tts',
      activeVoice: 'en-gb-x-gba-local',
      activeQuality: 500,
      voices: [{ name: 'en-gb-x-gba-local', locale: 'en-GB', quality: 500, networkRequired: false }]
    }),
    setPreferredTtsVoice: () => {},
    openTtsSettings: () => true
  }
};
global.document = {
  addEventListener: () => {},
  visibilityState: 'visible'
};
global.localStorage = {
  getItem: () => null,
  setItem: () => {}
};

const { AudioSynthesizer } = loadTs(path.join(SRC, 'core', 'audio-synthesizer.ts'), {
  '../utils/storage': { StorageManager: { isSoundMuted: () => false, toggleSoundMute: () => false } },
  './haptic-engine': { HapticEngine: { trigger: () => {} } },
  './acoustic-haptics': { AcousticHaptics: { setMuted: () => {}, attachAudioContext: () => {} } }
});

assert.strictEqual(AudioSynthesizer.isSpeechSupported(), true, 'AudioSynthesizer.isSpeechSupported() must be true via AndroidWidgetBridge');

let started = false;
let ended = false;
AudioSynthesizer.speak('Ephemeral paradigm.', {
  accent: 'uk-rp',
  rate: 0.9,
  pitch: 1.05,
  onStart: () => { started = true; },
  onEnd: () => { ended = true; }
});

assert.strictEqual(spokenCalls.length, 1, 'Native bridge speakText must be invoked once');
assert.strictEqual(spokenCalls[0].text, 'Ephemeral paradigm.');
assert.strictEqual(spokenCalls[0].lang, 'en-GB');
assert.strictEqual(spokenCalls[0].rate, 0.9);
assert.strictEqual(spokenCalls[0].pitch, 1.05);

// Simulate native Android TextToSpeech utterance callbacks
global.window.__onNativeTtsEvent(spokenCalls[0].utteranceId, 'start');
assert.strictEqual(started, true, 'onStart callback must fire on native start event');
global.window.__onNativeTtsEvent(spokenCalls[0].utteranceId, 'end');
assert.strictEqual(ended, true, 'onEnd callback must fire on native end event');

AudioSynthesizer.stopSpeech();
assert.strictEqual(stopCalls, 1, 'stopSpeech must call AndroidWidgetBridge.stopSpeak()');

const ttsInfo = AudioSynthesizer.getNativeTtsInfo();
assert(ttsInfo && ttsInfo.engine === 'com.google.android.tts', 'getNativeTtsInfo must parse native TTS info JSON');

// 3. Test speakWithCadence passes full text directly on Android (no comma-chopping)
AudioSynthesizer.speakWithCadence('Hello, world. How are you?', { accent: 'uk-rp' });
assert.strictEqual(spokenCalls.length, 2, 'speakWithCadence on Android must pass full sentence in one speakText call');
assert.strictEqual(spokenCalls[1].text, 'Hello, world. How are you?');

console.log('✅ Android WebView native TTS bridge verified.');
