/**
 * One checker for every typed answer, so the same sentence gets the same verdict everywhere.
 *
 * It knows which differences do not matter (case, punctuation, short forms, British or American spelling,
 * numbers in words or digits, the order of an if/when clause) and never hides one that does: a missing "-s"
 * is the whole point of many exercises. It compares with known answers. It does not judge free writing.
 */

export type Verdict =
  | 'empty'
  | 'right'
  /** Right, apart from a slip in a word that was already printed in the question. */
  | 'spelling'
  /** The question typed again. */
  | 'unchanged'
  /** On the right sentence, with something to fix. */
  | 'close'
  /** A different sentence, so a word-by-word comparison would only mislead. */
  | 'other';

export interface DiffPart { type: 'same' | 'remove' | 'add'; text: string }

export interface CheckResult {
  verdict: Verdict;
  /** The accepted answer nearest to what was typed. */
  target: string;
  diff: DiffPart[];
  /** The slip, for 'spelling'. */
  typo?: { typed: string; correct: string };
  /** Structures found in both the typed sentence and the model answer (keys of STRUCTURES). */
  structures: StructureId[];
}

const SPELLING: Record<string, string> = {
  mom: 'mum', color: 'colour', colors: 'colours', favorite: 'favourite', neighbor: 'neighbour', neighbors: 'neighbours',
  neighborhood: 'neighbourhood', center: 'centre', theater: 'theatre', traveling: 'travelling', traveled: 'travelled',
  canceled: 'cancelled', canceling: 'cancelling', organize: 'organise', organized: 'organised', realize: 'realise',
  realized: 'realised', recognize: 'recognise', recognized: 'recognised', apologize: 'apologise', apologized: 'apologised',
  gray: 'grey', learned: 'learnt', dreamed: 'dreamt', burned: 'burnt', program: 'programme', practicing: 'practising',
  skeptical: 'sceptical', endeavors: 'endeavours', license: 'licence', ok: 'okay', behavior: 'behaviour',
};

const NUMBERS: Record<string, string> = {};
'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'
  .split(' ').forEach((word, n) => { NUMBERS[n] = word; });
'thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((word, i) => { NUMBERS[(i + 3) * 10] = word; });
for (const tens of [20, 30, 40, 50, 60, 70, 80, 90]) for (let n = 1; n < 10; n++) NUMBERS[tens + n] = `${NUMBERS[tens]} ${NUMBERS[n]}`;

