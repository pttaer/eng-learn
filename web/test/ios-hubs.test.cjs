const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const hubsPath = path.join(__dirname, '../src/modules/ios-hubs.ts');

test('ios-hubs exports SkillsHubView, WordsHubView, MeHubView, renderIosBackBar', () => {
  assert.ok(fs.existsSync(hubsPath), 'web/src/modules/ios-hubs.ts must exist');
  const src = fs.readFileSync(hubsPath, 'utf8');
  for (const sym of ['SkillsHubView', 'WordsHubView', 'MeHubView', 'renderIosBackBar']) {
    assert.ok(src.includes(sym), `Missing symbol ${sym} in ios-hubs.ts`);
  }
  assert.ok(!src.includes("window.location.href = './ielts.html'"), 'Must preserve test:boundaries');
});

