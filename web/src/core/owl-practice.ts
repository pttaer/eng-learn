import { checkSentence } from './answer-checker';
import { markSentence, TutorTone } from './ai-tutor';
import { Cefr, CEFR_ORDER } from './cefr';
import type { Locale } from './i18n';
import { isWithinReach } from './level-filter';
import { inEnglish, joinLines, Line, OwlTurn, TalkPartner } from './owl-talk';
import type { SerlErrorRecord } from './serl-gauntlet-engine';
import { Question, QUESTIONS, REPAIRS, Repair } from './tutor-bank';

/** Exercises with Cô Cú that need no AI model. They run on the same screen as the talk. */
export const ROUND = 5;
/** The learner's own mistakes come from other exercises, so there is no joke written for them. */
export type FixItem = Omit<Repair, 'snark'> & Partial<Pick<Repair, 'snark'>>;
const MAX_OWN = 3;
const SEEN_KEY = 'eng_owl_fixed';

const l = (en: string, vi: string): Line => ({ en, vi });

/** When each sentence was last put right. */
function loadSeen(): Record<string, number> {
  try {
    const seen = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}');
    return seen && typeof seen === 'object' && !Array.isArray(seen) ? seen : {};
  } catch {
    return {};
  }
}
function markSeen(id: string): void {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify({ ...loadSeen(), [id]: Date.now() }));
  } catch { /* storage is full: the sentence only comes back sooner */ }
}

/** The learner's own mistakes, when the exercise was one whole sentence with one gap in it. */
export function ownMistakes(records: SerlErrorRecord[]): FixItem[] {
  return records
    .filter(r => /^[A-Z"“][^\n()/:]{8,90}[.!?]["”]?$/.test(r.prompt) && (r.prompt.match(/_{2,}/g) ?? []).length === 1)
    .map(r => {
      const fill = (word: string) => r.prompt.replace(/_{2,}/, () => word.trim());
      const why = l(r.explanation, r.l1VietnameseTip || r.explanation);
      return { id: r.id, level: r.cefrLevel, wrong: fill(r.learnerInput), fixed: fill(r.expectedOutput), accept: [], why };
    })
    .filter(x => checkSentence(x.wrong, x.fixed).verdict !== 'right');
}

/** Five sentences: the learner's own mistakes first, then the ones not put right yet, nearest to their level. */
export function pickRound(level: Cefr, own: FixItem[], seen = loadSeen()): FixItem[] {
  const gap = (x: FixItem) => Math.abs(CEFR_ORDER.indexOf(x.level) - CEFR_ORDER.indexOf(level));
  const oldestFirst = (a: FixItem, b: FixItem) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0) || gap(a) - gap(b);
  const mine = own.filter(x => !seen[x.id]).slice(0, MAX_OWN);
  const bank = REPAIRS.filter(x => isWithinReach(x.level, level)).sort(oldestFirst);
  return [...mine, ...bank].slice(0, ROUND);
}

/** Where to look, without giving the answer away. */
export function hintFor(wrong: string, right: string): Line {
  const marks = markSentence(wrong, right);
  const at = marks.findIndex(m => m.kind !== 'same');
  const bare = (s: string) => s.replace(/[.,!?]+$/, '');
  if (marks[at].kind === 'cut') return l(`Look at "${bare(marks[at].text)}".`, `Nhìn lại chữ “${bare(marks[at].text)}” xem.`);
  const after = marks[at + 1]?.text.split(' ')[0];
  return after ? l(`Something is missing before "${bare(after)}".`, `Trước “${bare(after)}” đang thiếu gì đó.`)
    : l('Something is missing at the end.', 'Cuối câu đang thiếu gì đó.');
}

const ASK_FIX: Record<TutorTone, Line> = {
  gentle: l('One thing is wrong here. Can you fix it for me?', 'Câu này sai một chỗ. Em sửa giúp cô nha?'),
  snark: l('One thing here hurts my ears. Fix it.', 'Câu này sai một chỗ, cô đọc mà ngứa cả mỏ. Em sửa đi.'),
};
const YES: Record<TutorTone, Line[]> = {
  gentle: [l('Yes!', 'Đúng rồi!'), l('Well done!', 'Giỏi quá!'), l('That is it!', 'Chính là chỗ đó!')],
  snark: [l('Fine, correct.', 'Ừ thì đúng.'), l('Not bad.', 'Cũng được đó.'), l('Lucky, or clever?', 'Hên hay giỏi vậy ta?')],
};
const SHOWN: Record<TutorTone, Line> = {
  gentle: l('No problem, look here.', 'Không sao, em xem nè.'),
  snark: l('Fine, I will do it.', 'Thôi để cô làm cho.'),
};
const SAME = l('You have not changed anything yet.', 'Em chưa đổi chữ nào mà.');
const GOOD: Record<TutorTone, Line> = {
  gentle: l('I am so proud of you!', 'Cô tự hào về em lắm!'),
  snark: l('I have nothing to say. How annoying.', 'Cô hết cái để chê rồi, bực ghê.'),
};
const HARD: Record<TutorTone, Line> = {
  gentle: l('These are hard ones. We will try them again.', 'Mấy câu này khó mà. Mình gặp lại sau nha.'),
  snark: l('They will come back, and so will I.', 'Mấy câu này sẽ quay lại, cô cũng vậy.'),
};
const scoreLine = (score: number, all: number): Line => l(`${score} out of ${all}.`, `Em sửa đúng ngay ${score}/${all} câu.`);
const WHAT = l('What do you want to know?', 'Em thắc mắc chỗ nào?');

