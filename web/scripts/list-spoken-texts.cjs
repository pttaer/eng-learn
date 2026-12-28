// Lists every English text the app can read aloud, so each one gets a recorded clip.
// Used by prerender-kokoro.py (what to record) and test/clip-coverage.test.cjs (nothing missing).
// Run directly to print the list as JSON.
//
// Left out on purpose: the sample sentence in Settings, which previews the phone's own voice, and the
// Australian and Indian samples in World Englishes, because Kokoro has no voice for those accents, and
// what Miss Owl says about the learner's own sentences or gets from an AI model.
const fs = require('fs');
const path = require('path');
const esbuild = require('esbuild');

const SRC = path.join(__dirname, '..', 'src');
const json = name => JSON.parse(fs.readFileSync(path.join(SRC, 'assets', 'data', `${name}.json`), 'utf8'));

const US_F = 'af_heart';
const UK_F = 'bf_emma';
const US_M = 'am_michael';
const UK_M = 'bm_george';
const ALL_VOICES = [US_F, US_M, UK_F, UK_M];

/** Reads constants out of app modules, including the ones a module keeps private. */
function appConstants(wanted) {
  const entry = Object.entries(wanted)
    .map(([file, names]) => `export { ${names.join(', ')} } from './${file}';`).join('\n');
  const { outputFiles } = esbuild.buildSync({
    stdin: { contents: entry, resolveDir: SRC, loader: 'ts' },
    bundle: true, write: false, platform: 'node', format: 'cjs', treeShaking: true, logLevel: 'error',
  });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', outputFiles[0].text)(mod, mod.exports, require);
  return mod.exports;
}

/** The value of a plain-data `const NAME = ...` that its module does not export. */
function privateConstant(file, name) {
  const ts = require('typescript');
  const source = fs.readFileSync(path.join(SRC, file), 'utf8');
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  for (const node of tree.statements) {
    if (!ts.isVariableStatement(node)) continue;
    for (const d of node.declarationList.declarations) {
      if (d.name.getText() === name) return new Function(`return (${d.initializer.getText()});`)();
    }
  }
  throw new Error(`${name} not found in ${file}`);
}

/** Same blanking rule as toItem() in core/commute-audio-player.ts. */
function commuteParts(phrase) {
  const words = phrase.split(' ');
  let blank = words.length - 1;
  let best = 0;
  words.forEach((w, i) => {
    const len = w.replace(/[^A-Za-z]/g, '').length;
    if (len >= 4 && len > best) { best = len; blank = i; }
  });
  const answer = words[blank].replace(/[^A-Za-z]/g, '');
  return answer ? [words.map((w, i) => (i === blank ? '...' : w)).join(' '), `${answer}.`] : [];
}

const asList = v => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(',').map(s => s.trim()) : []);

