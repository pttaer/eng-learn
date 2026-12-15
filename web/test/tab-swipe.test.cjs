const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('gesture-kit exports attachTabSwipe with modal, constellation, horizontal scroller, and edge guards', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/core/gesture-kit.ts'), 'utf8');
  assert.match(src, /export function attachTabSwipe\(/);
  assert.match(src, /EDGE_GUARD_PX/);
  assert.match(src, /skyrim-constellation-svg-wrap/);
  assert.match(src, /fb-menu-drawer-overlay/);
  assert.match(src, /scrollWidth > el\.clientWidth \+ 2/);
});

test('main.ts attaches attachTabSwipe to workspaceMount for root tabs', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/main.ts'), 'utf8');
  assert.match(src, /attachTabSwipe\s*\(\s*this\.workspaceMount/);
  assert.match(src, /isHubUnlocked/);
});
