const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const WEB = path.join(__dirname, '..');

function loadFontManager() {
  const raw = fs.readFileSync(path.join(WEB, 'src/core/font-preset.ts'), 'utf8');
  const code = ts.transpileModule(raw, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', code)(mod, mod.exports, require);
  return mod.exports;
}

test('FontManager defaults to auto and toggles data-font attribute safely', () => {
  const store = new Map();
  const events = [];
  const dataset = {};

  global.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
  };
  global.document = {
    documentElement: { dataset },
  };
  global.window = {
    dispatchEvent: (ev) => events.push(ev.type),
  };

  const { FontManager, FONT_PRESETS } = loadFontManager();
  assert.equal(FONT_PRESETS.length, 4);
  assert.equal(FontManager.getPreset(), 'auto');

  FontManager.setPreset('jakarta');
  assert.equal(FontManager.getPreset(), 'jakarta');
  assert.equal(dataset.font, 'jakarta');

  FontManager.setPreset('vietnam');
  assert.equal(dataset.font, 'vietnam');

  FontManager.setPreset('auto');
  assert.equal(dataset.font, undefined);
  assert.ok(events.includes('eng:font-changed'));
});

test('variables.css configures iOS native SF Pro fallback stack and offline presets', () => {
  const vars = fs.readFileSync(path.join(WEB, 'src/assets/styles/variables.css'), 'utf8');
  assert.ok(vars.includes("-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter'"));
  // 2026-12-15 polish intentionally aliased --font-mono to --font-sans for UI labels
  assert.ok(vars.includes('--font-mono: var(--font-sans);'));
  assert.ok(vars.includes('html[data-font="inter"]'));
  assert.ok(vars.includes('html[data-font="jakarta"]'));
  assert.ok(vars.includes('html[data-font="vietnam"]'));

  const fontsCss = fs.readFileSync(path.join(WEB, 'public/fonts/fonts.css'), 'utf8');
  for (const fam of ["'Inter'", "'JetBrains Mono'", "'Plus Jakarta Sans'", "'Be Vietnam Pro'"]) {
    assert.ok(fontsCss.includes(fam), `fonts.css missing @font-face for ${fam}`);
  }
  const refs = [...fontsCss.matchAll(/url\(\.\.\/fonts\/([^)]+)\)/g)].map((m) => m[1]);
  assert.ok(refs.length >= 15, 'Expected vendored subsets in fonts.css');
  for (const file of refs) {
    assert.ok(fs.existsSync(path.join(WEB, 'public/fonts', file)), `Missing font asset ${file}`);
  }
});
