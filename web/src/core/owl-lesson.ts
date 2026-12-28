import type { Line, OwlTurn } from './owl-talk';
import type { TutorTone } from './ai-tutor';
import { getLocale } from './i18n';
import { getToday, TaskRoute, weakestSkill } from './progress';
import type { SkillId } from '../utils/storage';

/**
 * "Cho em học ngữ pháp", "let's practise listening", "what's next?": Cô Cú answers with a lesson to open.
 * Plain word lists, so it works without an AI model and never depends on what a small one makes up.
 */
interface Lesson { en: string; vi: string; words: string }

/** Order matters: "sửa bài viết sai" is about mistakes, "phrases" before "words". */
const LESSONS: Partial<Record<TaskRoute, Lesson>> = {
  mistakes: { en: 'old mistakes', vi: 'câu sai cũ', words: '(?:my|old) mistakes?|lỗi sai|lỗi cũ|câu sai|sửa lỗi' },
  tenses: { en: 'tenses', vi: 'thì tiếng Anh', words: 'tenses|các thì|thì tiếng anh' },
  grammar: { en: 'grammar', vi: 'ngữ pháp', words: 'grammar|ngữ pháp' },
  colloc: { en: 'phrase cards', vi: 'thẻ cụm từ', words: 'collocations?|phrases?|phrase cards|cụm từ' },
  sounds: { en: 'sounds', vi: 'luyện âm', words: 'pronunciation|sounds|phát âm|luyện âm' },
  vocab: { en: 'word cards', vi: 'thẻ từ vựng', words: 'vocabulary|vocab|(?:new|some|more) words|word cards|từ vựng|từ mới' },
  listen: { en: 'listening', vi: 'bài nghe', words: 'listening|luyện nghe|bài nghe|học nghe|tập nghe|phần nghe' },
  speak: { en: 'speaking', vi: 'bài nói', words: 'speaking|luyện nói|bài nói|học nói|tập nói|phần nói' },
  read: { en: 'reading', vi: 'bài đọc', words: 'reading|luyện đọc|bài đọc|học đọc|tập đọc|phần đọc' },
  write: { en: 'writing', vi: 'bài viết', words: 'writing|luyện viết|bài viết|học viết|tập viết|phần viết' },
  drills: { en: 'a short exercise', vi: 'bài tập ngắn', words: 'drills?|short exercises?|bài tập ngắn' },
  mediate: { en: 'a summary', vi: 'bài tóm tắt', words: 'summar(?:y|ies)|tóm tắt' },
};
const OF_SKILL: Record<SkillId, TaskRoute> = {
  vocab: 'vocab', grammar: 'grammar', reading: 'read', listening: 'listen', writing: 'write', speaking: 'speak',
};

/** \b only knows English letters: it would find "i" in "tôi". */
const has = (words: string): RegExp => new RegExp(`(?:^|[^\\p{L}])(?:${words})(?!\\p{L})`, 'iu');

