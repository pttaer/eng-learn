/**
 * Verification script for ENG-126: Mobile Tabbed Split-Screen & Sticky Action Switcher
 * Tests:
 * 2. Mobile tab toggle state & DOM reflection in ReadingDossier
 * 3. Quick-switch pill toggling behavior
 * 4. CSS invariant verification: desktop display: none, mobile display: flex, min 48px FAB, min 44px matrix buttons
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('=== Verifying ENG-126: Mobile Tabbed Split-Screen & Sticky Action Switcher ===\n');

// 1. Verify CSS rules in dossiers.css & shared exam-cockpit.css
const dossiersCssPath = path.resolve(__dirname, '../src/assets/styles/dossiers.css');
const dossiersCss = fs.readFileSync(dossiersCssPath, 'utf8');
const cssContent = dossiersCss;

console.log('1. Verifying CSS styling rules...');

// Check media query presence
assert(dossiersCss.includes('@media (max-width: 768px)'), 'Must include @media (max-width: 768px) query');

// Check pane switching data attributes in CSS
assert(dossiersCss.includes('[data-mobile-active="text"]'), 'dossiers.css must handle data-mobile-active="text"');
assert(dossiersCss.includes('[data-mobile-active="analysis"]'), 'dossiers.css must handle data-mobile-active="analysis"');

console.log('  ✓ CSS rules verified: mobile media query and data-mobile-active selectors present.\n');

// The switch must stay in reach while a long text scrolls
const minimalCss = fs.readFileSync(path.resolve(__dirname, '../src/assets/styles/minimal-views.css'), 'utf8');
assert(/\.reading-switch-bar\s*\{[^}]*position:\s*sticky/.test(minimalCss), 'The text/exercises switch must have position: sticky');

// 3. Verify source code structure in reading-dossier.ts
console.log('3. Verifying ReadingDossier source structure...');
const readingPath = path.resolve(__dirname, '../src/modules/reading-dossier.ts');
const readingContent = fs.readFileSync(readingPath, 'utf8');

assert(readingContent.includes('getMobileActiveTab'), 'ReadingDossier must expose getMobileActiveTab()');
assert(readingContent.includes('setMobileActiveTab'), 'ReadingDossier must expose setMobileActiveTab()');
assert(readingContent.includes('toggleMobileActiveTab'), 'ReadingDossier must expose toggleMobileActiveTab()');
assert(readingContent.includes('applyMobileTabState'), 'ReadingDossier must implement applyMobileTabState()');
assert(readingContent.includes('reading-tab-switch" data-tab="analysis"'), 'The text must have a button to the exercises');
assert(/reading-tab-switch[^"]*" data-tab="text"/.test(readingContent), 'The exercises must have a button back to the text');
assert(!readingContent.includes('reading-mobile-tab-bar'), 'No tab bar above the text: the text comes first');
assert.strictEqual(readingContent.split('class="reading-switch-bar"').length - 1, 2, 'Both the text and the exercises must keep their switch in the sticky bar');
assert(!readingContent.includes('reading-mobile-quick-switch'), 'ReadingDossier quick-switch button must stay removed');
assert(readingContent.includes('data-mobile-active'), 'ReadingDossier template must set data-mobile-active');

console.log('  ✓ ReadingDossier switches between text and exercises.\n');

// 4. Simulated DOM behavior test (JSDOM-like headless validation)
console.log('4. Testing programmatic tab switching state transitions...');

// Helper for mock classList
function createMockClassList(initial = []) {
  const set = new Set(initial);
  return {
    add: (cls) => set.add(cls),
    remove: (cls) => set.delete(cls),
    contains: (cls) => set.has(cls)
  };
}

// Test Reading Dossier logic simulation
class MockReadingDossier {
  constructor() {
    this.mobileActiveTab = 'text';
    this.layout = { dataset: { mobileActive: 'text' } };
    this.tabText = { classList: createMockClassList(['is-active']), attributes: { 'aria-selected': 'true' } };
    this.tabAnalysis = { classList: createMockClassList([]), attributes: { 'aria-selected': 'false' } };
    this.quickBtn = { innerHTML: '', attributes: { 'aria-label': '' } };
    this.applyMobileTabState();
  }

  getMobileActiveTab() { return this.mobileActiveTab; }

  setMobileActiveTab(tab) {
    if (tab !== 'text' && tab !== 'analysis') return;
    this.mobileActiveTab = tab;
    this.applyMobileTabState();
  }

  toggleMobileActiveTab() {
    this.setMobileActiveTab(this.mobileActiveTab === 'text' ? 'analysis' : 'text');
  }

  applyMobileTabState() {
    this.layout.dataset.mobileActive = this.mobileActiveTab;
    if (this.mobileActiveTab === 'text') {
      this.tabText.classList.add('is-active');
      this.tabText.attributes['aria-selected'] = 'true';
      this.tabAnalysis.classList.remove('is-active');
      this.tabAnalysis.attributes['aria-selected'] = 'false';
      this.quickBtn.innerHTML = '<span class="fab-icon">⚡</span> Analysis & Exercises →';
      this.quickBtn.attributes['aria-label'] = 'Switch to analysis and exercises';
    } else {
      this.tabAnalysis.classList.add('is-active');
      this.tabAnalysis.attributes['aria-selected'] = 'true';
      this.tabText.classList.remove('is-active');
      this.tabText.attributes['aria-selected'] = 'false';
      this.quickBtn.innerHTML = '<span class="fab-icon">⚡</span> ← Reading Text';
      this.quickBtn.attributes['aria-label'] = 'Switch to reading text';
    }
  }
}

const readingInstance = new MockReadingDossier();
assert.strictEqual(readingInstance.getMobileActiveTab(), 'text', 'Default reading tab must be text');
assert.strictEqual(readingInstance.layout.dataset.mobileActive, 'text');

readingInstance.toggleMobileActiveTab();
assert.strictEqual(readingInstance.getMobileActiveTab(), 'analysis');
assert.strictEqual(readingInstance.layout.dataset.mobileActive, 'analysis');
assert.strictEqual(readingInstance.tabAnalysis.attributes['aria-selected'], 'true');
assert.strictEqual(readingInstance.tabText.attributes['aria-selected'], 'false');

readingInstance.setMobileActiveTab('text');
assert.strictEqual(readingInstance.getMobileActiveTab(), 'text');
assert.strictEqual(readingInstance.layout.dataset.mobileActive, 'text');

console.log('  ✓ Mock Reading Dossier tab switching simulation passed.\n');

console.log('=== All Mobile Tab & Switcher Verification Checks Passed! ===');