/** Every line of the two exercises that never changes, for the recorded clips. */
export const practiceLines = (): Line[] => [
  ...Object.values(ASK_FIX).map(inEnglish), inEnglish(WHAT), SAME,
  ...Object.values(YES).flat(), ...[SHOWN, GOOD, HARD].flatMap(x => Object.values(x)),
  ...Array.from({ length: ROUND + 1 }, (_, score) => scoreLine(score, ROUND)),
  ...REPAIRS.flatMap(x => [x.why, x.snark, hintFor(x.wrong, x.fixed)]),
  ...QUESTIONS.map(x => x.a),
];

export class FixPartner implements TalkPartner {
  private at = 0;
  private tries = 0;
  private score = 0;

  constructor(private items: FixItem[], private tone: TutorTone) {}

  private get step(): string {
    return `${this.at + 1}/${this.items.length}`;
  }

  open(): OwlTurn {
    this.tries = 0;
    return {
      line: inEnglish(ASK_FIX[this.tone]), mood: this.tone === 'snark' ? 'unimpressed' : 'curious', hints: [], done: false,
      task: this.items[this.at].wrong, step: this.step,
    };
  }

  async answer(text: string): Promise<OwlTurn> {
    const item = this.items[this.at];
    const { verdict } = checkSentence(text, item.fixed, { prompt: item.wrong, accept: item.accept });
    if (verdict === 'right' || verdict === 'spelling') {
      if (!this.tries) this.score++;
      markSeen(item.id);
      return this.explain(YES[this.tone][this.at % 3], this.tone === 'snark' ? 'shy' : 'love');
    }
    if (++this.tries > 1) return this.reveal();
    const hint = hintFor(item.wrong, item.fixed);
    return {
      line: verdict === 'unchanged' ? joinLines(SAME, hint) : hint, mood: this.tone === 'snark' ? 'pout' : 'wink', hints: [], done: false,
      task: text, step: this.step,
    };
  }

  /** The answer, for a learner who is stuck. */
  reveal(): OwlTurn {
    const joke = this.tone === 'snark' ? this.items[this.at].snark : undefined;
    return this.explain(joke ?? SHOWN[this.tone], this.tone === 'snark' ? 'unimpressed' : 'hug');
  }

  private explain(first: Line, mood: OwlTurn['mood']): OwlTurn {
    const item = this.items[this.at];
    return {
      line: joinLines(first, item.why), mood, hints: [], done: false,
      step: this.step, marked: { text: item.wrong, fixed: item.fixed }, pause: true,
    };
  }

  next(): OwlTurn {
    if (++this.at < this.items.length) return this.open();
    const all = this.items.length;
    const good = this.score >= all - 1;
    const said = (good ? GOOD : HARD)[this.tone];
    return { line: joinLines(scoreLine(this.score, all), said), mood: good ? 'love' : 'hug', hints: [], done: true };
  }
}

const SHOW_QUESTIONS = 4;

/** Common questions with checked answers. The learner picks one, so she never has to turn a question down. */
export class AskPartner implements TalkPartner {
  private left: Question[];

  /** @param first questions about the learner, answered from their own progress */
  constructor(private locale: Locale, first: Question[] = []) {
    this.left = [...first, ...QUESTIONS];
  }

  private choices(): Pick<OwlTurn, 'hints' | 'choose'> {
    return { hints: this.left.slice(0, SHOW_QUESTIONS).map(x => x.q[this.locale]), choose: this.left.length > SHOW_QUESTIONS ? 'more' : 'last' };
  }

  open(): OwlTurn {
    return { line: inEnglish(WHAT), mood: 'curious', done: false, ...this.choices() };
  }

  async answer(text: string): Promise<OwlTurn> {
    const item = this.left.find(x => x.q[this.locale] === text);
    if (!item) return this.open();
    this.left = this.left.filter(x => x !== item);
    return { line: item.a, mood: 'pleased', done: this.left.length === 0, ...this.choices() };
  }

  /** The next few questions; the ones on screen go to the back. */
  others(): string[] {
    this.left = [...this.left.slice(SHOW_QUESTIONS), ...this.left.slice(0, SHOW_QUESTIONS)];
    return this.choices().hints;
  }
}
