const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const filePath = path.join(__dirname, '../src/core/progressive-guide.ts');

test('progressive-guide exports tier discovery, inline tip, unlock milestone, and unlock-all toggle', () => {
  assert.ok(fs.existsSync(filePath), 'progressive-guide.ts must exist');
  const src = fs.readFileSync(filePath, 'utf8');
  for (const sym of [
    'getDiscoveryTier',
    'isFeatureHighlighted',
    'setUnlockAllTools',
    'checkAndFormatTierUnlock',
    'renderContextualTip',
    'renderWelcomeStarterBanner',
  ]) {
    assert.ok(src.includes(sym), `Missing symbol ${sym}`);
  }
});

