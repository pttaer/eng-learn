// The engine that runs Cô Cú's AI model on an Android phone: llama.cpp's own arm64 build, pinned and checked.
// Its debug information is dropped, which makes it several times smaller. Used by build-apk.cjs.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const VERSION = 'b13714'; // the same release tools/llm-bench measures with
const SHA256 = 'a5cc84cce8d0ff38f271a8a395880de1c7289247ef0e0672deeb88fea22a0016';
const NAME = `llama-${VERSION}-bin-android-arm64.tar.gz`;
const URL = `https://github.com/ggml-org/llama.cpp/releases/download/${VERSION}/${NAME}`;
const CACHE = path.join(__dirname, '..', 'release', 'android', `llama-${VERSION}`);
const WANTED = /^(libllama-server-impl|libllama-common|libmtmd|libllama|libggml|libggml-base|libggml-cpu-android_.+)\.so$/;

/** Keeps the parts of a 64-bit ELF file that are loaded into memory, with the section list Android's linker insists on. */
function strip(file) {
  const src = fs.readFileSync(file);
  const n = o => Number(src.readBigUInt64LE(o));
  if (src.readUInt32BE(0) !== 0x7f454c46 || src[4] !== 2) throw new Error(`${file} is not a 64-bit ELF file`);
  const [phoff, shoff] = [n(32), n(40)];
  const [phnum, shnum, shstrndx] = [src.readUInt16LE(56), src.readUInt16LE(60), src.readUInt16LE(62)];
  let end = phoff + phnum * 56;
  for (let i = 0; i < phnum; i++) end = Math.max(end, n(phoff + i * 56 + 8) + n(phoff + i * 56 + 32));
  const head = i => src.subarray(shoff + i * 64, shoff + i * 64 + 64);
  const namesAt = Number(head(shstrndx).readBigUInt64LE(24));
  const nameOf = i => { const at = namesAt + head(i).readUInt32LE(0); return src.toString('latin1', at, src.indexOf(0, at)); };
  const kept = [0];
  for (let i = 1; i < shnum; i++) if (head(i).readBigUInt64LE(8) & 2n) kept.push(i); // SHF_ALLOC

  let names = '\0';
  const heads = kept.map(i => {
    const h = Buffer.from(head(i));
    if (i) { h.writeUInt32LE(names.length, 0); names += `${nameOf(i)}\0`; }
    h.writeUInt32LE(Math.max(0, kept.indexOf(h.readUInt32LE(40))), 40);
    if (h.readUInt32LE(4) === 4 || h.readUInt32LE(4) === 9) h.writeUInt32LE(Math.max(0, kept.indexOf(h.readUInt32LE(44))), 44);
    return h;
  });
  const own = Buffer.alloc(64);
  own.writeUInt32LE(names.length, 0);
  names += '.shstrtab\0';
  own.writeUInt32LE(3, 4); // SHT_STRTAB
  own.writeBigUInt64LE(BigInt(end), 24);
  own.writeBigUInt64LE(BigInt(names.length), 32);
  own.writeBigUInt64LE(1n, 48);
  const pad = (8 - ((end + names.length) % 8)) % 8;
  const out = Buffer.concat([src.subarray(0, end), Buffer.from(names, 'latin1'), Buffer.alloc(pad), ...heads, own]);
  out.writeBigUInt64LE(BigInt(end + names.length + pad), 40);
  out.writeUInt16LE(kept.length + 1, 60);
  out.writeUInt16LE(kept.length, 62);
  return out;
}

/** Folder of ready-to-package .so files. Downloads them once. */
function prepareLlama() {
  const libs = path.join(CACHE, 'arm64-v8a');
  if (fs.existsSync(path.join(libs, 'done'))) return libs;
  fs.mkdirSync(CACHE, { recursive: true });
  const archive = path.join(CACHE, NAME);
  const good = () => fs.existsSync(archive) && crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex') === SHA256;
  if (!good()) {
    console.log(`[llama] Downloading ${NAME} (85 MB)`);
    execFileSync('curl', ['-fsSL', '--retry', '4', '-o', archive, URL], { stdio: 'inherit' });
    if (!good()) throw new Error(`${NAME} does not match its checksum`);
  }
  const raw = path.join(CACHE, 'raw');
  fs.rmSync(raw, { recursive: true, force: true });
  fs.mkdirSync(raw);
  // Windows' own tar: Git's reads "C:" as a computer name
  const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'tar';
  execFileSync(tar, ['-xzf', archive, '-C', raw, '--strip-components=1']);
  fs.rmSync(libs, { recursive: true, force: true });
  fs.mkdirSync(libs);
  for (const f of fs.readdirSync(raw).filter(x => WANTED.test(x))) fs.writeFileSync(path.join(libs, f), strip(path.join(raw, f)));
  // Android only unpacks files called lib*.so, so the program gets such a name too
  fs.writeFileSync(path.join(libs, 'libllama-server.so'), strip(path.join(raw, 'llama-server')));
  fs.copyFileSync(path.join(raw, 'LICENSE'), path.join(CACHE, 'LICENSE'));
  fs.rmSync(raw, { recursive: true, force: true });
  fs.writeFileSync(path.join(libs, 'done'), VERSION);
  return libs;
}

module.exports = { prepareLlama, CACHE };
if (require.main === module) {
  const dir = prepareLlama();
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.so'));
  const mb = files.reduce((sum, f) => sum + fs.statSync(path.join(dir, f)).size, 0) / 1048576;
  console.log(`[llama] ${files.length} files, ${mb.toFixed(1)} MB in ${dir}`);
}
