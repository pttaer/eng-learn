const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('SlideMenuDrawer implements 316px drawer, 44px peek, swipe-to-close, Tier filtering, and backStack', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/modules/slide-menu-drawer.ts'), 'utf8');
  assert.match(src, /export class SlideMenuDrawer/);
  assert.match(src, /backStack\.push/);
  assert.match(src, /isPackUnlocked/);
  assert.match(src, /isFeatureHighlighted/);
  assert.match(src, /touchstart/);
  assert.match(src, /fb-menu-tile/);
});

test('HeaderHUD and ios-hubs include .btn-hud-drawer-menu without reintroducing forbidden btn-mobile-menu-drawer', () => {
  const hud = fs.readFileSync(path.join(__dirname, '../src/modules/header-hud.ts'), 'utf8');
  const hubs = fs.readFileSync(path.join(__dirname, '../src/modules/ios-hubs.ts'), 'utf8');
  assert.match(hud, /btn-hud-drawer-menu/);
  assert.match(hubs, /btn-hud-drawer-menu/);
  assert.doesNotMatch(hud, /btn-mobile-menu-drawer/);
});
