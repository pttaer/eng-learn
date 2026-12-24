// Runs every scripts/verify-*.cjs.
const { readdirSync } = require('fs');
const { spawnSync } = require('child_process');
const path = require('path');

const files = readdirSync(__dirname).filter(f => /^verify-.*\.cjs$/.test(f));
const failed = files.filter(f => spawnSync(process.execPath, [path.join(__dirname, f)], { stdio: 'ignore', timeout: 120000 }).status !== 0);
console.log(`${files.length - failed.length}/${files.length} verify scripts passed`);
if (failed.length) {
  console.error('FAILED:\n  ' + failed.join('\n  '));
  process.exit(1);
}
