// What Cô Cú hears with on an Android phone: sherpa-onnx's own arm64 build, NVIDIA's Parakeet 110M for English
// (CC BY 4.0), zzasdf/viet_iter3_pseudo_label for Vietnamese (Apache 2.0) and Silero's speech detector (MIT), pinned
// and checked. The programs go into the APK (build-apk.cjs), the models into the pack (owl-pack.cjs). Run by OwlEars.java.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const VERSION = '2.0.4';
const RELEASES = 'https://github.com/k2-fsa/sherpa-onnx/releases/download';
const MODEL = 'sherpa-onnx-nemo-parakeet_tdt_ctc_110m-en-36000-int8';
const VIETNAMESE = 'sherpa-onnx-zipformer-vi-int8-2025-04-20';
const FILES = [
  [`v${VERSION}/sherpa-onnx-v${VERSION}-android.tar.bz2`, 'f173fd0253aba5a2258816a72dc2789e34f9a7ac27d29994e347adb9bdfe7305'],
  [`v${VERSION}/sherpa-onnx-jvm-${VERSION}.jar`, 'fcafcfc2f038d3b6837f6169fb1a1ff58fa67d75dc1461b0045a9f40669df899'],
  [`asr-models/${MODEL}.tar.bz2`, '17f945007b52ccd8b7200ffc7c5652e9e8e961dfdf479cefcabd06cf5703630b'],
  [`asr-models/${VIETNAMESE}.tar.bz2`, '48d0fdc9b3515eb9b00c4dfec2883207ee5ebe5c95b1959e7afce87fc3391938'],
  ['asr-models/silero_vad.onnx', '9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6'],
];
const CACHE = path.join(__dirname, '..', 'release', 'android', `speech-${VERSION}`);

/** Downloads everything once. Returns the Java part, and the folder of files to package as native libraries. */
function prepareSpeech() {
  const [android, jar, model, vietnamese, vad] = FILES.map(([url]) => path.join(CACHE, path.basename(url)));
  const libs = path.join(CACHE, 'arm64-v8a');
  if (fs.existsSync(path.join(libs, 'libears-vi-encoder.so'))) return { jar, libs };
  fs.mkdirSync(CACHE, { recursive: true });
  for (const [url, sha256] of FILES) {
    const file = path.join(CACHE, path.basename(url));
    const good = () => fs.existsSync(file) && crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex') === sha256;
    if (good()) continue;
    console.log(`[speech] Downloading ${path.basename(url)}`);
    execFileSync('curl', ['-fsSL', '--retry', '4', '-o', file, `${RELEASES}/${url}`], { stdio: 'inherit' });
    if (!good()) throw new Error(`${path.basename(url)} does not match its checksum`);
  }
  const raw = path.join(CACHE, 'raw');
  fs.rmSync(raw, { recursive: true, force: true });
  fs.mkdirSync(raw);
  // Windows' own tar: Git's reads "C:" as a computer name
  const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
  for (const archive of [android, model, vietnamese]) execFileSync(tar, ['-xjf', archive, '-C', raw]);
  fs.rmSync(libs, { recursive: true, force: true });
  fs.mkdirSync(libs);
  for (const so of ['libonnxruntime.so', 'libsherpa-onnx-jni.so']) fs.copyFileSync(path.join(raw, 'jniLibs', 'arm64-v8a', so), path.join(libs, so));
  // Android unpacks only files called lib*.so, and the recogniser needs real files, so the data gets such names too
  for (const [from, name] of [
    [vad, 'vad'],
    [path.join(raw, MODEL, 'model.int8.onnx'), 'en-model'],
    [path.join(raw, MODEL, 'tokens.txt'), 'en-tokens'],
    [path.join(raw, VIETNAMESE, 'tokens.txt'), 'vi-tokens'],
    [path.join(raw, VIETNAMESE, 'decoder-epoch-12-avg-8.onnx'), 'vi-decoder'],
    [path.join(raw, VIETNAMESE, 'joiner-epoch-12-avg-8.int8.onnx'), 'vi-joiner'],
    [path.join(raw, VIETNAMESE, 'encoder-epoch-12-avg-8.int8.onnx'), 'vi-encoder'], // Last: its presence means all is there
  ]) fs.copyFileSync(from, path.join(libs, `libears-${name}.so`));
  fs.rmSync(raw, { recursive: true, force: true });
  return { jar, libs };
}

module.exports = { prepareSpeech };
