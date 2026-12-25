const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '../src/core/accent-theme.ts'), 'utf8');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (c) => {
  const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test('light-mode accents stay readable on white and on their own soft tint', () => {
  const accents = [...src.matchAll(/accentLight: '(#[0-9a-f]{6})'/g)].map((m) => m[1]);
  assert.equal(accents.length, 6);
  for (const hex of accents) {
    const c = rgb(hex);
    const tint = rgb('#f4f4f5').map((v, i) => v * 0.88 + c[i] * 0.12);
    assert.ok(ratio(c, [255, 255, 255]) >= 4.5, `${hex} on white`);
    assert.ok(ratio(c, tint) >= 4.5, `${hex} on its tint: ${ratio(c, tint).toFixed(2)}`);
  }
});
