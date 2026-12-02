const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '../src/modules/drills-dossier.ts'), 'utf8');

test('DrillsDossier supports direct Lab launching without showing all 5 tabs', () => {
  assert.ok(src.includes('openLab('), 'DrillsDossier must expose openLab()');
  assert.ok(src.includes('standaloneMode'), 'DrillsDossier must track standaloneMode');
});

