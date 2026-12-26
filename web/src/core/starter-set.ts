import { ChoiceItem, DrillSetFile } from './exercise-engine';
import type { Cefr } from './cefr';
import type { LearnerGoal } from '../utils/storage';
import drillData from '../assets/data/drill-sets.json';

/**
 * The five questions of the first lesson, for each level and goal. All of them are tap-to-choose,
 * the first is the easiest, and none needs a reading passage, typing or the microphone.
 */
const PICKS: Record<Exclude<Cefr, 'C2'>, Record<LearnerGoal, readonly string[]>> = {
  A1: {
    speaking: ['ex-a1-small-cafe-1', 'ex-a1-food-and-drink-2', 'ex-a1-small-cafe-4', 'ex-a1-word-endings-1', 'ex-a1-my-family-5'],
    listening: ['ex-a1-small-cafe-1', 'ex-a1-voice-messages-1', 'ex-a1-times-and-numbers-1', 'ex-a1-voice-messages-5', 'ex-a1-small-cafe-5'],
    vocab: ['ex-a1-food-and-drink-4', 'ex-a1-food-and-drink-2', 'ex-a1-around-town-2', 'ex-a1-short-messages-4', 'ex-a1-around-town-5'],
    reading_writing: ['ex-a1-about-me-1', 'ex-a1-about-me-3', 'ex-a1-around-town-4', 'ex-a1-about-me-5', 'ex-a1-short-messages-4'],
  },
  A2: {
    speaking: ['ex-a2-making-plans-1', 'ex-a2-make-do-take-1', 'ex-a2-making-plans-5', 'ex-a2-which-is-better-2', 'ex-a2-feeling-ill-5'],
    listening: ['ex-a2-announcements-1', 'ex-a2-making-plans-1', 'ex-a2-holiday-stories-2', 'ex-a2-making-plans-5', 'ex-a2-holiday-stories-5'],
    vocab: ['ex-a2-make-do-take-1', 'ex-a2-make-do-take-3', 'ex-a2-feeling-ill-2', 'ex-a2-feeling-ill-3', 'ex-a2-make-do-take-5'],
    reading_writing: ['ex-a2-polite-messages-2', 'ex-a2-joining-ideas-3', 'ex-a2-polite-messages-1', 'ex-a2-polite-messages-4', 'ex-a2-joining-ideas-1'],
  },
  B1: {
    speaking: ['ex-b1-listen-real-meaning-1', 'ex-b1-daily-phrasal-verbs-2', 'ex-b1-if-sentences-3', 'ex-b1-listen-real-meaning-4', 'ex-b1-confusing-words-1'],
    listening: ['ex-b1-listen-messages-1', 'ex-b1-listen-messages-2', 'ex-b1-listen-real-meaning-4', 'ex-b1-listen-travel-1', 'ex-b1-listen-real-meaning-2'],
    vocab: ['ex-b1-daily-phrasal-verbs-2', 'ex-b1-confusing-words-1', 'ex-b1-daily-phrasal-verbs-4', 'ex-b1-confusing-words-3', 'ex-b1-if-sentences-5'],
    reading_writing: ['ex-b1-write-request-4', 'ex-b1-write-linking-3', 'ex-b1-write-request-1', 'ex-b1-write-linking-5', 'ex-b1-write-linking-1'],
  },
  B2: {
    speaking: ['ex-b2-listen-short-forms-3', 'ex-b2-verb-patterns-1', 'ex-b2-listen-short-forms-5', 'ex-b2-past-regrets-5', 'ex-b2-discussion-words-4'],
    listening: ['ex-b2-listen-short-forms-3', 'ex-b2-listen-seminar-1', 'ex-b2-listen-short-forms-5', 'ex-b2-listen-seminar-2', 'ex-b2-listen-short-forms-2'],
    vocab: ['ex-b2-discussion-words-2', 'ex-b2-discussion-words-4', 'ex-b2-confused-pairs-1', 'ex-b2-confused-pairs-3', 'ex-b2-verb-patterns-4'],
    reading_writing: ['ex-b2-write-tone-1', 'ex-b2-write-tone-4', 'ex-b2-past-regrets-1', 'ex-b2-confused-pairs-1', 'ex-b2-write-paragraph-4'],
  },
  C1: {
    speaking: ['ex-short-dialogues-5', 'ex-communication-1', 'ex-implied-meaning-1', 'ex-ellipsis-4', 'ex-idiomatic-1'],
    listening: ['ex-short-dialogues-5', 'ex-can-you-understand-3', 'ex-implied-meaning-1', 'ex-voicemail-1', 'ex-short-dialogues-3'],
    vocab: ['ex-idiomatic-1', 'ex-communication-1', 'ex-idiomatic-3', 'ex-statements-opinions-2', 'ex-communication-3'],
    reading_writing: ['ex-formal-informal-3', 'ex-formal-informal-1', 'ex-reporting-2', 'ex-formal-informal-5', 'ex-communication-5'],
  },
};

