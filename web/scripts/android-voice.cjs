// What Cô Cú reads new lines with on an Android phone, when there is no recording: Supertonic 3 (Supertone, model under
// OpenRAIL-M), for English and Vietnamese, pinned and checked. sherpa-onnx from android-speech.cjs runs it.
// Used by build-apk.cjs, run by OwlVoice.java.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const NAME = 'sherpa-onnx-supertonic-3-tts-int8-2026-05-11';
const SHA256 = '82fa96f91c4ef8abaae3a14a3f4153facf88bed821d1f7331cec2700f432c427';
const URL = `https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/${NAME}.tar.bz2`;
const CACHE = path.join(__dirname, '..', 'release', 'android', 'voice-supertonic-3');
// Android unpacks only files called lib*.so, and the voice needs real files, so the data gets such names too
const FILES = {
  'duration_predictor.int8.onnx': 'duration', 'text_encoder.int8.onnx': 'text', 'vocoder.int8.onnx': 'vocoder',
  'tts.json': 'settings', 'unicode_indexer.bin': 'letters', 'voice.bin': 'styles',
  'vector_estimator.int8.onnx': 'vector', // Last: its presence means all is there
};

/** Cô Cú's voices: [one of the ten, another], half of each. In the order of OWL_VOICES in owl-voice.ts. */
const VOICES = [[0, 0], [0, 4], [4, 2]];

/** voice.bin: two shapes of three int64 (voices first), then the floats of each, voice after voice. */
function mixVoices(file) {
  const all = fs.readFileSync(file);
  const shape = [0, 1, 2, 3, 4, 5].map(i => Number(all.readBigInt64LE(i * 8)));
  const sizes = [shape[1] * shape[2], shape[4] * shape[5]];
  if (shape[0] !== 10 || shape[3] !== 10 || all.length !== 48 + 40 * (sizes[0] + sizes[1])) throw new Error('voice.bin has changed its form');
  const out = Buffer.alloc(48 + 4 * VOICES.length * (sizes[0] + sizes[1]));
  all.copy(out, 0, 0, 48);
  out.writeBigInt64LE(BigInt(VOICES.length), 0);
  out.writeBigInt64LE(BigInt(VOICES.length), 24);
  let from = 48;
  let to = 48;
  for (const size of sizes) {
    for (const [a, b] of VOICES) {
      for (let i = 0; i < size; i++, to += 4) {
        out.writeFloatLE((all.readFloatLE(from + 4 * (a * size + i)) + all.readFloatLE(from + 4 * (b * size + i))) / 2, to);
      }
    }
    from += 40 * size;
  }
  return out;
}

/** Downloads everything once. Returns the folder of files to package as native libraries. */
function prepareVoice() {
  const libs = path.join(CACHE, 'arm64-v8a');
  const styles = path.join(libs, 'libvoice-styles.so');
  const ready = path.join(libs, `mix-${VOICES.join('-')}.done`); // build-apk.cjs leaves *done out
  if (fs.existsSync(ready)) return libs;
  fs.mkdirSync(CACHE, { recursive: true });
  const archive = path.join(CACHE, `${NAME}.tar.bz2`);
  const good = () => fs.existsSync(archive) && crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex') === SHA256;
  if (!good()) {
    console.log(`[voice] Downloading ${NAME} (129 MB)`);
    execFileSync('curl', ['-fsSL', '--retry', '4', '-o', archive, URL], { stdio: 'inherit' });
    if (!good()) throw new Error(`${NAME} does not match its checksum`);
  }
  // Windows' own tar: Git's reads "C:" as a computer name
  const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
  execFileSync(tar, ['-xjf', archive, '-C', CACHE]);
  fs.rmSync(libs, { recursive: true, force: true });
  fs.mkdirSync(libs);
  for (const [from, name] of Object.entries(FILES)) fs.copyFileSync(path.join(CACHE, NAME, from), path.join(libs, `libvoice-${name}.so`));
  fs.writeFileSync(styles, mixVoices(styles));
  fs.writeFileSync(ready, '');
  fs.rmSync(path.join(CACHE, NAME), { recursive: true, force: true });
  return libs;
}

module.exports = { prepareVoice };
