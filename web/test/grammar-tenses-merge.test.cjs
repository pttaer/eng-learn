const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const grammarSrc = fs.readFileSync(path.join(__dirname, '../src/modules/grammar-dossier.ts'), 'utf8');

test('GrammarDossier embeds TensesDossier with syntax/tenses switcher', () => {
  assert.ok(grammarSrc.includes('TensesDossier'), 'GrammarDossier must import/embed TensesDossier');
  assert.ok(grammarSrc.includes('setSection('), 'GrammarDossier must expose setSection()');
  assert.ok(grammarSrc.includes('ios-segmented-control'), 'GrammarDossier must render .ios-segmented-control');
});

