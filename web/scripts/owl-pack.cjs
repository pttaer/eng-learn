// Packs what Cô Cú hears and speaks with into one zip that the Android app downloads once (OwlPack.java).
//   node web/scripts/owl-pack.cjs   -> web/release/owl-voice-1.zip, and the numbers OwlPack.java needs
// The same files always give the same zip. When a model changes, count NAME up here and in OwlPack.java.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync, spawnSync } = require('child_process');
const { prepareSpeech } = require('./android-speech.cjs');
const { prepareVoice } = require('./android-voice.cjs');

const NAME = 'owl-voice-1';
const OUT = path.join(__dirname, '..', 'release', `${NAME}.zip`);
const NOTICE = path.join(__dirname, 'owl-pack-notice.txt');
/** Open RAIL-M asks to hand it on with the voice. From huggingface.co/Supertone/supertonic-3. */
const VOICE_LICENCE = path.join(__dirname, 'owl-pack-voice-licence.txt');

/** The endings sherpa-onnx expects. Everything else is a model. */
const ENDINGS = { 'ears-en-tokens': 'txt', 'ears-vi-tokens': 'txt', 'voice-settings': 'json', 'voice-letters': 'bin', 'voice-styles': 'bin' };

const ZIP = `
import sys, zipfile
out, *pairs = sys.argv[1:]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for name, source in zip(pairs[::2], pairs[1::2]):
        info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.create_system = 0
        with open(source, 'rb') as f:
            data = f.read()
        # Git may have changed the line ends of our own two texts
        z.writestr(info, data.replace(b'\\r\\n', b'\\n') if name in ('NOTICE.txt', 'LICENSE-voice.txt') else data)
`;

function main() {
  const files = [['NOTICE.txt', NOTICE], ['LICENSE-voice.txt', VOICE_LICENCE]];
  for (const dir of [prepareSpeech().libs, prepareVoice()]) {
    for (const file of fs.readdirSync(dir).sort()) {
      const name = (file.match(/^lib((?:ears|voice)-.+)\.so$/) || [])[1];
      if (name) files.push([`${name}.${ENDINGS[name] || 'onnx'}`, path.join(dir, file)]);
    }
  }
  const python = spawnSync('py', ['--version']).status === 0 ? 'py' : 'python';
  execFileSync(python, ['-c', ZIP, OUT, ...files.flat()], { stdio: 'inherit' });
  const zip = fs.readFileSync(OUT);
  console.log(files.map(f => f[0]).join('\n'));
  console.log(`BYTES    ${zip.length}`);
  console.log(`UNPACKED ${files.reduce((sum, [, f]) => sum + fs.statSync(f).size, 0)}`);
  console.log(`SHA256   ${crypto.createHash('sha256').update(zip).digest('hex')}`);
}

main();
