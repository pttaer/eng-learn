const test = require('node:test');
const assert = require('node:assert/strict');
const { loadApp } = require('./helpers/load-app.cjs');

const app = loadApp();
const { checkSentence, checkGap, sameText } = app.load('core/answer-checker.ts');
const { isItemCorrect } = app.load('core/exercise-engine.ts');
const { SemanticParaphraseEvaluator } = app.load('core/semantic-paraphrase-evaluator.ts');
const { REPAIRS } = app.load('core/tutor-bank.ts');
const grammar = require('../src/assets/data/grammar.json');
const drills = require('../src/assets/data/drill-sets.json');

const item = id => grammar.find(g => g.id === id);
const check = (id, typed) => checkSentence(typed, item(id).targetTransformation, { prompt: item(id).promptSentence, accept: item(id).accept });

test('every grammar exercise accepts its own answers and notices the question typed again', () => {
  for (const g of grammar) {
    for (const answer of [g.targetTransformation, ...(g.accept ?? [])]) {
      assert.equal(check(g.id, answer).verdict, 'right', `${g.id}: ${answer}`);
      assert.equal(check(g.id, answer.toLowerCase().replace(/[.!?]+$/, '').replace(/'/g, '’')).verdict, 'right', `${g.id} without capitals or full stop`);
    }
    assert.notEqual(check(g.id, g.promptSentence).verdict, 'right', `${g.id}: the question itself is not an answer`);
  }
});

test('a wrong word ending is never accepted, in any exercise', () => {
  const leaks = [];
  let tried = 0;
  for (const g of grammar) {
    const right = [g.targetTransformation, ...(g.accept ?? [])];
    const words = g.targetTransformation.split(' ');
    words.forEach((word, i) => {
      const bare = word.replace(/[.,!?;:"()]+$/, '');
      const tail = word.slice(bare.length);
      if (!/^[a-z]{3,}$/i.test(bare)) return;
      for (const changed of [bare.replace(/s$/, ''), `${bare}s`, bare.replace(/ed$/, ''), bare.replace(/ing$/, ''), `${bare}ing`, `${bare}ed`]) {
        const typed = words.map((w, j) => (j === i ? changed + tail : w)).join(' ');
        if (changed === bare || right.some(r => sameText(r, typed))) continue;
        tried++;
        const { verdict } = check(g.id, typed);
        if (verdict === 'right' || verdict === 'spelling') leaks.push(`${g.id}: ${typed}`);
      }
    });
  }
  assert.ok(tried > 5000, `only ${tried} tried`);
  assert.deepEqual(leaks, []);
});

test('a different sentence is named as one, with credit for the structure', () => {
  const result = check('gram-a2-1', 'I went to the supermarket yesterday');
  assert.equal(result.verdict, 'other');
  assert.ok(result.structures.includes('past_simple'));
  assert.equal(check('gram-a2-1', 'I go to the supermarket every week').structures.length, 0);
});

test('unfinished attempts get marked words, and punctuation is never one of them', () => {
  const result = check('gram-a2-1', 'I walk to school yesterday');
  assert.equal(result.verdict, 'close');
  assert.deepEqual(JSON.parse(JSON.stringify(result.diff.filter(p => p.type !== 'same'))), [{ type: 'remove', text: 'walk' }, { type: 'add', text: 'walked' }]);
  assert.equal(check('gram-a2-1', 'I walk to school every day').verdict, 'unchanged');
  assert.equal(check('gram-a2-1', '   ').verdict, 'empty');
});

test('harmless differences are accepted', () => {
  assert.equal(check('gram-a1-3', "he doesn't have a car").verdict, 'right');
  assert.equal(check('gram-b1-20', 'He said that he was tired').verdict, 'right');
  assert.equal(check('gram-b1-20', 'He said he was tired').verdict, 'right');
  assert.equal(check('gram-b2-4', "I would not have passed my driving test if you hadn't helped me").verdict, 'right');
  assert.equal(check('gram-b1-31', 'We went out although it was late').verdict, 'right');
  assert.equal(check('gram-a1-17', 'I have 2 boxes').verdict, 'right');
  assert.equal(check('gram-b1-38', 'My mom told me to buy some rice on my way home').verdict, 'right');
  assert.equal(sameText("He'd left", 'He had left'), true);
  assert.equal(sameText("He'd left", 'He has left'), false);
  assert.equal(sameText("My dad's a nurse", 'My dad is a nurse'), true);
  assert.equal(sameText('Its late', "It's late"), false);
});

test('a slip counts only in a word the question already spells out', () => {
  assert.equal(check('gram-a2-1', 'I walked to shcool yesterday').verdict, 'spelling');
  assert.equal(check('gram-a2-1', 'I wakled to school yesterday').verdict, 'close');
});

const repair = (id, typed) => {
  const r = REPAIRS.find(x => x.id === id);
  return checkSentence(typed, r.fixed, { prompt: r.wrong, accept: r.accept });
};
const marked = result => JSON.parse(JSON.stringify(result.diff.filter(p => p.type !== 'same').map(p => [p.type, p.text])));

test('one letter that makes another word or verb form is a mistake, not a slip', () => {
  for (const [result, wrong, right] of [
    [repair('third-cond', 'If I had known, I would have came.'), 'came.', 'come.'],
    [repair('more-taller', 'He is taller then me.'), 'then', 'than'],
    [check('gram-prec-8', 'The population of Vietnam is much larger then that of Laos.'), 'then', 'than'],
    [check('gram-inv-15', 'Carved into the door where the names of everyone who had lived there.'), 'where', 'were'],
    [check('gram-inv-15', 'Carved into the door were the names of everyone who had lived their.'), 'their.', 'there.'],
    [check('gram-subj-15', 'The children spoke in whispers lest there aunt hear them.'), 'there', 'their'],
    [check('gram-inv-7', 'Were the factory to close, the town would loose most of its jobs.'), 'loose', 'lose'],
    [check('gram-b2-8', 'What I really need is a quite weekend at home.'), 'quite', 'quiet'],
    [check('gram-l1-21', 'Grandma gave me a good piece of advise before I left home.'), 'advise', 'advice'],
    [check('gram-b2-10', 'You can borrow my bike as long as you brang it back by six.'), 'brang', 'bring'],
    [check('gram-b2-6', 'Daniel was supposed to cook tonight, but his still at work.'), 'his', "he's"],
    [check('gram-a2-33', "Nam got wet because he forgot he's umbrella."), "he's", 'his'],
  ]) {
    assert.equal(result.verdict, 'close', wrong);
    assert.equal(result.typo, undefined);
    assert.deepEqual(marked(result), [['remove', wrong], ['add', right]]);
  }
});

test('such a word is still close when the sentence is very short', () => {
  assert.equal(checkSentence('Close the boor.', 'Close the door.', { prompt: 'Close door.' }).verdict, 'spelling');
  const result = checkSentence('Close the poor.', 'Close the door.', { prompt: 'Close door.' });
  assert.equal(result.verdict, 'close');
  assert.deepEqual(marked(result), [['remove', 'poor.'], ['add', 'door.']]);
});

test('a slip that makes no other word still passes', () => {
  for (const [result, typed, correct] of [
    [check('gram-a2-15', 'I am meeting my freind at six tonight.'), 'freind', 'friend'],
    [checkSentence('Did you recieve my email?', 'Did you receive my email?', { prompt: 'You receive my email?' }), 'recieve', 'receive'],
    [check('gram-b1-5', "I don't need to cook becuase my brother has already cooked dinner."), 'becuase', 'because'],
    [check('gram-cond-17', 'Being new to the city, Daniel did not know wich streets to avoid.'), 'wich', 'which'],
    [check('gram-subj-15', 'The children spoke in whispers lest thier aunt hear them.'), 'thier', 'their'],
    [check('gram-inv-13', 'So loud was the noise that poeple three streets away came out to look.'), 'poeple', 'people'],
    [repair('third-cond', 'If I had known, I woudl have come.'), 'woudl', 'would'],
  ]) {
    assert.equal(result.verdict, 'spelling', typed);
    assert.deepEqual({ ...result.typo }, { typed, correct });
  }
});

test('every gap accepts its answers, alone or inside the whole sentence, and nothing misspelt', () => {
  for (const gap of drills.sets.flatMap(s => s.items).filter(i => i.type === 'gap')) {
    for (const answer of gap.answers) {
      assert.equal(isItemCorrect(gap, ` ${answer.toUpperCase()}. `), true, `${gap.id}: ${answer}`);
      if (/^[a-z]{4,}$/.test(answer)) assert.equal(isItemCorrect(gap, answer.slice(0, -1)), gap.answers.includes(answer.slice(0, -1)), `${gap.id}: ${answer} cut short`);
    }
  }
  assert.equal(checkGap('My sister drinks coffee every morning', ['drinks'], 'My sister ___ coffee every morning. (drink)'), true);
  assert.equal(checkGap('', ['drinks'], 'My sister ___ coffee.'), false);
});

test('the opposite meaning or another figure is not the same idea', () => {
  const ok = (a, b) => SemanticParaphraseEvaluator.evaluate(a, b).isAcceptableParaphrase;
  assert.equal(ok('The new policy reduced traffic in the city centre.', 'The new policy did not reduce traffic in the city centre.'), false);
  assert.equal(ok('Sales rose by 20 percent in the first year.', 'Sales rose by 50 percent in the first year.'), false);
  assert.equal(ok('Sales rose by 20 percent in the first year.', 'In the first year sales increased by 20 percent.'), true);
});
