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

test('every style can be picked and unknown values fall back to slash', () => {
  const store = new Map();
  const attrs = {};
  global.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };
  global.document = { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } } };

  const { APP_SKINS, getAppSkin, setAppSkin } = loadAppSkin();
  assert.equal(getAppSkin(), 'slash');

  assert.deepEqual([...APP_SKINS], ['halo', 'metro', 'slash']);
  for (const skin of APP_SKINS) {
    setAppSkin(skin);
    assert.equal(attrs['data-skin'], skin);
    assert.equal(getAppSkin(), skin);
  }

  store.set('eng_skin', 'removed-style');
  assert.equal(getAppSkin(), 'slash');
});

test('index.html defaults to the slash style before first paint', () => {
  const html = fs.readFileSync(path.join(WEB, 'index.html'), 'utf8');
  assert.match(html, /d\.dataset\.skin = k === 'halo' \|\| k === 'metro' \? k : 'slash'/);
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
