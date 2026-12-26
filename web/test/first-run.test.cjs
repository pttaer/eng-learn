const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const SRC = path.join(__dirname, '../src');
/** Loads a TypeScript file and everything it imports, sharing one module per file. */
function loader() {
  const seen = new Map();
  const load = file => {
    if (file.endsWith('.json')) return JSON.parse(fs.readFileSync(file, 'utf8'));
    if (seen.has(file)) return seen.get(file).exports;
    const mod = { exports: {} };
    seen.set(file, mod);
    const { outputText } = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
    });
    new Function('require', 'module', 'exports', outputText)(id => {
      const target = path.resolve(path.dirname(file), id);
      return load(target.endsWith('.json') ? target : `${target}.ts`);
    }, mod, mod.exports);
    return mod.exports;
  };
  return rel => load(path.join(SRC, rel));
}

function withStorage(saved) {
  const store = new Map(saved ? [['STARK_ENG_STATE', JSON.stringify(saved)]] : []);
  global.localStorage = {
    get length() { return store.size; },
    key: i => [...store.keys()][i] ?? null,
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
  };
  return loader()('utils/storage.ts').StorageManager;
}
const SKILLS = ['vocab', 'grammar', 'reading', 'listening', 'writing', 'speaking'];
const levels = Storage => SKILLS.map(skill => Storage.getSkillLevel(skill)).join(' ');
const all = level => SKILLS.map(() => level).join(' ');

test('every first lesson has five tap-to-choose questions with a Vietnamese explanation', () => {
  withStorage();
  const { starterItems, PROMPT_VI } = loader()('core/starter-set.ts');
  for (const level of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']) {
    for (const goal of ['speaking', 'listening', 'vocab', 'reading_writing']) {
      const items = starterItems(level, goal);
      assert.equal(items.length, 5, `${level} ${goal}`);
      assert.equal(new Set(items.map(i => i.id)).size, 5, `${level} ${goal} repeats a question`);
      for (const item of items) {
        assert.ok(item.options.length >= 2 && item.options[item.answer], item.id);
        assert.ok(item.whyVi, `${item.id} has no Vietnamese explanation`);
        if (level === 'A1' || level === 'A2') assert.ok(PROMPT_VI[item.id] || item.prompt.includes('___'), `${item.id} has no Vietnamese question`);
      }
    }
  }
});

test('every beginner speaking topic has a Vietnamese meaning', () => {
  const { SPEAKING_PROMPT_VI } = loader()('core/speaking-prompt-vi.ts');
  const { speaking } = JSON.parse(fs.readFileSync(path.join(SRC, 'assets/data/drills.json'), 'utf8'));
  const missing = speaking.filter(i => /^A/.test(i.cefrLevel) && !SPEAKING_PROMPT_VI[i.id]).map(i => i.id);
  assert.deepEqual(missing, []);
});

test('the chosen level reaches every skill that no check has measured', () => {
  const Storage = withStorage();
  Storage.setLearnerLevel('B1');
  assert.equal(levels(Storage), all('B1'));
});

test('learners whose skills were left on A1 by the old check-in get their chosen level back', () => {
  const Storage = withStorage({ version: 1, learnerLevel: 'C1', skillLevels: Object.fromEntries(SKILLS.map(s => [s, 'A1'])), placementDone: true });
  assert.equal(levels(Storage), all('C1'));
});

test('a measured skill keeps its level', () => {
  const skills = { vocab: 'B2', grammar: 'B1', reading: 'B2', listening: 'A2', writing: 'B1', speaking: 'A2' };
  const Storage = withStorage();
  Storage.saveSkillProfile({ overall: 'B1', skills, assessedAt: '2026-12-01T00:00:00Z' });
  Storage.setLearnerLevel('C1');
  assert.equal(levels(Storage), SKILLS.map(s => skills[s]).join(' '));
});

test('daily minutes follow the pace until the learner picks', () => {
  const Storage = withStorage();
  Storage.setOnboardingProfile({ journey: 'fresh', pace: 'light', goals: ['vocab'], completedAt: 1 });
  assert.equal(Storage.getDailyTimeBudget(), 10);
  global.localStorage.setItem('eng_daily_time_budget', '60');
  assert.equal(Storage.getDailyTimeBudget(), 60);
});
