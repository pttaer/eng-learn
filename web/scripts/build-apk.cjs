// web/scripts/build-apk.cjs
// Builds an installable debug APK from the offline phone pages, with the Android SDK build tools only
// (no Gradle, no npm dependencies). Output: web/release/android/English-Singularity-debug.apk
//
// Pipeline: phone pages -> aapt2 compile/link (manifest, resources, assets) -> javac -> d8 -> append
// classes.dex (stored) -> zipalign -> apksigner (existing debug key) -> verify.
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { prepareLlama } = require('./android-llama.cjs');
const { prepareSpeech } = require('./android-speech.cjs');

const WEB = path.join(__dirname, '..');
const ANDROID_SRC = path.join(WEB, 'android');
const OUT = path.join(WEB, 'release', 'android');
const BUILD = path.join(OUT, 'build');
const DEX_CACHE = path.join(OUT, 'dex-cache');
const CACHE_DIR = path.join(OUT, 'cache');
const AUDIO_SRC_DIR = path.join(WEB, 'public', 'audio');
const AUDIO_ZIP = path.join(CACHE_DIR, 'audio-assets.zip');
const AUDIO_SIG = path.join(CACHE_DIR, 'audio-assets.sig');
const AUDIO_META = path.join(CACHE_DIR, 'audio-assets.meta.json');
const LLAMA_ZIP = path.join(CACHE_DIR, 'llama-native.zip');
const LLAMA_SIG = path.join(CACHE_DIR, 'llama-native.sig');
const CLEAN_CACHE = process.argv.includes('--clean-cache');
const FORCE = process.argv.includes('--force');
const USE_ZOPFLI = process.argv.includes('--zopfli');

const isIelts = process.argv.includes('--app=ielts');
const APP_LABEL = isIelts ? 'IELTS-Cockpit' : 'English-Singularity';
const MANIFEST = path.join(ANDROID_SRC, isIelts ? 'AndroidManifest-ielts.xml' : 'AndroidManifest.xml');
const APK = path.join(OUT, `${APP_LABEL}-debug.apk`);

const SDK = process.env.ANDROID_HOME || path.join(os.homedir(), 'AppData', 'Local', 'Android', 'Sdk');
// Prefer the pinned SDK version; fall back to the newest one installed on this machine
function sdkDir(kind, wanted) {
  const root = path.join(SDK, kind);
  if (fs.existsSync(path.join(root, wanted))) return path.join(root, wanted);
  const newest = (fs.existsSync(root) ? fs.readdirSync(root) : [])
    .filter(d => /^(android-)?\d+(\.\d+)*$/.test(d))
    .sort((x, y) => x.localeCompare(y, 'en', { numeric: true })).pop();
  if (!newest) throw new Error(`No Android ${kind} found in ${root}`);
  console.log(`[APK] ${kind} ${wanted} is not installed, using ${newest}`);
  return path.join(root, newest);
}
const BT = sdkDir('build-tools', '35.0.0');
const PLATFORM_JAR = path.join(sdkDir('platforms', 'android-35'), 'android.jar');
const STUDIO_JBR = 'C:\\Program Files\\Android\\Android Studio\\jbr';
const JDK = fs.existsSync(STUDIO_JBR) ? STUDIO_JBR : process.env.JAVA_HOME;
const JAVA = path.join(JDK, 'bin', 'java.exe');
const JAVAC = path.join(JDK, 'bin', 'javac.exe');
const KEYTOOL = path.join(JDK, 'bin', 'keytool.exe');
const KEYSTORE = path.join(os.homedir(), '.android', 'debug.keystore');
const KS_ALIAS = 'androiddebugkey';
const KS_PASS = 'android';

const AAPT2 = path.join(BT, 'aapt2.exe');
const ZIPALIGN = path.join(BT, 'zipalign.exe');
const D8_JAR = path.join(BT, 'lib', 'd8.jar');
const APKSIGNER_JAR = path.join(BT, 'lib', 'apksigner.jar');

/** javac and d8 end before the JVM's slower, better compiler pays off. For apksigner, which hashes the whole APK, it does. */
const QUICK_JVM = ['-XX:TieredStopAtLevel=1', '-XX:+UseSerialGC'];

const MIN_SDK = 24;
const TARGET_SDK = 34;          // 35 forces edge-to-edge on Android 15 and would put the nav under the gesture bar
const VERSION_NAME = require('../package.json').version;
const VERSION_CODE = Math.floor(Date.now() / 60000); // minutes since epoch: always increases between builds

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: opts.quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit', encoding: 'utf8', ...opts });
  if (r.status !== 0) {
    const detail = (r.stderr || '') + (r.stdout || '');
    throw new Error(`${path.basename(cmd)} failed (exit ${r.status}): ${detail.slice(-1500)}`);
  }
  return r.stdout || '';
}