/** Lower case, plain quotes, no punctuation, one space between words. Apostrophes and digits like 7:30 stay. */
export function plainText(text: string): string {
  return text
    .normalize('NFC')
    .replace(/[’‘`´]/g, "'")
    .toLowerCase()
    .replace(/(\d)[:.](\d)/g, '$1:$2')
    .replace(/(^|\s)'+|'+(?=\s|[.,!?;:]|$)/g, '$1')
    .replace(/[^\p{L}\p{N}':\s]|:(?!\d)/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Every reading of a sentence once short forms are written out: "he'd" may be "he had" or "he would". */
function readings(text: string): string[] {
  const base = plainText(text)
    .replace(/\bcan't\b|\bcannot\b/g, 'can not')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bshan't\b/g, 'shall not')
    .replace(/n't\b/g, ' not')
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\blet's\b/g, 'let us')
    .replace(/'ll\b/g, ' will').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have')
    .split(' ')
    .map(word => NUMBERS[word] ?? SPELLING[word] ?? word)
    .join(' ');
  let out = [base];
  for (let i = 0; i < 4 && out.some(s => /'[sd]\b/.test(s)); i++) {
    out = out.flatMap(s => {
      if (/'d\b/.test(s)) return [s.replace(/'d\b/, ' would'), s.replace(/'d\b/, ' had')];
      if (/'s\b/.test(s)) return [s.replace(/'s\b/, ' is'), s.replace(/'s\b/, ' has'), s.replace(/'s\b/, '§')];
      return [s];
    });
  }
  // "Don't you" and "do you not" are the same question
  return Array.from(new Set(out.map(s => s.replace(/\b(do|does|did|is|are|was|were|can|could|will|would|should|have|has|had) not (i|you|he|she|it|we|they)\b/g, '$1 $2 not'))));
}

export function sameText(a: string, b: string): boolean {
  const left = readings(a);
  const right = new Set(readings(b));
  return left[0] !== '' && left.some(s => right.has(s));
}

const CLAUSE = 'if|when|unless|because|although|though|even though|while|before|after|until|as soon as|by the time|as long as|even if|once';

/** "(that)" in a model answer may be left out, and an if/when clause may stand first or last. */
function expand(target: string): string[] {
  const forms = /\([^)]+\)/.test(target)
    ? [target.replace(/\s*\([^)]+\)/g, ''), target.replace(/[()]/g, '')]
    : [target];
  return forms.flatMap(form => {
    const end = form.match(/[.!?]+$/)?.[0] ?? '';
    const body = form.slice(0, form.length - end.length);
    const first = body.match(new RegExp(`^(${CLAUSE})\\s([^,]+),\\s([^,]+)$`, 'i'));
    if (first) return [form, `${first[3]} ${first[1].toLowerCase()} ${first[2]}${end}`];
    const last = body.match(new RegExp(`^([^,]+?)\\s(${CLAUSE})\\s([^,]+)$`, 'i'));
    // Two joining words in one sentence can be cut in the wrong place, so leave those alone
    if (last && !new RegExp(`\\b(${CLAUSE})\\b`, 'i').test(last[3])) return [form, `${last[2]} ${last[3]}, ${last[1]}${end}`];
    return [form];
  });
}

export function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  let before: number[] = [];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // Two swapped letters ("freind") count as one slip
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    before = prev;
    prev = row;
  }
  return prev[b.length];
}

/** Endings carry grammar, so "walk" for "walked" is never a slip of the finger. */
function onlyEndingDiffers(a: string, b: string): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  let same = 0;
  while (same < short.length && short[same] === long[same]) same++;
  return same >= short.length - 1;
}

/** Word-by-word comparison. Case and punctuation never show up as something to fix. */
export function wordDiff(typed: string, target: string): DiffPart[] {
  const words = (s: string) => s.trim().split(/\s+/).filter(w => plainText(w) !== '');
  const a = words(typed);
  const b = words(target);
  const same = (x: string, y: string) => sameText(x, y);
  const len: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) len[i][j] = same(a[i], b[j]) ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
  }
  const parts: DiffPart[] = [];
  const push = (type: DiffPart['type'], text: string) => {
    const last = parts[parts.length - 1];
    if (last?.type === type) last.text += ` ${text}`;
    else parts.push({ type, text });
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && same(a[i], b[j])) { push('same', b[j]); i++; j++; }
    else if (i < a.length && (j >= b.length || len[i + 1][j] >= len[i][j + 1])) push('remove', a[i++]);
    else push('add', b[j++]);
  }
  return parts;
}

const PAST = 'was|were|had|did|went|bought|ate|saw|took|came|got|made|met|gave|found|left|lost|ran|said|told|thought|wrote|drank|slept|spent|stole|sang|swam|began|broke|brought|caught|chose|drove|fell|felt|flew|forgot|heard|kept|knew|paid|read|rode|sent|sold|sat|spoke|stood|taught|understood|woke|wore|won';
const PART = '\\w+ed|\\w+en|gone|been|done|seen|made|bought|lost|met|read|had|come|become|built|cut|found|kept|left|paid|sent|told|won|worn|sung|drunk';
const STRUCTURES = {
  present_perfect: new RegExp(`\\b(have|has) (not |just |already |never |ever )*(${PART})\\b`),
  past_perfect: new RegExp(`\\bhad (not |just |already |never )*(${PART})\\b`),
  past_continuous: /\b(was|were) (not )?\w{2,}ing\b/,
  present_continuous: /\b(am|is|are) (not )?(?!going to\b)\w{2,}ing\b/,
  going_to: /\b(am|is|are) (not )?going to \w+/,
  will_future: /\bwill (not )?\w+/,
  used_to: /\bused to \w+/,
  comparative: /\b(more \w+|\w{2,}er|better|worse) than\b/,
  superlative: /\bthe (most \w+|\w{2,}est|best|worst)\b/,
  past_simple: new RegExp(`\\b(?!need|feed|seed|bed|red\\b)(\\w{2,}ed|${PAST})\\b`),
} as const;
export type StructureId = keyof typeof STRUCTURES;

function structuresIn(text: string): StructureId[] {
  const forms = readings(text);
  const found = (Object.keys(STRUCTURES) as StructureId[]).filter(id => forms.some(s => STRUCTURES[id].test(s)));
  // "have walked" also contains "walked"
  const compound = found.some(id => id === 'present_perfect' || id === 'past_perfect' || id === 'past_continuous' || id === 'used_to');
  return found.filter(id => id !== 'past_simple' || !compound);
}

const LITTLE = new Set('a an the and or but so to of in on at for with from by as than that is am are was were be been do does did have has had will would not i you he she it we they me him her us them my your his its our their this these there'.split(' '));
const stem = (word: string) => word.replace(/§$/, '').replace(/(ing|ied|ies|ed|es|s|er|est|ly)$/, '').replace(/(.)\1$/, '$1').slice(0, 5);
const contentStems = (text: string) => new Set((readings(text)[0] ?? '').split(' ').filter(w => w && !LITTLE.has(w)).map(stem));

export interface CheckOptions {
  /** The sentence the learner was asked to change, when there is one. */
  prompt?: string;
  /** Other right answers, besides the model answer. */
  accept?: string[];
}

export function checkSentence(typed: string, model: string, { prompt = '', accept = [] }: CheckOptions = {}): CheckResult {
  const targets = [model, ...accept].flatMap(expand);
  const answer = typed.trim();
  const words = (s: string) => readings(s)[0].split(' ');
  if (!plainText(answer)) return { verdict: 'empty', target: targets[0], diff: [], structures: [] };

  const hit = targets.find(target => sameText(answer, target));
  if (hit) return { verdict: 'right', target: hit, diff: [{ type: 'same', text: hit }], structures: structuresIn(hit) };

  const target = targets.reduce((best, next) =>
    editDistance(plainText(answer), plainText(next)) < editDistance(plainText(answer), plainText(best)) ? next : best);
  const structures = structuresIn(answer).filter(id => structuresIn(target).includes(id));
  const result = (verdict: Verdict, extra: Partial<CheckResult> = {}): CheckResult =>
    ({ verdict, target, diff: wordDiff(answer, target), structures, ...extra });

  if (prompt && sameText(answer, prompt)) return result('unchanged');

  // One slip in a word that the question itself spells out
  const given = new Set(prompt ? words(prompt) : []);
  const [a, b] = [words(answer), words(target)];
  if (a.length === b.length) {
    const off = a.map((word, i) => [word, b[i]]).filter(([x, y]) => x !== y);
    if (off.length === 1) {
      const [wrong, right] = off[0];
      if (right.length >= 4 && given.has(right) && !given.has(wrong) && editDistance(wrong, right) === 1 && !onlyEndingDiffers(wrong, right)) {
        return result('spelling', { typo: { typed: wrong, correct: right } });
      }
    }
  }

  const wanted = contentStems(`${target}`);
  const got = contentStems(answer);
  const shared = Array.from(wanted).filter(s => got.has(s)).length;
  const extra = Array.from(got).filter(s => !wanted.has(s) && !contentStems(prompt).has(s)).length;
  // Half the content is missing and something else stands in its place: not an attempt at this sentence
  if (wanted.size >= 2 && shared / wanted.size <= 0.5 && extra >= 1) return result('other');
  return result('close');
}

/** A word or phrase for a gap. The whole sentence with the gap filled in is fine too. */
export function checkGap(typed: string, answers: string[], sentence = ''): boolean {
  return answers.some(answer => sameText(typed, answer)
    || (sentence.includes('___') && sameText(typed, sentence.replace(/_{3,}/, answer).replace(/\s*\([^)]*\)\s*$/, ''))));
}
