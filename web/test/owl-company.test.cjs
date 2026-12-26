const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

const { pickCompanyLine } = loadApp().load('core/owl-company.ts');
const noon = { route: 'vocab', left: 3, hour: 12, today: '2026-12-26', lastActive: '2026-12-25', random: () => 0.9 };
const line = (over, memory = null) => pickCompanyLine({ ...noon, ...over }, memory).line;

test('she reads the moment, the most telling thing first', () => {
  assert.equal(line({}), 'go');
  assert.equal(line({ hour: 23 }), 'late');
  assert.equal(line({ hour: 3, lastActive: '2026-12-01' }), 'late');
  assert.equal(line({ hour: 4 }), 'go');
  assert.equal(line({ lastActive: '2026-12-23' }), 'back');
  assert.equal(line({ lastActive: '2026-12-24' }), 'go');
  assert.equal(line({ lastActive: '' }), 'go', 'a new learner was never away');
  assert.equal(line({ lastActive: 'broken' }), 'go');
  assert.equal(line({ left: 1 }), 'last');
});

test('she notices a second try, but says it once, and forgets overnight', () => {
  const one = pickCompanyLine(noon, null);
  const two = pickCompanyLine(noon, one.memory);
  assert.equal(two.line, 'again');
  assert.equal(line({}, two.memory), 'go');
  assert.equal(line({ today: '2026-12-27' }, two.memory), 'go');
});

test('a surprise is rare and never repeats in a day', () => {
  let memory = null;
  const seen = [];
  for (let i = 0; i < 6; i++) {
    const next = pickCompanyLine({ ...noon, route: `r${i}`, random: () => 0 }, memory);
    seen.push(next.line);
    memory = next.memory;
  }
  assert.deepEqual(seen.slice().sort(), ['go', 'go', 'hug', 'nap', 'snack', 'spin']);
  assert.equal(line({ random: () => 0.25 }), 'go');
});