/** Like run(), but other steps can go on meanwhile. Resolves to what was printed when quiet. */
function start(cmd, args, opts = {}) {
  const child = spawn(cmd, args, { stdio: opts.quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit' });
  let out = '';
  let err = '';
  child.stdout?.on('data', d => { out += d; });
  child.stderr?.on('data', d => { err += d; });
  const done = new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', code => (code === 0 ? resolve(out) : reject(new Error(`${path.basename(cmd)} failed (exit ${code}): ${(err || out).slice(-1500)}`))));
  });
  done.catch(() => {}); // Reported where it is awaited
  return done;
}

function listFiles(dir, ext) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(p, ext) : (p.endsWith(ext) ? [p] : []);
  });
}

function getLatestMtime(target, skipDir) {
  let latest = 0;
  if (!fs.existsSync(target)) return latest;
  const stat = fs.statSync(target);
  if (!stat.isDirectory()) return stat.mtimeMs;
  for (const entry of fs.readdirSync(target, { withFileTypes: true })) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', 'dist', 'release', '.git'].includes(entry.name)) continue;
      if (skipDir && full === skipDir) continue;
      latest = Math.max(latest, getLatestMtime(full, skipDir));
    } else {
      latest = Math.max(latest, fs.statSync(full).mtimeMs);
    }
  }
  return latest;
}

function scanAudioDir(dir) {
  if (!fs.existsSync(dir)) return { count: 0, sig: 'none', map: {} };
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.ogg')).sort();
  const h = crypto.createHash('sha256');
  const map = {};
  for (const f of files) {
    const st = fs.statSync(path.join(dir, f));
    const entry = [st.size, Math.trunc(st.mtimeMs)];
    map[f] = entry;
    h.update(`${f}:${entry[0]}:${entry[1]}\n`);
  }
  return { count: files.length, sig: `${files.length}:${h.digest('hex')}`, map };
}

function readJson(file) {
  if (!fs.existsSync(file)) return null;
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeFileAtomic(file, content) {
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, content, 'utf8');
  fs.renameSync(tmp, file);
}

function diffAudioMaps(prevMap, curMap) {
  const update = [];
  const remove = [];
  for (const name of Object.keys(curMap)) {
    const p = prevMap[name];
    const c = curMap[name];
    if (!p || p[0] !== c[0] || p[1] !== c[1]) update.push(name);
  }
  for (const name of Object.keys(prevMap)) {
    if (!(name in curMap)) remove.push(name);
  }
  return { update, remove };
}

function getLlamaSignature(llamaDir) {
  if (!llamaDir || !fs.existsSync(llamaDir)) return 'none';
  const files = fs.readdirSync(llamaDir).filter(f => f !== 'done').sort();
  const h = crypto.createHash('sha256');
  h.update('abis:armeabi-v7a,x86,x86_64; models in owl-pack\n');
  for (const f of files) {
    const st = fs.statSync(path.join(llamaDir, f));
    h.update(`${f}:${st.size}:${Math.trunc(st.mtimeMs)}\n`);
  }
  return `${files.length}:${h.digest('hex')}`;
}

function readSig(sigFile) {
  return fs.existsSync(sigFile) ? fs.readFileSync(sigFile, 'utf8').trim() : '';
}

function writeSig(sigFile, sig) {
  fs.writeFileSync(sigFile, sig + '\n', 'utf8');
}

let python = '';
function getPython() {
  if (!python) {
    if (fs.existsSync('D:\\Python\\python.exe')) python = 'D:\\Python\\python.exe';
    else python = spawnSync('py', ['--version']).status === 0 ? 'py' : 'python';
  }
  return python;
}

function runPython(script, args, label) {
  const pyRun = spawnSync(getPython(), ['-', ...args], { input: script, encoding: 'utf8' });
  if (pyRun.status !== 0) throw new Error(`${label} failed: ${pyRun.stderr || pyRun.stdout}`);
}

