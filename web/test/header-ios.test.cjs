const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const hudSrc = fs.readFileSync(path.join(__dirname, '../src/modules/header-hud.ts'), 'utf8');

test('HeaderHUD implements 4-tab direct iOS navigation without route sheets or hamburger drawer', () => {
  for (const cls of ['bnav-tree', 'bnav-skills', 'bnav-words', 'bnav-me']) {
    assert.ok(hudSrc.includes(cls), `Missing bottom nav tab .${cls}`);
  }
  assert.ok(!hudSrc.includes('btn-mobile-menu-drawer'), 'Hamburger .btn-mobile-menu-drawer must be removed');
  assert.ok(!hudSrc.includes('openRouteSheet('), 'Modal route sheet openRouteSheet() must be removed');
  assert.ok(!hudSrc.includes('openMobileActionSheet('), '16-row openMobileActionSheet() must be removed');
  assert.ok(hudSrc.includes('hud-desktop-nav'), 'Desktop header must render 4-tab .hud-desktop-nav');
});

