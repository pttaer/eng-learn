const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

const HOUR = 3600000;

function setup(over = {}) {
  const app = loadApp();
  const { SerlGauntletEngine } = app.load('core/serl-gauntlet-engine.ts');
  const { StorageManager } = app.load('utils/storage.ts');
  const record = SerlGauntletEngine.recordError({
    sourceModule: 'grammar', category: 'SYNTACTIC', cefrLevel: 'B1',
    prompt: 'She ___ to work every day.', learnerInput: 'She go to work every day.', expectedOutput: 'She goes to work every day.',
    explanation: 'why', ...over,
  });
  return { SerlGauntletEngine, StorageManager, record };
}

test('an answered mistake is not due again straight away', () => {
  const { SerlGauntletEngine, record } = setup();
  assert.equal(SerlGauntletEngine.getDueRecords().length, 1);
  assert.equal(SerlGauntletEngine.evaluateDrillAnswer(record.id, record.learnerInput).success, true);
  assert.equal(SerlGauntletEngine.getDueRecords().length, 0);
  assert.equal(SerlGauntletEngine.getDueRecords(Date.now() + 24 * HOUR).length, 1);
});

test('phone quotes and end punctuation do not make a right answer wrong', () => {
  const { SerlGauntletEngine, record } = setup({ learnerInput: "I don't seen it", expectedOutput: "I haven't seen it yet." });
  SerlGauntletEngine.evaluateDrillAnswer(record.id, record.learnerInput);
  assert.equal(SerlGauntletEngine.evaluateDrillAnswer(record.id, 'i haven’t seen it yet').success, true);
});

test('writing from memory allows a typo but not the same mistake or a shuffled sentence', () => {
  const answer = (text) => {
    const { SerlGauntletEngine, record } = setup();
    record.rehabStreak = 2;
    return SerlGauntletEngine.evaluateDrillAnswer(record.id, text).success;
  };
  assert.equal(answer('She goes to wrok every day'), true);
  assert.equal(answer('She go to work every day.'), false);
  assert.equal(answer('yad yreve krow ot seog ehs'), false);
});

test('clearing a mistake also resolves it in the error ledger', () => {
  const { SerlGauntletEngine, StorageManager, record } = setup();
  record.rehabStreak = 2;
  assert.equal(SerlGauntletEngine.evaluateDrillAnswer(record.id, record.expectedOutput).graduated, true);
  assert.deepEqual(Object.values(StorageManager.loadState().errorLedger.records).map(r => r.status), ['resolved']);
});

test('the gap replaces whole words only', () => {
  const { SerlGauntletEngine, record } = setup({ prompt: 'An apple a day.', learnerInput: 'a', expectedOutput: 'per' });
  record.rehabStreak = 1;
  assert.equal(SerlGauntletEngine.generateMicroDrill(record).prompt, 'An apple [ ______ ] day.');
});