const PY_ZIP_DIR = `
import os, sys, zipfile
src_dir, prefix, out_zip, mode, ext_filter = sys.argv[1:6]
compress = zipfile.ZIP_STORED if mode == 'store' else zipfile.ZIP_DEFLATED
level = None if mode == 'store' else 9
tmp = out_zip + '.tmp'
count = 0
with zipfile.ZipFile(tmp, 'w', compression=compress, allowZip64=False) as zout:
    for folder, _, files in os.walk(src_dir):
        for f in sorted(files):
            if ext_filter and not f.endswith(ext_filter):
                continue
            if f == 'done':
                continue
            full = os.path.join(folder, f)
            rel = os.path.relpath(full, src_dir).replace(os.sep, '/')
            arc = f'{prefix}{rel}' if prefix else rel
            zi = zipfile.ZipInfo(arc, (2026, 1, 1, 0, 0, 0))
            zi.compress_type = compress
            zi.external_attr = (0o755 if arc.endswith('.so') else 0o644) << 16
            with open(full, 'rb') as fp:
                if level is None:
                    zout.writestr(zi, fp.read())
                else:
                    zout.writestr(zi, fp.read(), compresslevel=level)
            count += 1
os.replace(tmp, out_zip)
print(f'cached {count} entries -> {out_zip}')
`;

// Builds or incrementally updates audio-assets.zip (ZIP_STORED, no data descriptors, ZIP32).
// Reads loose .ogg files in parallel batches to hide NTFS/Defender per-file open latency.
const PY_UPDATE_AUDIO_ZIP = `
import json, os, struct, sys, zlib
from concurrent.futures import ThreadPoolExecutor

src_dir, prefix, out_zip, plan_path = sys.argv[1:5]
with open(plan_path, 'r', encoding='utf-8') as pf:
    plan = json.load(pf)

mode = plan['mode']  # 'incremental' | 'full'
to_update = plan['update']
to_remove = set(plan['remove'])
expected_count = plan['expected_count']

DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1
CHUNK = 4 * 1024 * 1024
BATCH = 256
WORKERS = min(16, max(4, (os.cpu_count() or 4) * 2))

def read_and_crc(name):
    full = os.path.join(src_dir, name)
    with open(full, 'rb') as fp:
        data = fp.read()
    return name, data, zlib.crc32(data) & 0xFFFFFFFF

def write_stored_entry(out_fp, all_cds, out_offset, name, data, crc):
    arc = f'{prefix}{name}'
    name_bytes = arc.encode('utf-8')
    flag = 0x0800 if not arc.isascii() else 0
    size = len(data)
    lh = struct.pack('<4sHHHHHIIIHH', b'PK\\x03\\x04', 20, flag, 0, 0, DOS_DATE, crc, size, size, len(name_bytes), 0)
    out_fp.write(lh)
    out_fp.write(name_bytes)
    out_fp.write(data)
    cd = struct.pack(
        '<4sHHHHHHIIIHHHHHII',
        b'PK\\x01\\x02', 0x0314, 20, flag, 0, 0, DOS_DATE,
        crc, size, size, len(name_bytes), 0, 0, 0, 0, 0o644 << 16, out_offset
    )
    all_cds.extend(cd)
    all_cds.extend(name_bytes)
    return out_offset + len(lh) + len(name_bytes) + size

def read_existing_entries(path):
    size = os.path.getsize(path)
    with open(path, 'rb') as fp:
        tail_len = min(size, 65557)
        fp.seek(size - tail_len)
        tail = fp.read(tail_len)
        idx = tail.rfind(b'PK\\x05\\x06')
        if idx < 0:
            raise ValueError('EOCD not found')
        eocd = tail[idx:idx + 22]
        sig, disk_num, cd_disk, entries_disk, total_entries, cd_size, cd_offset, comment_len = struct.unpack('<4sHHHHIIH', eocd)
        if sig != b'PK\\x05\\x06' or disk_num != 0 or cd_disk != 0 or entries_disk != total_entries:
            raise ValueError('unsupported multi-disk zip')
        if total_entries >= 0xFFFF or cd_offset + cd_size != size - tail_len + idx or idx + 22 + comment_len != len(tail):
            raise ValueError('unsupported ZIP64 or corrupt CD')
        fp.seek(cd_offset)
        cd = fp.read(cd_size)
        entries = []
        pos = 0
        while pos < len(cd):
            if cd[pos:pos + 4] != b'PK\\x01\\x02':
                raise ValueError('invalid CD signature')
            flag_bits, method = struct.unpack_from('<HH', cd, pos + 8)
            if flag_bits & 0x08:
                raise ValueError('data descriptor not supported')
            comp_size = struct.unpack_from('<I', cd, pos + 20)[0]
            fname_len, extra_len, comment_len = struct.unpack_from('<HHH', cd, pos + 28)
            rel_offset = struct.unpack_from('<I', cd, pos + 42)[0]
            rec_end = pos + 46 + fname_len + extra_len + comment_len
            enc = 'utf-8' if (flag_bits & 0x0800) else 'cp437'
            arc = cd[pos + 46:pos + 46 + fname_len].decode(enc)
            fp.seek(rel_offset)
            lh = fp.read(30)
            if len(lh) < 30 or lh[:4] != b'PK\\x03\\x04':
                raise ValueError(f'invalid local header for {arc}')
            lfname_len, lextra_len = struct.unpack_from('<HH', lh, 26)
            entry_end = rel_offset + 30 + lfname_len + lextra_len + comp_size
            if entry_end > cd_offset:
                raise ValueError(f'entry extends past CD: {arc}')
            entries.append((rel_offset, entry_end, arc, bytearray(cd[pos:rec_end])))
            pos = rec_end
        if len(entries) != total_entries:
            raise ValueError('entry count mismatch')
    entries.sort(key=lambda e: e[0])
    return entries

tmp = out_zip + '.tmp'
all_cds = bytearray()
out_offset = 0
total_entries = 0
drop_names = {f'{prefix}{n}' for n in to_update} | {f'{prefix}{n}' for n in to_remove}

with open(tmp, 'wb') as out_fp:
    if mode == 'incremental':
        existing = read_existing_entries(out_zip)
        kept = [e for e in existing if e[2] not in drop_names]
        kept_names = {e[2] for e in kept}
        if len(kept_names) != len(kept):
            raise ValueError('duplicate entries in existing audio cache')
        # Coalesce adjacent kept entries into large sequential copies.
        runs = []
        for rel_off, end_off, arc, cd_rec in kept:
            if runs and rel_off == runs[-1][1]:
                runs[-1][1] = end_off
                runs[-1][2].append((rel_off, cd_rec))
            else:
                runs.append([rel_off, end_off, [(rel_off, cd_rec)]])
        with open(out_zip, 'rb') as in_fp:
            for run_start, run_end, items in runs:
                in_fp.seek(run_start)
                rem = run_end - run_start
                while rem > 0:
                    buf = in_fp.read(min(CHUNK, rem))
                    if not buf:
                        raise ValueError('unexpected EOF copying kept run')
                    out_fp.write(buf)
                    rem -= len(buf)
                for old_off, cd_rec in items:
                    struct.pack_into('<I', cd_rec, 42, out_offset + (old_off - run_start))
                    all_cds.extend(cd_rec)
                    total_entries += 1
                out_offset += (run_end - run_start)

    if to_update:
        with ThreadPoolExecutor(max_workers=WORKERS) as ex:
            for i in range(0, len(to_update), BATCH):
                batch = to_update[i:i + BATCH]
                for name, data, crc in ex.map(read_and_crc, batch):
                    out_offset = write_stored_entry(out_fp, all_cds, out_offset, name, data, crc)
                    total_entries += 1

    if total_entries != expected_count:
        raise ValueError(f'entry count mismatch after update ({total_entries} != {expected_count})')
    if total_entries >= 0xFFFF or out_offset + len(all_cds) + 22 >= 0xFFFFFFFF:
        raise ValueError('audio cache exceeds ZIP32 limits')
    cd_size = len(all_cds)
    out_fp.write(all_cds)
    out_fp.write(struct.pack('<4sHHHHIIH', b'PK\\x05\\x06', 0, 0, total_entries, total_entries, cd_size, out_offset, 0))

os.replace(tmp, out_zip)
print(f'{mode} audio cache: {total_entries} entries (updated {len(to_update)}, removed {len(to_remove)})')
`;

