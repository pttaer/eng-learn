// Loads the app's real TypeScript modules in Node, with an in-memory localStorage and a minimal window.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const SRC = path.join(__dirname, '..', '..', 'src');

/** `createElement` lets a test stand in for the elements that a module builds itself. */
function loadApp({ storage = {}, createElement } = {}) {
  const store = new Map(Object.entries(storage).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
    clear: () => store.clear(),
    key: (i) => [...store.keys()][i] ?? null,
    get length() { return store.size; },
  };
  const events = [];
  const target = new EventTarget();
  const window = {
    localStorage,
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    dispatchEvent: (e) => { events.push(e); return target.dispatchEvent(e); },
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    setTimeout, clearTimeout, setInterval, clearInterval,
  };
  const document = {
    documentElement: { dataset: {}, style: { setProperty() {} }, setAttribute() {}, lang: 'en' },
    addEventListener() {}, removeEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
    visibilityState: 'visible',
    ...(createElement && { createElement, body: createElement(), activeElement: null, contains: () => false }),
  };
  const cache = new Map();

  function load(file) {
    if (cache.has(file)) return cache.get(file).exports;
    const mod = { exports: {} };
    cache.set(file, mod);
    if (file.endsWith('.json')) {
      mod.exports = { __esModule: true, default: JSON.parse(fs.readFileSync(file, 'utf8')) };
      return mod.exports;
    }
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    const req = (id) => {
      if (!id.startsWith('.')) return {}; // packages such as animejs only draw; the tests never call them
      const base = path.resolve(path.dirname(file), id);
      const hit = [base, `${base}.ts`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
      if (!hit) throw new Error(`Cannot resolve ${id} from ${file}`);
      return load(hit);
    };
    new Function('module', 'exports', 'require', 'localStorage', 'window', 'document', code)(mod, mod.exports, req, localStorage, window, document);
    return mod.exports;
  }

  return { load: (rel) => load(path.join(SRC, rel)), localStorage, store, window, events };
}

module.exports = { loadApp };
