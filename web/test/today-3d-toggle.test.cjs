const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const treeSrc = fs.readFileSync(path.join(__dirname, '../src/modules/skill-tree-view.ts'), 'utf8');

test('SkillTreeView supports deck | map | 3d modes', () => {
  assert.ok(treeSrc.includes("'map' | 'deck' | '3d'"), 'viewMode union must include 3d');
  assert.ok(treeSrc.includes('setViewMode('), 'SkillTreeView must expose setViewMode()');
});