const PY_ASSEMBLE_APK = `
import mmap, os, struct, sys, zipfile

linked, dex, base_apk, out_apk = sys.argv[1:5]
extra_zips = sys.argv[5:]

# Build small base zip (linked minus classes.dex + stored classes.dex) without data descriptors.
with zipfile.ZipFile(linked, 'r') as zin, zipfile.ZipFile(base_apk, 'w', allowZip64=False) as zout:
    for item in zin.infolist():
        if item.filename == 'classes.dex':
            continue
        data = zin.read(item.filename)
        zi = zipfile.ZipInfo(item.filename, item.date_time)
        zi.external_attr = item.external_attr
        if item.compress_type == zipfile.ZIP_STORED or item.filename.endswith('.ogg'):
            zi.compress_type = zipfile.ZIP_STORED
            zout.writestr(zi, data)
        else:
            zi.compress_type = zipfile.ZIP_DEFLATED
            zout.writestr(zi, data, compresslevel=6)
    with open(dex, 'rb') as df:
        di = zipfile.ZipInfo('classes.dex', (2026, 1, 1, 0, 0, 0))
        di.compress_type = zipfile.ZIP_STORED
        zout.writestr(di, df.read())

def read_zip_parts(path):
    size = os.path.getsize(path)
    with open(path, 'rb') as fp:
        tail_len = min(size, 65557)
        fp.seek(size - tail_len)
        tail = fp.read(tail_len)
        idx = tail.rfind(b'PK\\x05\\x06')
        if idx < 0:
            raise ValueError(f'{path}: EOCD not found')
        eocd = tail[idx:idx + 22]
        if len(eocd) < 22:
            raise ValueError(f'{path}: truncated EOCD')
        sig, disk_num, cd_disk, entries_disk, total_entries, cd_size, cd_offset, comment_len = struct.unpack('<4sHHHHIIH', eocd)
        if sig != b'PK\\x05\\x06' or disk_num != 0 or cd_disk != 0 or entries_disk != total_entries:
            raise ValueError(f'{path}: unsupported multi-disk zip')
        if total_entries >= 0xFFFF or cd_offset + cd_size != size - tail_len + idx:
            raise ValueError(f'{path}: unsupported ZIP64 or corrupt CD')
        if idx + 22 + comment_len != len(tail):
            raise ValueError(f'{path}: corrupt EOCD comment length')
        fp.seek(cd_offset)
        cd = bytearray(fp.read(cd_size))
    return cd_offset, total_entries, cd

tmp_out = out_apk + '.tmp'
all_cds = bytearray()
total_entries = 0
out_offset = 0

with open(tmp_out, 'wb') as out_fp:
    for zpath in [base_apk, *extra_zips]:
        cd_offset, count, cd = read_zip_parts(zpath)
        pos = 0
        entries = []
        while pos < len(cd):
            if cd[pos:pos + 4] != b'PK\\x01\\x02':
                raise ValueError(f'{zpath}: invalid CD signature at {pos}')
            flag_bits, method = struct.unpack_from('<HH', cd, pos + 8)
            if flag_bits & 0x08:
                raise ValueError(f'{zpath}: data descriptor not supported in raw merge')
            size = struct.unpack_from('<I', cd, pos + 20)[0]
            fname_len, extra_len, comment_len = struct.unpack_from('<HHH', cd, pos + 28)
            entries.append((struct.unpack_from('<I', cd, pos + 42)[0], method, size, pos))
            pos += 46 + fname_len + extra_len + comment_len
        if len(entries) != count:
            raise ValueError(f'{zpath}: CD entry count mismatch ({len(entries)} != {count})')
        entries.sort()
        # Stored files start on a multiple of 4, which is what zipalign would do in a second pass over the whole APK
        with open(zpath, 'rb') as in_fp, mmap.mmap(in_fp.fileno(), 0, access=mmap.ACCESS_READ) as src:
            parts = []
            waiting = 0
            for lh, method, size, cd_pos in entries:
                if src[lh:lh + 4] != b'PK\\x03\\x04':
                    raise ValueError(f'{zpath}: invalid local header at {lh}')
                name_len, extra_len = struct.unpack_from('<HH', src, lh + 26)
                start = lh + 30 + name_len + extra_len
                pad = -(out_offset + start - lh) % 4 if method == 0 else 0
                struct.pack_into('<I', cd, cd_pos + 42, out_offset)
                parts.append(src[lh:lh + 28] + struct.pack('<H', extra_len + pad) + src[lh + 30:start] + bytes(pad))
                parts.append(src[start:start + size])
                out_offset += start - lh + pad + size
                waiting += size
                if waiting > 8 * 1024 * 1024:
                    out_fp.write(b''.join(parts))
                    parts = []
                    waiting = 0
            out_fp.write(b''.join(parts))
        all_cds.extend(cd)
        total_entries += count
    if total_entries >= 0xFFFF:
        raise ValueError(f'Too many APK entries ({total_entries}) for non-ZIP64 format')
    cd_size = len(all_cds)
    out_fp.write(all_cds)
    out_fp.write(struct.pack('<4sHHHHIIH', b'PK\\x05\\x06', 0, 0, total_entries, total_entries, cd_size, out_offset, 0))

os.replace(tmp_out, out_apk)
print(f'merged {total_entries} entries into {out_apk}')
`;

