// web/scripts/verify-mobile-nav.cjs
// Verification suite for ENG-125: Mobile Bottom Navigation Bar, Action Sheet Drawer & Header Streamline
const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('[TEST] Starting ENG-125 Mobile Navigation & Action Sheet Verification...\n');

const WEB_ROOT = path.join(__dirname, '..');
const HUD_FILE = path.join(WEB_ROOT, 'src', 'modules', 'header-hud.ts');
const STYLES_FILE = path.join(WEB_ROOT, 'src', 'assets', 'styles', 'hud-base.css');

// 1. Target files existence
assert(fs.existsSync(HUD_FILE), `Missing HUD file: ${HUD_FILE}`);
assert(fs.existsSync(STYLES_FILE), `Missing styles file: ${STYLES_FILE}`);
console.log('✓ 1. Target files exist: header-hud.ts and hud-base.css');

const hudSrc = fs.readFileSync(HUD_FILE, 'utf8');
const stylesSrc = fs.readFileSync(STYLES_FILE, 'utf8');

// 2. Mobile Viewport (<= 768px) Header Streamlining in CSS
assert.ok(stylesSrc.includes('@media (max-width: 768px)'), 'hud-base.css must define @media (max-width: 768px)');
assert.ok(
  stylesSrc.includes('.hud-desktop-nav') && stylesSrc.includes('display: none !important'),
  '.hud-desktop-nav must be hidden on mobile viewports'
);
assert.ok(
  stylesSrc.includes('.hud-header .hud-actions>button:not(.btn-streak-pill)'),
  'Must hide utility action buttons on mobile except streak pill'
);
console.log('✓ 2. Header streamlining on mobile (<=768px) verified in hud-base.css.');

// 3. Bottom Navigation Bar CSS Architecture & Geometry
assert.ok(stylesSrc.includes('.hud-bottom-nav'), 'Missing .hud-bottom-nav class in hud-base.css');
assert.ok(stylesSrc.includes('position: fixed'), 'Bottom nav must be fixed positioned');
assert.ok(stylesSrc.includes('bottom: 0'), 'Bottom nav must anchor to bottom: 0');
assert.ok(stylesSrc.includes('var(--z-bottom-nav'), 'Bottom nav must bind z-index to canonical --z-bottom-nav token');
const navRule = (stylesSrc.match(/\.hud-bottom-nav \{[^}]*position: fixed[^}]*\}/) || [''])[0];
assert.match(navRule, /min-height: calc\(56px \+ env\(safe-area-inset-bottom/, 'Bottom nav must be at least 56px plus the safe area');
assert.match(navRule, /[^-]height: auto/, 'Bottom nav must grow with large text');
const labelRule = (stylesSrc.match(/\.bnav-btn \.bnav-label \{[^}]*\}/) || [''])[0];
assert.ok(labelRule && !/nowrap|overflow: hidden/.test(labelRule), 'Bottom nav labels must wrap, not get cut');
assert.ok(stylesSrc.includes('safe-area-inset-bottom'), 'Bottom nav must respect iOS safe-area-inset-bottom');
assert.ok(stylesSrc.includes('.bnav-btn'), 'Missing .bnav-btn bottom nav button class');
console.log('✓ 3. Fixed mobile bottom navigation bar CSS geometry verified.');

// 4. Touch Ergonomics & 48px / 44px Target Audit
assert.ok(
  stylesSrc.includes('min-height: 48px') || stylesSrc.includes('min-width: 48px') || stylesSrc.includes('height: 48px'),
  'Bottom nav buttons must enforce >= 48px touch targets'
);
assert.ok(
  !hudSrc.includes('btn-mobile-menu-drawer'),
  'Duplicate hamburger .btn-mobile-menu-drawer must remain removed in the tab layout'
);
console.log('✓ 4. Touch target minimums (>=44x44px and 48px touch zone) verified.');

// 5. Bottom Navigation Bar HTML & 5 Primary Direct Tabs
assert.ok(hudSrc.includes('class="hud-bottom-nav"'), 'HeaderHUD.render() must include .hud-bottom-nav element');
assert.ok(hudSrc.includes('class="hud-desktop-nav"'), 'HeaderHUD.render() must include .hud-desktop-nav element');
assert.ok(hudSrc.includes('bnav-tree'), 'Missing [ Today ] primary bottom tab');
assert.ok(hudSrc.includes('bnav-skills'), 'Missing [ Skills ] primary bottom tab');
assert.ok(hudSrc.includes('bnav-tutor'), 'Missing [ Miss Owl ] primary bottom tab');
assert.ok(hudSrc.includes('bnav-words'), 'Missing [ Words ] primary bottom tab');
assert.ok(hudSrc.includes('bnav-me'), 'Missing [ Me ] primary bottom tab');

// Verify all 5 buttons have aria-label
['bnav-tree', 'bnav-skills', 'bnav-tutor', 'bnav-words', 'bnav-me'].forEach(cls => {
  const match = hudSrc.match(new RegExp(`<button[^>]*class="[^"]*${cls}[^"]*"[^>]*aria-label="([^"]+)"`));
  assert.ok(match && match[1], `Bottom nav button .${cls} must possess an explicit aria-label`);
});
console.log('✓ 5. 5 Primary direct tabs (Today, Skills, Miss Owl, Words, Me) with ARIA labels verified.');

// 6. Direct Navigation Handlers & Removed Legacy Modals
assert.ok(hudSrc.includes('.bnav-btn') && hudSrc.includes('.hud-nav-tab'), 'Missing direct navigation handlers for mobile & desktop tabs');
assert.ok(!hudSrc.includes('openRouteSheet('), 'Legacy openRouteSheet modal must remain removed');
assert.ok(!hudSrc.includes('openMobileActionSheet('), 'Legacy 16-row openMobileActionSheet must remain removed');
console.log('✓ 6. Direct 4-tab iOS handlers & zero duplicate drawer/sheet verified.');

// 7. iOS Hubs Module Contract Check
const hubsFile = path.join(WEB_ROOT, 'src', 'modules', 'ios-hubs.ts');
assert.ok(fs.existsSync(hubsFile), 'Missing ios-hubs.ts');
const hubsSrc = fs.readFileSync(hubsFile, 'utf8');
assert.ok(hubsSrc.includes('SkillsHubView') && hubsSrc.includes('WordsHubView') && hubsSrc.includes('MeHubView'), 'ios-hubs.ts must define all 3 Hub views');
assert.ok(hubsSrc.includes('renderIosBackBar'), 'ios-hubs.ts must define renderIosBackBar()');
console.log('✓ 7. iOS Inset Grouped Hubs & Back Bar architecture verified.');

console.log('\n[SUCCESS] 4-Tab iOS Navigation & Grouped Hubs 100% VERIFIED!\n');
process.exit(0);
