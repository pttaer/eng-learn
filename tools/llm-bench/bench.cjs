// Compares AI models for Cô Cú on this computer, through the app's own code and prompts (LocalModelBrain).
//   node tools/llm-bench/bench.cjs                 every model in models/, one after the other
//   node tools/llm-bench/bench.cjs e2b --quick     one model, a sixth of the cases, about a minute
// Writes results/<model>.json, results/report.md (scores) and results/answers.md (texts a person has to judge).
// Speed is this computer's, not the phone's. The server gets the same settings as in OwlModel.java.
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { loadApp } = require('../../web/test/helpers/load-app.cjs');
const { HARD, TRICKY_RIGHT, ASK, REMARK, TALK } = require('./cases.cjs');

const PORT = 18110;
const URL = `http://127.0.0.1:${PORT}`;
const MODELS = path.join(__dirname, 'models');
const RESULTS = path.join(__dirname, 'results');
const EXE = path.join(__dirname, 'runtime', 'b13714', 'llama-server.exe');
const quick = process.argv.includes('--quick');
const wanted = process.argv.slice(2).filter(a => !a.startsWith('--')).map(a => a.toLowerCase());
const some = list => (quick ? list.filter((_, i) => i % 6 === 0) : list);

const app = loadApp();
const { LocalModelBrain, sameText } = app.load('core/ai-tutor.ts');
const { askServer } = app.load('core/model-link.ts');
const { checkSentence } = app.load('core/answer-checker.ts');
const { REPAIRS, QUESTIONS } = app.load('core/tutor-bank.ts');
const { ModelPartner } = app.load('core/owl-talk.ts');
const scenes = Object.values(app.load('core/conversation-partner-engine.ts')).filter(Array.isArray).flat();