/** The page is ready last, so it goes behind everything else. */
const PY_ADD_PAGE = `
import sys, zipfile
page, apk = sys.argv[1:3]
with open(page, 'rb') as f, zipfile.ZipFile(apk, 'a', allowZip64=False) as z:
    info = zipfile.ZipInfo('assets/index.html', (2026, 1, 1, 0, 0, 0))
    info.compress_type = zipfile.ZIP_DEFLATED
    z.writestr(info, f.read(), compresslevel=6)
`;

let cachedAudioScan = null;
function getAudioScan() {
  if (!cachedAudioScan) cachedAudioScan = scanAudioDir(AUDIO_SRC_DIR);
  return cachedAudioScan;
}

function isApkFresh() {
  if (FORCE || CLEAN_CACHE) return false;
  if (!fs.existsSync(APK)) return false;
  const apkTime = fs.statSync(APK).mtimeMs;

  const inputs = [
    path.join(WEB, 'src'),
    path.join(WEB, 'android'),
    path.join(WEB, 'public'),
    path.join(WEB, 'index.html'),
    path.join(WEB, 'vite.config.ts'),
    path.join(__dirname, 'build-phone.cjs'),
    path.join(__dirname, 'android-llama.cjs'),
    path.join(__dirname, 'android-speech.cjs'),
    __filename
  ];
  const newestIn = Math.max(...inputs.map(p => getLatestMtime(p, AUDIO_SRC_DIR)));
  if (apkTime <= newestIn) return false;
  if (fs.existsSync(AUDIO_SRC_DIR)) {
    const audio = getAudioScan();
    if (readSig(AUDIO_SIG) !== audio.sig) return false;
    // Bootstrap per-file metadata once for caches created before incremental updates existed.
    if (!fs.existsSync(AUDIO_META) && fs.existsSync(AUDIO_ZIP)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
      writeFileAtomic(AUDIO_META, JSON.stringify(audio.map));
    }
  }
  return true;
}