/** What the question asks, in Vietnamese, for learners who cannot read it in English yet. */
export const PROMPT_VI: Record<string, string> = {
  'ex-a1-small-cafe-1': 'Khách muốn gọi gì?',
  'ex-a1-small-cafe-4': 'Câu nào trả lời đúng cho câu bạn nghe?',
  'ex-a1-small-cafe-5': 'Có chuyện gì vậy?',
  'ex-a1-food-and-drink-2': 'Mình khát. Cho mình một … nước được không?',
  'ex-a1-food-and-drink-4': 'Cái nào là trái cây?',
  'ex-a1-word-endings-1': 'Bạn nghe thấy từ nào?',
  'ex-a1-my-family-5': 'Bạn quê ở Đà Nẵng hả? Chọn câu trả lời đúng.',
  'ex-a1-voice-messages-1': 'Nam đang ở đâu?',
  'ex-a1-voice-messages-5': 'Cây dù (ô) ở đâu?',
  'ex-a1-times-and-numbers-1': 'Cái túi bao nhiêu tiền?',
  'ex-a1-around-town-2': 'Tom đang ở … . Tàu của anh ấy chạy lúc chín giờ.',
  'ex-a1-around-town-4': 'Câu này nghĩa là gì?',
  'ex-a1-around-town-5': 'Xin lỗi, chỉ giúp tôi … tới bảo tàng được không?',
  'ex-a1-short-messages-4': 'Câu nào hợp để kết thúc tin nhắn cho bạn bè?',
  'ex-a1-about-me-1': 'Mình thích trà, … mình không thích cà phê.',
  'ex-a1-about-me-3': 'Câu nào đúng?',
  'ex-a1-about-me-5': 'Chị (em) gái mình mê nhạc. … chơi ghi-ta.',
  'ex-a2-making-plans-1': 'Người nói muốn làm gì?',
  'ex-a2-making-plans-5': 'Ý người nói là gì?',
  'ex-a2-announcements-1': 'Tàu đi Oxford chạy từ sân ga nào?',
  'ex-a2-holiday-stories-2': 'Họ đi bằng gì?',
  'ex-a2-holiday-stories-5': 'Người nói thấy hai nhà hàng thế nào?',
  'ex-a2-polite-messages-1': 'Bạn viết cho cô giáo Anna Brown. Mở đầu thế nào là hợp nhất?',
  'ex-a2-polite-messages-2': 'Bạn cần xin vài tấm hình từ đồng nghiệp. Câu nào lịch sự nhất?',
  'ex-a2-joining-ideas-1': 'Câu nào đúng?',
};

let choices: Map<string, ChoiceItem> | null = null;

export function starterItems(level: Cefr, goal: LearnerGoal): ChoiceItem[] {
  if (!choices) {
    choices = new Map();
    for (const set of (drillData as unknown as DrillSetFile).sets) {
      for (const item of set.items) if (item.type === 'choice') choices.set(item.id, item);
    }
  }
  const row = PICKS[level === 'C2' ? 'C1' : level];
  return (row[goal] ?? row.vocab).map(id => choices!.get(id)).filter((i): i is ChoiceItem => Boolean(i));
}

/** The full English sentence a question leaves the learner with, or null when it does not contain one. */
export function sentenceFrom(item: ChoiceItem): string | null {
  const right = item.options[item.answer];
  if (item.prompt.includes('___')) return item.prompt.replace('___', right);
  // Role labels and long recordings do not make a sentence to take home
  if (item.speak && !item.speak.includes(':') && item.speak.split(' ').length > 3 && item.speak.length <= 90) return item.speak;
  return /^[A-Z].*\s.*[.?!]$/.test(right) ? right : null;
}