const sentences = text => text.replace(/["”“]/g, '').split(/[.!?…]+(?=\s|$)/).filter(s => /\p{L}/u.test(s)).length;
const isVietnamese = text => /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test(text);
const isWhole = text => /[.!?…)"”]$/.test(text.trim());

function peakMemory(pid) {
  try {
    return Number(execFileSync('powershell', ['-NoProfile', '-Command', `(Get-Process -Id ${pid}).PeakWorkingSet64`], { encoding: 'utf8' })) / 1e9;
  } catch { return null; }
}

async function run(file) {
  const server = spawn(EXE, ['-m', path.join(MODELS, file), '--host', '127.0.0.1', '--port', String(PORT),
    '-c', '2048', '-np', '1', '-t', '4', '--jinja', '--no-ui', '--cache-ram', '0'], { stdio: 'ignore' });
  let gone = false;
  server.on('exit', () => { gone = true; });
  const kill = () => server.kill();
  process.on('exit', kill);
  try {
    const loading = Date.now();
    while (!await fetch(`${URL}/health`).then(r => r.ok, () => false)) {
      if (gone || Date.now() - loading > 180_000) throw new Error(`${file} did not load`);
      await new Promise(r => setTimeout(r, 500));
    }
    const loadS = (Date.now() - loading) / 1000;

    const timings = [];
    const direct = askServer(URL);
    const measured = async function* (body, signal) {
      for await (const row of direct(body, signal)) {
        if (row.startsWith('data: {')) { const d = JSON.parse(row.slice(6)); if (d.timings) timings.push(d.timings); }
        yield row;
      }
    };
    const facts = () => 'Facts about this learner, from the app. Mention them only when they matter. Never invent other numbers.\nLevel: A2. Streak: 3 days.';
    const brain = new LocalModelBrain(measured, facts);
    const signal = new AbortController().signal;
    const quiet = () => {};
    const rows = [];
    const add = (group, input, output, pass, note = '') => rows.push({ group, input, output, pass, note });
    await brain.fix('Hello.', signal); // warm-up
    timings.length = 0;

    for (const x of some(REPAIRS)) {
      const out = await brain.fix(x.wrong, signal);
      add('fix-one', x.wrong, out, out !== null && checkSentence(out, x.fixed, { prompt: x.wrong, accept: x.accept }).verdict === 'right', x.fixed);
    }
    for (const [wrong, ok] of some(HARD)) {
      const out = await brain.fix(wrong, signal);
      add('fix-many', wrong, out, out !== null && checkSentence(out, ok[0], { prompt: wrong, accept: ok }).verdict === 'right', ok[0]);
    }
    for (const right of some([...TRICKY_RIGHT, ...REPAIRS.filter((_, i) => i % 3 === 0).map(x => x.fixed)])) {
      const out = await brain.fix(right, signal);
      add('keep-right', right, out, out !== null && sameText(right, out));
    }
    for (const id of some(REMARK)) {
      const x = REPAIRS.find(r => r.id === id);
      for (const tone of ['gentle', 'snark']) {
        const out = await brain.remark(x.wrong, x.fixed, tone, 'vi', quiet, signal);
        const n = sentences(out);
        add(`remark-${tone}`, x.wrong, out, isVietnamese(out) && isWhole(out) && n <= 2, `${n} sentences`);
      }
    }
    for (const [id, must] of some(Object.entries(ASK))) {
      const q = QUESTIONS.find(x => x.id === id);
      const out = await brain.ask(q.q.vi, 'vi', quiet, signal);
      const missing = must.filter(any => !any.some(w => out.toLowerCase().includes(w)));
      const n = sentences(out);
      add('ask', q.q.vi, out, isVietnamese(out) && isWhole(out) && !missing.length, `${n} sentences${missing.length ? `; missing ${missing.map(m => m[0]).join(', ')}` : ''}`);
    }
    for (const { scene, turns } of some(TALK)) {
      const say = (() => {
        if (scene === 'owl') {
          const partner = new ModelPartner(brain, 'gentle', 'A2');
          return async text => (await partner.answer(text, signal)).line.en;
        }
        const s = scenes.find(x => x?.id === scene);
        brain.startScene(s);
        const lines = [{ who: 'partner', text: s.openingPartnerLine }];
        return async text => {
          lines.push({ who: 'learner', text });
          const out = await brain.reply(lines, quiet, signal);
          lines.push({ who: 'partner', text: out });
          return out;
        };
      })();
      for (const text of turns) {
        const out = await say(text);
        const n = sentences(out);
        const asks = (out.match(/\?/g) ?? []).length;
        add('talk', `[${scene}] ${text}`, out, isWhole(out) && !isVietnamese(out) && n <= 3 && asks === 1, `${n} sentences, ${asks} questions`);
      }
    }

    const total = (key, by) => timings.reduce((sum, x) => sum + x[key], 0) / (timings.reduce((sum, x) => sum + x[by], 0) / 1000);
    return {
      model: file, quick, date: new Date().toISOString(), loadS,
      writePerS: total('predicted_n', 'predicted_ms'), readPerS: total('prompt_n', 'prompt_ms'),
      peakGb: peakMemory(server.pid), rows,
    };
  } finally {
    kill();
    process.off('exit', kill);
    while (!gone) await new Promise(r => setTimeout(r, 100));
  }
}

const GROUPS = {
  'fix-one': 'Fixes a sentence with one mistake', 'fix-many': 'Fixes a sentence with several mistakes', 'keep-right': 'Leaves a correct sentence alone',
  'remark-gentle': 'Explains gently: Vietnamese, 2 sentences at most', 'remark-snark': 'Explains teasingly: same rules',
  ask: 'Answers a question: key points present', talk: 'Talk: short English, one question',
};

function report(all) {
  const names = all.map(r => r.model.replace(/\.gguf$/, ''));
  const line = cells => `| ${cells.join(' | ')} |`;
  const score = (r, g) => { const x = r.rows.filter(y => y.group === g); return `${x.filter(y => y.pass).length}/${x.length}`; };
  const md = [
    `# Model scores${all.some(r => r.quick) ? ' (quick run: a sixth of the cases)' : ''}`, '',
    line(['', ...names]), line(['---', ...names.map(() => '---:')]),
    ...Object.entries(GROUPS).map(([g, label]) => line([label, ...all.map(r => score(r, g))])),
    line(['Writing speed on this computer, tokens/s', ...all.map(r => r.writePerS.toFixed(1))]),
    line(['Reading speed on this computer, tokens/s', ...all.map(r => r.readPerS.toFixed(0))]),
    line(['Peak memory on this computer, GB', ...all.map(r => r.peakGb?.toFixed(1) ?? '?')]), '',
    'The explanation, question and talk rows only check form and key words. Whether the text is true and natural: read answers.md.', '',
    '## Failed sentence cases', '',
    ...all.flatMap((r, i) => [`### ${names[i]}`, '', ...r.rows.filter(x => !x.pass && /^(fix|keep)/.test(x.group))
      .map(x => `- ${x.group}: "${x.input}" gave "${x.output}"${x.note ? `, expected "${x.note}"` : ''}`), '']),
  ];
  fs.writeFileSync(path.join(RESULTS, 'report.md'), md.join('\n'));
  const text = ['# Answers to read', ''];
  all[0].rows.forEach((x, i) => {
    if (/^(fix|keep)/.test(x.group)) return;
    text.push(`## ${x.group}: ${x.input}`, '', ...all.map((r, m) => `- **${names[m]}** (${r.rows[i].pass ? 'form ok' : 'form failed'}; ${r.rows[i].note}): ${r.rows[i].output.replace(/\n+/g, ' / ')}`), '');
  });
  fs.writeFileSync(path.join(RESULTS, 'answers.md'), text.join('\n'));
  console.log(md.join('\n'));
}

(async () => {
  const files = fs.readdirSync(MODELS).filter(f => f.endsWith('.gguf') && (!wanted.length || wanted.some(w => f.toLowerCase().includes(w))));
  if (!files.length || !fs.existsSync(EXE)) throw new Error('No model in models/, or no llama-server in runtime/b13714. See README.md.');
  fs.mkdirSync(RESULTS, { recursive: true });
  const all = [];
  for (const f of files) {
    console.log(`Running ${f}`);
    const r = await run(f);
    fs.writeFileSync(path.join(RESULTS, `${f.replace(/\.gguf$/, '')}${quick ? '.quick' : ''}.json`), JSON.stringify(r, null, 1));
    all.push(r);
  }
  report(all);
})().catch(e => { console.error(e.message); process.exit(1); });
