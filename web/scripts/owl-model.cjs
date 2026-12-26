// Gives Cô Cú an AI model. Any .gguf file works: a path, or part of a file name in tools/llm-bench/models.
//   npm run model                  list the models
//   npm run model:pc -- e2b-qat    run it on this computer and open the app in the browser with it
//   npm run model:phone -- e2b-qat copy it to the connected Android phone (the app must be installed)
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const WEB = path.join(__dirname, '..');
const BENCH = path.join(WEB, '..', 'tools', 'llm-bench');
const PORT = 18100;
const APP = 'app.englishsingularity';

const models = () => (fs.existsSync(path.join(BENCH, 'models')) ? fs.readdirSync(path.join(BENCH, 'models')) : [])
  .filter(f => f.endsWith('.gguf')).map(f => path.join(BENCH, 'models', f));
const size = f => `${(fs.statSync(f).size / 1e9).toFixed(1)} GB`;
const stop = text => { console.error(text); process.exit(1); };

function isModel(file) {
  const fd = fs.openSync(file, 'r');
  const head = Buffer.alloc(4);
  fs.readSync(fd, head, 0, 4, 0);
  fs.closeSync(fd);
  return head.toString('latin1') === 'GGUF';
}

/** The one model that `wanted` means. Loose about case and separators: "e2b qat q4" finds gemma-4-E2B-it-qat-UD-Q4_K_XL. */
function find(wanted) {
  if (!wanted) stop(`Which model?\n${models().map(m => `  ${path.basename(m)}  ${size(m)}`).join('\n')}`);
  let hits = fs.existsSync(wanted) ? [path.resolve(wanted)] : null;
  if (!hits) {
    const parts = wanted.toLowerCase().split(/[\s_-]+/);
    hits = models().filter(m => parts.every(p => path.basename(m).toLowerCase().includes(p)));
  }
  if (hits.length !== 1) stop(`${hits.length ? 'More than one model matches' : 'No model matches'} "${wanted}":\n${(hits.length ? hits : models()).map(m => `  ${path.basename(m)}`).join('\n')}`);
  if (!isModel(hits[0])) stop(`${hits[0]} is not a GGUF model.`);
  return hits[0];
}

async function onComputer(model) {
  const exe = [process.env.LLAMA_SERVER, path.join(BENCH, 'runtime', 'b13714', 'llama-server.exe')].find(p => p && fs.existsSync(p));
  if (!exe) stop('llama-server was not found. Set LLAMA_SERVER to its path.');
  if (os.freemem() < fs.statSync(model).size) console.warn(`Careful: only ${(os.freemem() / 1e9).toFixed(1)} GB of memory is free. Close other programs, or stop the benchmark.`);
  const server = spawn(exe, ['-m', model, '--host', '127.0.0.1', '--port', String(PORT), '-c', '2048', '-np', '1', '--jinja', '--no-ui', '--cache-ram', '0'],
    { stdio: ['ignore', 'ignore', 'ignore'] });
  let gone = false;
  server.on('exit', () => { gone = true; });
  process.on('exit', () => server.kill());
  process.on('SIGINT', () => process.exit(0));
  process.stdout.write(`Loading ${path.basename(model)} `);
  for (;;) {
    if (gone) stop('\nThe model could not be loaded. It may need more memory than is free.');
    if (await fetch(`http://127.0.0.1:${PORT}/health`).then(r => r.ok, () => false)) break;
    process.stdout.write('.');
    await new Promise(r => setTimeout(r, 1000));
  }
  console.log(' ready. Press Ctrl+C to stop.');
  if (process.argv.includes('--server-only')) return;
  const vite = spawn(process.execPath, [path.join(WEB, 'node_modules', 'vite', 'bin', 'vite.js'), '--open', '/#tutor'],
    { cwd: WEB, stdio: 'inherit', env: { ...process.env, OWL_SERVER: `http://127.0.0.1:${PORT}` } });
  vite.on('exit', code => process.exit(code ?? 0));
}

function onPhone(model) {
  const sdk = process.env.ANDROID_HOME || path.join(os.homedir(), 'AppData', 'Local', 'Android', 'Sdk');
  const exe = path.join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
  const adb = (args, show) => {
    const r = spawnSync(exe, args, { encoding: 'utf8', stdio: show ? 'inherit' : 'pipe' });
    if (r.status !== 0) stop(`adb ${args[0]} failed. ${r.stderr ?? ''}`);
    return r.stdout ?? '';
  };
  const devices = adb(['devices']).split('\n').slice(1).filter(l => /\tdevice\s*$/.test(l));
  if (devices.length !== 1) stop(devices.length ? 'More than one phone is connected. Unplug the others.' : 'No phone found. Connect it by USB and turn on USB debugging.');
  if (!adb(['shell', 'pm', 'list', 'packages', APP]).includes(APP)) stop('Install the app on the phone and open it once first.');
  const dir = `/sdcard/Android/data/${APP}/files/models`;
  const name = path.basename(model).replace(/[^A-Za-z0-9._-]/g, '_');
  adb(['shell', 'am', 'force-stop', APP]);
  adb(['shell', 'mkdir', '-p', dir]);
  // Under another name until it is whole, so the app never loads half a file
  adb(['push', model, `${dir}/${name}.part`], true);
  adb(['shell', `mv ${dir}/${name}.part ${dir}/new && rm -f ${dir}/*.gguf && mv ${dir}/new ${dir}/${name}`]);
  adb(['shell', 'monkey', '-p', APP, '-c', 'android.intent.category.LAUNCHER', '1']);
  console.log(`${name} is on the phone. Tap the owl to talk.`);
}

if (require.main === module) {
  const [where, ...rest] = process.argv.slice(2);
  const wanted = rest.filter(a => !a.startsWith('--')).join(' ');
  if (where === 'pc') void onComputer(find(wanted));
  else if (where === 'phone') onPhone(find(wanted));
  else console.log(models().map(m => `${path.basename(m)}  ${size(m)}`).join('\n') || `No .gguf file in ${path.join(BENCH, 'models')}`);
}
