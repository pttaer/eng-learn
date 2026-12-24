const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

const RATE = 48000;
const FRAME = 2048;

/** A voice buzz passed through the resonances of one vowel. */
function vowel(f1, f2, length = FRAME, pitch = 130, rate = RATE) {
  const total = length + 8192;
  const filter = (input, step) => {
    const out = new Float64Array(total);
    for (let i = 0; i < total; i++) out[i] = step(input, out, i);
    return out;
  };
  const resonance = (freq, width) => {
    const r = Math.exp((-Math.PI * width) / rate);
    const a = 2 * r * Math.cos((2 * Math.PI * freq) / rate);
    return (x, y, i) => x[i] + a * (y[i - 1] || 0) - r * r * (y[i - 2] || 0);
  };
  let wave = new Float64Array(total);
  for (let i = 0; i < total; i += rate / pitch) wave[Math.floor(i)] = 1;
  for (const step of [
    (x, y, i) => x[i] + 0.97 * (y[i - 1] || 0),
    (x, y, i) => x[i] + 0.9 * (y[i - 1] || 0),
    resonance(f1, 70), resonance(f2, 100), resonance(2900, 150), resonance(3700, 200),
    (x, y, i) => x[i] - 0.97 * (x[i - 1] || 0),
  ]) wave = filter(wave, step);
  const out = wave.slice(8192);
  const peak = Math.max(...out.map(Math.abs));
  return Float32Array.from(out, (v) => (v / peak) * 0.3);
}

const { measureFormants, measureTake, rmsOf } = loadApp().load('core/vowel-formants.ts');

test('the vowel lab measures the vowel that was spoken', () => {
  const vowels = { sheep: [280, 2250], ship: [400, 1920], bed: [550, 1800], bad: [750, 1660], cart: [720, 1080], pool: [310, 940] };
  for (const rate of [16000, 44100, 48000]) {
    for (const [word, [f1, f2]] of Object.entries(vowels)) {
      const got = measureFormants(vowel(f1, f2, Math.round(rate * 0.043), 130, rate), rate);
      assert.ok(got && Math.abs(got.f1 - f1) <= 80 && Math.abs(got.f2 - f2) <= 150, `${word} at ${rate} Hz: ${JSON.stringify(got)}`);
    }
  }
});

test('silence and hiss are not reported as a vowel', () => {
  assert.equal(measureFormants(new Float32Array(FRAME), RATE), null);
  let seed = 1;
  const hiss = Float32Array.from({ length: FRAME }, () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 0.2 - 0.1);
  assert.equal(measureFormants(hiss, RATE), null);
});

test('a take is measured from the recording, and an empty take has no result', () => {
  const quiet = new Float32Array(FRAME);
  const spoken = vowel(280, 2250);
  const frames = (from, count, wave) => Array.from({ length: count }, (_, i) => ({ timeMs: (from + i) * 20, rms: rmsOf(wave), formants: measureFormants(wave, RATE) }));
  const take = measureTake([...frames(0, 10, quiet), ...frames(10, 15, spoken), ...frames(25, 10, quiet)]);
  assert.equal(take.durationMs, 300);
  assert.ok(Math.abs(take.f1 - 280) <= 80);
  assert.equal(measureTake(frames(0, 30, quiet)), null);
  assert.equal(measureTake([]), null);
});

test('mouth tips for a word pair match in either order and follow the app language', () => {
  const app = loadApp();
  const { ArticulatoryBiomechanics } = app.load('core/articulatory-biomechanics.ts');
  const { I18n } = app.load('core/i18n.ts');
  assert.equal(ArticulatoryBiomechanics.getPairDifference('/æ/', '/e/')?.pairId, 'bed-bad');
  I18n.setLocale('vi');
  assert.match(ArticulatoryBiomechanics.getPairDifference('/iː/', '/ɪ/').jawDelta, /hàm/);
  assert.match(ArticulatoryBiomechanics.getProfile('/iː/').jawInstruction, /hàm/);
});