const STUDY = 'learn|study|practi[sc]e|review|open|start|do|try|improve|fix';
const REFUSES = has("don't|do not|didn't|not now|không muốn|không thích|chưa muốn|đừng|khỏi|không học");
const PAST = has('yesterday|last (?:night|week|year)|hôm qua|hồi trước|đã (?:học|làm|luyện)|vừa (?:học|làm|luyện)');
const ASKS = [
  new RegExp(`^(?:please |ok(?:ay)?,? |now,? )?(?:${STUDY}|teach me|give me|show me)(?!\\p{L})`, 'iu'),
  has(`(?:let'?s|let us|let me|i want to|i wanna|i need to|i(?:'d| would) like to|can (?:we|i|you)|could (?:we|i|you)|shall we|please|help me)(?: \\p{L}+){0,2} (?:${STUDY}|teach|give|show)`),
  /^(?:cô ơi,? |cô |giờ |bây giờ |ok,? )?(?:cho em |giúp em |dạy em |mình |em )?(?:mở|học|luyện|ôn|tập|làm|sửa|dạy)(?!\p{L})(?=.{3,40}$)(?!.*(?:rồi|là gì|nghĩa|hôm nay em|với bạn))/iu,
  has('(?:cho em|em muốn|muốn|giúp em|dạy em|cô mở|mình cùng|hãy)(?: \\p{L}+){0,2} (?:mở|học|luyện|ôn|tập|làm|sửa|dạy|vào)|dạy em|giúp em (?:phần|bài)'),
];
const NEXT = [
  has("what(?: else)? (?:should|can|do|shall) (?:i|we) (?:learn|study|practi[sc]e|do)(?: (?:now|next|today))?[?.!]*$|what(?:'s| is) next|what now|next (?:lesson|task|exercise|one)"),
  has("i(?:'m| am) (?:so |very |really )?bored|i(?:'ve| have)? ?finished (?:the|my|this|all my) (?:lesson|task|exercise)s?"),
  has('(?:nên|cần) học (?:cái )?gì|(?:giờ|tiếp theo|bây giờ)(?: em| mình)?(?: nên| phải)? (?:làm|học) (?:cái )?gì|(?:làm|học) gì (?:nữa|tiếp|bây giờ)|bài (?:tiếp|kế)(?: theo| tiếp)?|học tiếp|làm tiếp'),
  has('(?:học|làm) (?:xong )?(?:bài )?xong(?: bài)? rồi|xong bài rồi|chán (?:quá|ghê|lắm|thật)'),
];
/** With a request, but no subject: "cho em học bài đi", "give me a lesson". */
const ANY_LESSON = has('lessons?|exercises?|tasks?|english|học bài|làm bài|mở bài|bài mới|bài học|bài tập|học đi|tiếng anh');

/** The lesson this asks for, 'next' for "you choose", or null when it is only talk. */
export function wantedLesson(text: string): TaskRoute | 'next' | null {
  const said = text.normalize('NFC').replace(/[‘’]/g, "'").replace(/\s+/g, ' ').trim();
  if (REFUSES.test(said) || PAST.test(said)) return null;
  if (ASKS.some(x => x.test(said))) {
    const found = (Object.keys(LESSONS) as TaskRoute[]).find(route => has(LESSONS[route]!.words).test(said));
    if (found) return found;
    if (ANY_LESSON.test(said)) return 'next';
  }
  return NEXT.some(x => x.test(said)) ? 'next' : null;
}

/** "Yes" to the lesson she has just offered, so a learner who speaks does not have to tap. */
export const agrees = (text: string): boolean =>
  text.trim().split(/\s+/).length <= 4
  && /^(?:yes|yeah|yep|ok|okay|sure|let'?s go|ready|open it|ừ|ừm|vâng|dạ|được|mở đi|đi thôi|làm đi|học đi)(?!\p{L})/iu.test(text.trim().normalize('NFC'))
  && !/không|chưa|not|no\b/iu.test(text);

/** Inside a sentence or on a button, in the learner's language. */
export const lessonName = (route: TaskRoute): string => LESSONS[route]?.[getLocale()] ?? '';

/** What she says to a wish for a lesson. `lesson` puts the button under it. */
export function offerLesson(wish: TaskRoute | 'next', tone: TutorTone): OwlTurn {
  const today = getToday();
  const extra = wish === 'next' && !today.left;
  const weak = weakestSkill();
  const lesson = wish !== 'next' ? wish : extra ? (weak ? OF_SKILL[weak] : 'vocab') : today.next;
  const name = LESSONS[lesson] ?? LESSONS.vocab!;
  const line: Line = extra
    ? { en: `You finished everything today! Want some more? Try ${name.en}.`, vi: `Hôm nay em xong hết rồi! Muốn học thêm thì thử ${name.vi} nha.` }
    : wish === 'next'
      ? tone === 'snark'
        ? { en: `I have work for you. Next: ${name.en}.`, vi: `Cô có việc cho em đây. Tiếp theo: ${name.vi}.` }
        : { en: `I know just the thing. Next: ${name.en}.`, vi: `Cô có bài cho em nè. Tiếp theo: ${name.vi}.` }
      : tone === 'snark'
        ? { en: `Finally! Time for ${name.en}.`, vi: `Cuối cùng cũng chịu học! Vào ${name.vi} thôi.` }
        : { en: `Great idea! Time for ${name.en}.`, vi: `Ý hay đó! Mình vào ${name.vi} nha.` };
  return { line, mood: extra ? 'love' : tone === 'snark' ? 'surprised' : 'cheer', hints: [], done: false, lesson };
}