// 0s Build Instant Cache Hit Check
if (isApkFresh()) {
  console.log(`⚡ [APK] Up-to-date in 0.00s! ${path.relative(WEB, APK)} (${Math.round(fs.statSync(APK).size / 1024)} KB) is cached.`);
  console.log(`⚡ [APK] Use --force to trigger a clean re-compilation.`);
  process.exit(0);
}

const t0 = Date.now();
const mark = () => {
  let prev = Date.now();
  return label => {
    const now = Date.now();
    console.log(`[APK] ${label}: ${((now - prev) / 1000).toFixed(2)}s`);
    prev = now;
  };
};
const step = mark();

(async () => {
// 1. The offline page takes longest, so everything that does not need it runs meanwhile
const phonePage = start(process.execPath, [path.join(__dirname, 'build-phone.cjs'), ...(FORCE ? ['--force'] : [])]);

// 2. Clean build tree
fs.rmSync(BUILD, { recursive: true, force: true });
const dirs = {
  res: path.join(BUILD, 'res'),
  gen: path.join(BUILD, 'gen'),
  classes: path.join(BUILD, 'classes'),
  dex: path.join(BUILD, 'dex'),
};
Object.values(dirs).forEach(d => fs.mkdirSync(d, { recursive: true }));
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(DEX_CACHE, { recursive: true });
fs.mkdirSync(CACHE_DIR, { recursive: true });

// 3. Assets do not go through aapt2: the page and the cached audio-assets.zip are merged in step 8

// 4. Resources: strings/styles from android/res, launcher icon from the PWA icon
fs.cpSync(path.join(ANDROID_SRC, 'res'), dirs.res, { recursive: true });
const mipmap = path.join(dirs.res, 'mipmap-xxxhdpi');
fs.mkdirSync(mipmap, { recursive: true });
fs.copyFileSync(path.join(WEB, 'public', 'icon-192.png'), path.join(mipmap, 'ic_launcher.png'));

// 5. aapt2 compile + link -> unsigned APK with manifest, resources and R.java
const compiledRes = path.join(BUILD, 'compiled-res.zip');
run(AAPT2, ['compile', '--dir', dirs.res, '-o', compiledRes]);
const linked = path.join(BUILD, 'linked.apk');
run(AAPT2, [
  'link', '-o', linked,
  '-I', PLATFORM_JAR,
  '--manifest', MANIFEST,
  '--custom-package', 'app.englishsingularity',
  '--min-sdk-version', String(MIN_SDK),
  '--target-sdk-version', String(TARGET_SDK),
  '--version-code', String(VERSION_CODE),
  '--version-name', VERSION_NAME,
  '--enable-sparse-encoding',
  ...(parseInt(path.basename(BT), 10) >= 34 ? ['--enable-compact-entries'] : []),
  '--java', dirs.gen,
  compiledRes,
]);
step('aapt2 compile/link');

// 6 & 7: Check DEX Cache (includes res/ and manifest so R.java ID shifts never use stale dex)
const speech = prepareSpeech();
const javaSrcFiles = listFiles(path.join(ANDROID_SRC, 'src'), '.java');
const cachedDex = path.join(DEX_CACHE, `${APP_LABEL}-classes.dex`);
const dexFile = path.join(dirs.dex, 'classes.dex');

const dexInputMtime = Math.max(
  ...javaSrcFiles.map(f => fs.statSync(f).mtimeMs),
  getLatestMtime(path.join(ANDROID_SRC, 'res')),
  getLatestMtime(MANIFEST),
  getLatestMtime(speech.jar)
);
if (fs.existsSync(cachedDex) && fs.statSync(cachedDex).mtimeMs > dexInputMtime && !FORCE) {
  fs.copyFileSync(cachedDex, dexFile);
  step('dex cache hit');
} else {
  // 6. javac (source/target 11; --release would conflict with android.jar)
  const rJavaFiles = listFiles(dirs.gen, '.java');
  run(JAVAC, [...QUICK_JVM.map(f => `-J${f}`), '-source', '11', '-target', '11', '-encoding', 'UTF-8', '-classpath', [PLATFORM_JAR, speech.jar].join(path.delimiter),
    '-d', dirs.classes, ...rJavaFiles, ...javaSrcFiles], { quiet: true });

  // 7. d8 -> classes.dex
  const classFiles = listFiles(dirs.classes, '.class');
  run(JAVA, [...QUICK_JVM, '-cp', D8_JAR, 'com.android.tools.r8.D8', '--lib', PLATFORM_JAR, '--min-api', String(MIN_SDK),
    '--output', dirs.dex, speech.jar, ...classFiles], { quiet: true });

  fs.copyFileSync(dexFile, cachedDex);
  step('javac + d8');
}

// 7b. Cache pre-rendered offline Kokoro Opus audio clips (stored uncompressed, updated incrementally)
const extraZips = [];
if (fs.existsSync(AUDIO_SRC_DIR)) {
  const audio = getAudioScan();
  if (audio.count > 0) {
    const hasZip = fs.existsSync(AUDIO_ZIP);
    const sigMatches = hasZip && readSig(AUDIO_SIG) === audio.sig;
    if (CLEAN_CACHE || !sigMatches) {
      const prevMap = (!CLEAN_CACHE && hasZip) ? readJson(AUDIO_META) : null;
      const diff = prevMap ? diffAudioMaps(prevMap, audio.map) : null;
      const useIncremental = Boolean(diff && diff.update.length <= Math.ceil(audio.count * 0.8));
      const planPath = path.join(BUILD, 'audio-plan.json');
      const runAudioUpdate = (mode, updateList, removeList) => {
        fs.writeFileSync(planPath, JSON.stringify({
          mode,
          update: updateList,
          remove: removeList,
          expected_count: audio.count,
        }), 'utf8');
        runPython(PY_UPDATE_AUDIO_ZIP, [AUDIO_SRC_DIR, 'assets/audio/', AUDIO_ZIP, planPath], 'audio cache');
      };

      if (useIncremental) {
        console.log(`[APK] Updating audio cache incrementally (+${diff.update.length} changed, -${diff.remove.length} removed)`);
        try {
          runAudioUpdate('incremental', diff.update, diff.remove);
        } catch (err) {
          console.warn(`[APK] Incremental audio cache failed (${err.message}); rebuilding in parallel`);
          runAudioUpdate('full', Object.keys(audio.map).sort(), []);
        }
        writeFileAtomic(AUDIO_META, JSON.stringify(audio.map));
        writeFileAtomic(AUDIO_SIG, audio.sig + '\n');
        step(`audio cache update (${diff.update.length} upd, ${diff.remove.length} del)`);
      } else {
        console.log(`[APK] Caching ${audio.count} Kokoro Opus audio clips (parallel) -> cache/audio-assets.zip`);
        runAudioUpdate('full', Object.keys(audio.map).sort(), []);
        writeFileAtomic(AUDIO_META, JSON.stringify(audio.map));
        writeFileAtomic(AUDIO_SIG, audio.sig + '\n');
        step('audio cache rebuild (parallel)');
      }
    } else {
      if (!fs.existsSync(AUDIO_META)) writeFileAtomic(AUDIO_META, JSON.stringify(audio.map));
      step(`audio cache hit (${audio.count} clips)`);
    }
    extraZips.push(AUDIO_ZIP);
  }
}

// 7c. Cache the programs behind Cô Cú: her AI engine, and sherpa-onnx without its models, which the app downloads (owl-pack.cjs) (compressed once at level 9; empty stubs keep non-arm64 installable)
if (!isIelts) {
  let llama = null;
  try { llama = prepareLlama(); } catch (e) { console.warn(`[APK] WARNING: built without the AI engine (${e.message})`); }
  {
    const natives = [llama, speech.libs].filter(Boolean);
    const llamaSig = natives.map(getLlamaSignature).join('+');
    if (CLEAN_CACHE || !fs.existsSync(LLAMA_ZIP) || readSig(LLAMA_SIG) !== llamaSig) {
      const nativeDir = path.join(BUILD, 'native');
      for (const dir of natives) fs.cpSync(dir, path.join(nativeDir, 'lib', 'arm64-v8a'), { recursive: true, filter: f => !/done$|libears-/.test(f) });
      for (const abi of ['armeabi-v7a', 'x86', 'x86_64']) {
        fs.mkdirSync(path.join(nativeDir, 'lib', abi), { recursive: true });
        fs.writeFileSync(path.join(nativeDir, 'lib', abi, 'libnone.so'), '');
      }
      runPython(PY_ZIP_DIR, [nativeDir, '', LLAMA_ZIP, 'deflate', ''], 'llama cache');
      writeSig(LLAMA_SIG, llamaSig);
      step('llama cache rebuild');
    } else {
      step('llama cache hit');
    }
    extraZips.push(LLAMA_ZIP);
  }
}

// 8. Assemble unsigned APK by raw-streaming cached audio + native zips onto linked base + stored classes.dex
const baseApk = path.join(BUILD, 'base.apk');
const assembled = path.join(BUILD, 'assembled.apk');
runPython(PY_ASSEMBLE_APK, [linked, dexFile, baseApk, assembled, ...extraZips], 'apk assembly');
step('apk merge + align');
await phonePage;
step('wait for the phone page');
runPython(PY_ADD_PAGE, [path.join(WEB, 'release', 'phone', 'index.html'), assembled], 'adding the page');
step('add the page');

// 9. Sign with the existing debug key.
// Zopfli (-z) only saves <0.5% on this audio-heavy APK while adding minutes; opt in via --zopfli.
let aligned = assembled;
if (USE_ZOPFLI) {
  aligned = path.join(BUILD, 'aligned.apk');
  run(ZIPALIGN, ['-z', '-p', '-f', '4', assembled, aligned]);
  step('zipalign (-z)');
}

if (!fs.existsSync(KEYSTORE)) {
  fs.mkdirSync(path.dirname(KEYSTORE), { recursive: true });
  run(KEYTOOL, ['-genkeypair', '-keystore', KEYSTORE, '-storepass', KS_PASS, '-alias', KS_ALIAS,
    '-keypass', KS_PASS, '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000',
    '-dname', 'CN=Android Debug,O=Android,C=US'], { quiet: true });
}
if (fs.existsSync(APK)) fs.rmSync(APK);
fs.rmSync(`${APK}.idsig`, { force: true });
// v1 is for Android 6 and older, below MIN_SDK, and lists every clip twice. v4 only serves `adb install --incremental`
run(JAVA, ['-jar', APKSIGNER_JAR, 'sign', '--v1-signing-enabled', 'false', '--v4-signing-enabled', 'false', '--ks', KEYSTORE, '--ks-key-alias', KS_ALIAS,
  '--ks-pass', `pass:${KS_PASS}`, '--key-pass', `pass:${KS_PASS}`, '--out', APK, aligned]);
step('apksigner sign');

// 10. Verify signature and what the manifest actually grants
const [badging] = await Promise.all([
  start(AAPT2, ['dump', 'badging', APK], { quiet: true }),
  start(JAVA, ['-jar', APKSIGNER_JAR, 'verify', APK], { quiet: true }),
  start(ZIPALIGN, ['-c', '-p', '4', APK], { quiet: true }),
]);
step('verify + badging');
const pkg = (badging.match(/package: name='([^']+)' versionCode='(\d+)' versionName='([^']*)'/) || []).slice(1);
const sdks = (badging.match(/sdkVersion:'(\d+)'|targetSdkVersion:'(\d+)'/g) || []).join(' ');
const perms = (badging.match(/uses-permission: name='([^']+)'/g) || []).map(p => p.replace(/.*name='|'$/g, ''));
console.log(`[APK] Built in ${((Date.now() - t0) / 1000).toFixed(2)}s -> ${path.relative(WEB, APK)} (${Math.round(fs.statSync(APK).size / 1024)} KB)`);
console.log(`[APK] package=${pkg[0]} versionCode=${pkg[1]} versionName=${pkg[2]} ${sdks}`);
console.log(`[APK] permissions: ${perms.length ? perms.join(', ') : 'none (fully offline)'}`);
// INTERNET is permitted solely for user-initiated downloads: Miss Owl's voice and ears (OwlPack.java) and her optional .gguf model.
})().catch(err => {
  console.error(err);
  process.exit(1);
});
