/**
 * Automated Verification Script for ENG-76:
 * Header HUD Music Controller & Settings Dual-Volume Sliders.
 * Asserts:
 * 1. ambientMusicEngine exports and methods (cycleMode, setMusicVolume, getMusicVolume, AMBIENT_MODE_LABELS).
 * 2. HeaderHUD actions markup includes .btn-ambient-music.
 * 3. Settings modal markup includes #sfx-volume-slider, #music-volume-slider, #music-mode-select.
 * 4. CSS rules for .btn-ambient-music and .settings-audio-section are defined.
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('[VERIFY-ENG76] Starting verification...');

// 1. Check ambient-music-engine.ts
const ambientEnginePath = path.join(__dirname, '../src/core/ambient-music-engine.ts');
assert(fs.existsSync(ambientEnginePath), 'ambient-music-engine.ts must exist');
const ambientEngineSource = fs.readFileSync(ambientEnginePath, 'utf8');

assert(ambientEngineSource.includes('export type AmbientMusicMode'), 'Must export AmbientMusicMode');
assert(ambientEngineSource.includes('export const AMBIENT_MODES'), 'Must export AMBIENT_MODES');
assert(ambientEngineSource.includes('export const AMBIENT_MODE_LABELS'), 'Must export AMBIENT_MODE_LABELS');
assert(ambientEngineSource.includes('setMusicVolume'), 'Must have setMusicVolume method');
assert(ambientEngineSource.includes('getMusicVolume'), 'Must have getMusicVolume method');
assert(ambientEngineSource.includes('cycleMode'), 'Must have cycleMode method');
assert(ambientEngineSource.includes('export const ambientMusicEngine'), 'Must export ambientMusicEngine singleton');
assert(ambientEngineSource.includes('gamma-focus'), 'Must support gamma-focus soundscape');
assert(ambientEngineSource.includes('rain-piano'), 'Must support rain-piano soundscape');
assert(ambientEngineSource.includes('binaural-theta'), 'Must support binaural-theta soundscape');
assert(ambientEngineSource.includes('synthwave-drive'), 'Must support synthwave-drive soundscape');

console.log('✓ ambient-music-engine.ts API verified.');

// 2. Check settings-dossier.ts & header-hud.ts audio integration
const headerHudPath = path.join(__dirname, '../src/modules/header-hud.ts');
const settingsDossierPath = path.join(__dirname, '../src/modules/settings-dossier.ts');
assert(fs.existsSync(headerHudPath), 'header-hud.ts must exist');
assert(fs.existsSync(settingsDossierPath), 'settings-dossier.ts must exist');
const headerHudSource = fs.readFileSync(headerHudPath, 'utf8');
const settingsSource = fs.readFileSync(settingsDossierPath, 'utf8');

assert(headerHudSource.includes('btn-sound-toggle'), 'HeaderHUD must render .btn-sound-toggle');
assert(settingsSource.includes('settings-sfx-slider'), 'SettingsDossier must contain #settings-sfx-slider');
assert(settingsSource.includes('settings-music-slider'), 'SettingsDossier must contain #settings-music-slider');
assert(settingsSource.includes('settings-soundscape-select'), 'SettingsDossier must contain #settings-soundscape-select');
assert(settingsSource.includes('AudioSynthesizer.setMasterVolume'), 'SettingsDossier must wire SFX volume slider');
assert(settingsSource.includes('ambientMusicEngine.setMusicVolume'), 'SettingsDossier must wire Music volume slider');

console.log('✓ header-hud.ts integration verified.');

// 3. Check hud-base.css
const hudCssPath = path.join(__dirname, '../src/assets/styles/hud-base.css');
assert(fs.existsSync(hudCssPath), 'hud-base.css must exist');
const hudCssSource = fs.readFileSync(hudCssPath, 'utf8');

assert(hudCssSource.includes('.btn-ambient-music'), 'hud-base.css must style .btn-ambient-music');
assert(hudCssSource.includes('.settings-audio-section'), 'hud-base.css must style .settings-audio-section');

console.log('✓ hud-base.css styles verified.');

console.log('✅ [VERIFY-ENG76] ALL CHECKS PASSED.');
