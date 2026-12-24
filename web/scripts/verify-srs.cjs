// Verification script for the SM-2 scheduler: runs the real src/core/srs-engine.ts.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const source = fs.readFileSync(path.join(__dirname, '../src/core/srs-engine.ts'), 'utf8');
const mod = { exports: {} };
new Function('module', 'exports', ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText)(mod, mod.exports);
const { SRSEngine } = mod.exports;

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const wait = card => card.dueDate - card.lastReviewed;

// Good, good, good: 1 day, 6 days, then interval x ease
let card = SRSEngine.rateCard(undefined, 'c', 'good');
assert.deepStrictEqual([card.repetitions, card.interval, wait(card)], [1, 1, DAY]);
card = SRSEngine.rateCard(card, 'c', 'good');
assert.deepStrictEqual([card.repetitions, card.interval, wait(card)], [2, 6, 6 * DAY]);
card = SRSEngine.rateCard(card, 'c', 'good');
assert.deepStrictEqual([card.repetitions, card.interval, wait(card)], [3, 15, 15 * DAY]);

// Again: back in 10 minutes, then the ladder restarts at 1 day
card = SRSEngine.rateCard(card, 'c', 'again');
assert.deepStrictEqual([card.repetitions, card.interval, card.totalLapses, card.easeFactor], [0, 0, 1, 2.3]);
assert.strictEqual(wait(card), 10 * MINUTE);
card = SRSEngine.rateCard(card, 'c', 'good');
assert.deepStrictEqual([card.repetitions, card.interval, wait(card)], [1, 1, DAY]);

// A new card must not get the same date for "again" and "good"
assert.ok(wait(SRSEngine.rateCard(undefined, 'n', 'again')) < wait(SRSEngine.rateCard(undefined, 'n', 'good')));

// Ease never drops below 1.3
let hard;
for (let i = 0; i < 20; i++) hard = SRSEngine.rateCard(hard, 'h', 'again');
assert.strictEqual(hard.easeFactor, 1.3);

// Forgotten cards return a few places later, and no card is lost
const deck = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];
assert.deepStrictEqual(SRSEngine.requeue(deck, 0), ['b', 'c', 'd', 'e', 'a', 'f', 'g']);
assert.deepStrictEqual(SRSEngine.requeue(deck, 5), ['a', 'b', 'c', 'd', 'e', 'g', 'f']);
assert.deepStrictEqual(SRSEngine.requeue(deck, 6), deck);
assert.deepStrictEqual(SRSEngine.requeue(['a'], 0), ['a']);
assert.strictEqual(deck[0], 'a', 'the original list must stay unchanged');

console.log('[TEST] SM-2 scheduler and same-session repeat PASSED!');
