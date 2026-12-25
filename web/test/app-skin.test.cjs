const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const WEB = path.join(__dirname, '..');

function loadAppSkin() {
  const raw = fs.readFileSync(path.join(WEB, 'src/core/app-skin.ts'), 'utf8');
  const code = ts.transpileModule(raw, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, require);
  return mod.exports;
}

test('the style button cycles through every style and unknown values fall back to halo', () => {
  const store = new Map();
  const attrs = {};
  global.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };
  global.document = { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } } };

  const { getAppSkin, nextAppSkin, setAppSkin } = loadAppSkin();
  assert.equal(getAppSkin(), 'halo');

  const seen = [];
  for (let i = 0; i < 3; i++) {
    setAppSkin(nextAppSkin());
    assert.equal(attrs['data-skin'], getAppSkin());
    seen.push(getAppSkin());
  }
  assert.deepEqual(seen, ['metro', 'slash', 'halo']);

  store.set('eng_skin', 'removed-style');
  assert.equal(getAppSkin(), 'halo');
});

test('index.html restores the slash style before first paint', () => {
  const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
  assert.match(html, /k === 'slash'/);
  assert.match(html, /skin-slash\.css/);
});

test('the slash style never clips the header, which holds the bottom bar', () => {
  const css = fs.readFileSync(path.join(WEB, 'src/assets/styles/skin-slash.css'), 'utf8');
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (/\.hud-header\s*$/.test(selector)) {
      assert.doesNotMatch(body, /clip-path|overflow|transform|isolation|filter|contain/, selector.trim());
    }
  }
});