function listSpokenTexts() {
  const out = [];
  // `accent` marks a text that must sound different per accent; it gets its own clip key
  const add = (kind, voice, text, accent) => {
    if (typeof text !== 'string' || !/[A-Za-z0-9]/.test(text)) return;
    const clean = text.trim().replace(/\s+/g, ' ');
    out.push({ kind, voice, text: clean, key: accent ? `${accent}: ${clean}` : clean });
  };

  const app = appConstants({
    'core/escape-path-engine': ['WORLD_ACCENTS_BANK', 'GHOST_WORDS_BANK', 'ESCAPE_PARAPHRASE_BANK'],
    'core/conversation-partner-engine': ['BUILTIN_SCENARIOS'],
    'core/owl-talk': ['talkLines'],
    'core/owl-voice': ['OWL_VOICES', 'OWL_SAMPLE'],
    'core/owl-practice': ['practiceLines'],
  });

  // Placement test and the short diagnostic
  [...json('diagnostic-questions').filter(q => q.skill === 'listening'),
    ...privateConstant('modules/multi-skill-quiz-modal.ts', 'CURATED_LISTENING_QUESTIONS'),
  ].forEach((q, i) => add('placement', ALL_VOICES[i % 4], q.audioPrompt || q.audioText || q.context || q.prompt));

  const drills = json('drills');
  drills.speaking.forEach((d, i) => {
    add('speaking', ALL_VOICES[i % 4], d.prompt);
    add('speaking', ALL_VOICES[i % 4], d.modelAnswer);
  });
  drills.writing.forEach((d, i) => add('writing', ALL_VOICES[i % 4], d.masterSentence));

  json('drill-sets').sets.forEach((set, i) => set.items.forEach(item => {
    const voice = item.accent === 'us' ? US_F : item.accent === 'uk' ? UK_F : ALL_VOICES[i % 4];
    add('drill', voice, item.speak);
  }));

  // One partner keeps one voice for the whole conversation
  app.BUILTIN_SCENARIOS.forEach((s, i) => {
    const say = text => add('roleplay', ALL_VOICES[i % 4], text && text.replace(/\[.*?\]/g, '').trim());
    say(s.openingPartnerLine);
    (s.surpriseFollowUps || []).forEach(f => say(f.question));
    s.dialogueScript.forEach(step => {
      say(step.partnerReply);
      (step.branches || []).forEach(b => say(b.reply));
      Object.values(step.recasts || {}).forEach(r => {
        const recast = typeof r === 'string' ? r : r.recast;
        say(`${recast.replace(/[.?!]*$/, '')}?`);
      });
    });
  });

  json('grammar').forEach(g => {
    add('grammar', US_F, g.targetTransformation);
    // The sentence to repair is wrong on purpose, so the app does not read it
    if (g.mode !== 'L1_CONTRASTIVE_REPAIR') add('grammar', US_F, g.promptSentence);
  });
  const tenses = json('tenses-bank');
  tenses.tenses.forEach(x => add('tense', US_F, x.example));
  tenses.questions.forEach(q => {
    add('tense', US_F, q.prompt.replace(/_{3,}/g, q.blankTarget));
    add('tense', US_F, q.prompt.replace(/_{3,}/g, '...'));
  });

  const { phonemes } = json('phonemes');
  phonemes.forEach(p => {
    [...p.examples, ...p.pairs.flat()].forEach(w => add('sound', UK_F, w));
    add('sound', UK_F, p.practice);
  });
  privateConstant('core/audio-synthesizer.ts', 'MINIMAL_PAIRS_CURRICULUM')
    .forEach(p => { add('sound', UK_F, p.wordA); add('sound', UK_F, p.wordB); });

  app.GHOST_WORDS_BANK.forEach(g => add('englishes', UK_F, g.audioText));
  app.ESCAPE_PARAPHRASE_BANK.forEach(p => add('englishes', UK_F, p.exemplaryRewrite));
  app.WORLD_ACCENTS_BANK.forEach(w => {
    add('englishes', US_F, w.audioPrompt, 'general-american');
    add('englishes', UK_F, w.audioPrompt, 'uk-rp');
  });

  const collocations = json('collocations');
  collocations.forEach(c => {
    add('collocation', US_F, c.phrase);
    add('collocation', US_F, c.example);
    commuteParts(c.phrase).forEach(part => add('commute', US_F, part));
  });

  const { articles } = json('reading');
  articles.forEach((a, i) => {
    add('article', ALL_VOICES[i % 4], Array.isArray(a.content) ? a.content.join('\n\n') : a.content);
    const pass = a.fourPassProtocol;
    [...(pass.pass1ColdRead.markedLexicalTargets || []), ...pass.pass3SentenceMining.map(m => m.targetWord)]
      .forEach(w => add('reading word', US_F, w));
  });
  Object.values(privateConstant('modules/reading-dossier.ts', 'CURATED_LEXICAL_DICTIONARY'))
    .forEach(info => add('reading word', US_F, info.targetWord));
  // Any word of an article can be tapped; same cleaning as renderClickableWords()
  articles.forEach(a => [].concat(a.content).join('\n\n').split(/\s+|[.,!?;:"'()]+/)
    .forEach(w => add('reading word', US_F, w)));

  const dictionary = Object.values(json('lexicon-dictionary'));
  const known = new Set(dictionary.map(e => e.word.toLowerCase()));
  dictionary.forEach(e => {
    add('dictionary', US_F, e.word);
    add('dictionary', US_F, e.contextSentence);
    asList(e.collocations).forEach(c => add('dictionary', US_F, c));
  });
  json('vocabulary').forEach(v => {
    if (known.has(v.wordOrChunk.toLowerCase())) return;
    asList(v.breakdown?.collocates || v.breakdown?.derivationalFamily).forEach(c => add('dictionary', US_F, c));
  });

  // Miss Owl's lines in each of her voices, by prerender-owl.py. In both languages, so the app can mix them
  app.OWL_VOICES.forEach(id => [app.OWL_SAMPLE, ...app.talkLines(), ...app.practiceLines()].forEach(line => {
    add('owl', `owl-${id}`, line.en, `owl-${id}-en`);
    if (!line.english) add('owl', `owl-${id}`, line.vi, `owl-${id}-vi`);
  }));

  return out;
}

module.exports = { listSpokenTexts };
if (require.main === module) process.stdout.write(JSON.stringify(listSpokenTexts()));
