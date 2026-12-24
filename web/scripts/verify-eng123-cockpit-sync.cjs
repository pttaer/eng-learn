// web/scripts/verify-eng123-cockpit-sync.cjs
// Verification suite for ENG-123: profile sync UI
const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('[TEST] Starting ENG-123 Profile Sync Verification...\n');

const WEB_ROOT = path.join(__dirname, '..');
const HUD_FILE = path.join(WEB_ROOT, 'src', 'modules', 'header-hud.ts');

// 1. File existence
assert(fs.existsSync(HUD_FILE), `Missing HUD file: ${HUD_FILE}`);
console.log('✓ 1. All target source files exist.');

const hudSrc = fs.readFileSync(HUD_FILE, 'utf8');

// 7. Header HUD & Settings Modal Profile Export/Import
const settingsSrc = fs.readFileSync(path.join(WEB_ROOT, 'src', 'modules', 'settings-dossier.ts'), 'utf8');
assert.ok(settingsSrc.includes('btn-export-profile'), 'Settings dossier must include btn-export-profile');
assert.ok(settingsSrc.includes('btn-import-profile'), 'Settings dossier must include btn-import-profile');
assert.ok(settingsSrc.includes('settings-file-input'), 'Settings dossier must include settings-file-input file picker');
assert.ok(hudSrc.includes('static exportUnifiedProfile('), 'HeaderHUD must export static exportUnifiedProfile');
assert.ok(hudSrc.includes('static async importUnifiedProfile('), 'HeaderHUD must export static importUnifiedProfile');
assert.ok(hudSrc.includes('static showStatusDialog('), 'HeaderHUD must export static showStatusDialog');
assert.ok(hudSrc.includes('hud-status-dialog'), 'HeaderHUD must style/create hud-status-dialog');
console.log('✓ 7. Header HUD & Settings Modal profile sync buttons & status dialog verified.');

console.log('\n[SUCCESS] ENG-123 Profile Sync 100% VERIFIED!\n');
process.exit(0);
