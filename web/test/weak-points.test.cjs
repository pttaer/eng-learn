const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

const encounter = (extra) => ({
  sourceModule: 'grammar', category: 'preposition', academicTitle: 'discuss', cefrLevel: 'B1',
  prompt: 'We discussed ___ the plan.', userResponse: 'about', expectedAnswer: '(nothing)', linguisticExplanation: '', passed: false, ...extra,
});

test('a right answer to something never missed does not become a weak point', () => {
  const { AdversaryRegistry } = loadApp().load('core/adversary/adversary-registry.ts');
  assert.equal(AdversaryRegistry.recordEncounter(encounter({ passed: true })), null);
  assert.equal(AdversaryRegistry.getActiveBottlenecks().length, 0);
});

test('right answers to variations clear the original weak point', () => {
  const { AdversaryRegistry } = loadApp().load('core/adversary/adversary-registry.ts');
  const { id } = AdversaryRegistry.recordEncounter(encounter());
  for (let i = 0; i < 9; i++) {
    assert.equal(AdversaryRegistry.getActiveBottlenecks().length, 1);
    AdversaryRegistry.recordEncounter(encounter({ bottleneckId: id, prompt: `Variation ${i}`, passed: true }));
  }
  assert.equal(AdversaryRegistry.getActiveBottlenecks().length, 0);
});
