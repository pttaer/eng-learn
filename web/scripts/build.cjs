const path = require('path');
const { spawn } = require('child_process');

const TSC_BIN = path.join(__dirname, '..', 'node_modules', 'typescript', 'bin', 'tsc');
const VITE_BIN = path.join(__dirname, '..', 'node_modules', 'vite', 'bin', 'vite.js');

function runNode(script, args, label) {
  return new Promise((resolve, reject) => {
    const t0 = Date.now();
    const p = spawn(process.execPath, [script, ...args], { stdio: 'inherit' });
    p.on('error', reject);
    p.on('close', code => {
      if (code === 0) {
        console.log(`[BUILD] ${label} finished in ${((Date.now() - t0) / 1000).toFixed(2)}s`);
        resolve(0);
      } else {
        reject(new Error(`${label} exited with code ${code}`));
      }
    });
  });
}

async function build() {
  const t0 = Date.now();
  const results = await Promise.allSettled([
    runNode(TSC_BIN, ['--noEmit'], 'tsc'),
    runNode(VITE_BIN, ['build'], 'vite build'),
  ]);
  const failed = results.filter(r => r.status === 'rejected');
  if (failed.length) {
    for (const f of failed) console.error(f.reason.message);
    process.exit(1);
  }
  console.log(`[BUILD] Done in ${((Date.now() - t0) / 1000).toFixed(2)}s`);
}

build();

