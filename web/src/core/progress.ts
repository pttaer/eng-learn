import type { Cefr } from './cefr';
import { getLocale, t } from './i18n';
import { ProgressionEngine } from './progression-engine';
import type { RouteId } from './router';
import { SerlGauntletEngine } from './serl-gauntlet-engine';
import { SRSCardState, SRSEngine } from './srs-engine';
import { ALL_SKILLS, SkillId, StorageManager } from '../utils/storage';

/**
 * The one place that says how the learner is doing. Today, the progress sheet, the skill chart, the widget,
 * reminders and Cô Cú all read from here, and everything is worked out from saved reviews, so Undo needs no extra step.
 */

/** 'mistakes' opens the mistake sheet; it has no screen of its own. */
export type TaskRoute = RouteId | 'mistakes';
export interface TodayTask {
  route: TaskRoute;
  label: string;
  done: number;
  goal: number;
  ok: boolean;
}
export interface TodayPlan {
  level: Cefr;
  personalized: boolean;
  tasks: TodayTask[];
  left: number;
  next: TaskRoute;
}
export interface SkillRecall {
  reviewed: number;
  /** Cards whose last review was a success. */
  remembered: number;
  /** Null until there are enough cards to say anything fair. */
  pct: number | null;
}

/** Fewer reviewed cards than this say nothing about a skill. */
export const MIN_CARDS = 5;

const SKILL_PREFIXES: Array<[RegExp, SkillId]> = [
  [/^(vocab|saved|colloc|mine)-/, 'vocab'],
  [/^gram-/, 'grammar'],
  [/^(read|reading)-/, 'reading'],
  [/^(listen|passage)-/, 'listening'],
  [/^(write|writing)-/, 'writing'],
  [/^(speak|speaking)-/, 'speaking'],
];
const skillOfCard = (id: string): SkillId | undefined => SKILL_PREFIXES.find(([prefix]) => prefix.test(id))?.[1];

const startOfToday = (): number => new Date().setHours(0, 0, 0, 0);

/** Today's tasks for this learner, counted from real review times. */
export function getToday(): TodayPlan {
  const start = startOfToday();
  const seen = { colloc: 0, vocab: 0, grammar: 0, reading: 0, listening: 0, writing: 0, speaking: 0 };
  for (const [id, card] of Object.entries(StorageManager.loadState().cardStates)) {
    if (!card || (card.lastReviewed ?? 0) < start) continue;
    // Words picked from an article count as reading for the day
    const kind = id.startsWith('colloc-') ? 'colloc' : id.startsWith('mine-') ? 'reading' : skillOfCard(id);
    if (kind) seen[kind]++;
  }
  // Articles read to the end count too, not only word cards
  seen.reading += ProgressionEngine.activityToday('reading');

  const once = (route: RouteId, count: number, label: string): TodayTask =>
    ({ route, label, done: Math.min(count, 1), goal: 1, ok: count >= 1 });
  const cards = (route: TaskRoute, count: number, goal: number, label: string): TodayTask => {
    const done = Math.min(count, goal);
    return { route, label: `${done}/${goal} ${label}`, done, goal, ok: count >= goal };
  };
  const vocab = (goal: number) => cards('vocab', seen.vocab, goal, t('tree.task_vocab_cards'));
  const colloc = (goal: number) => cards('colloc', seen.colloc, goal, t('tree.task_colloc_reviewed'));
  const activity = (route: RouteId, category: string, key: string) => once(route, ProgressionEngine.activityToday(category), t(key));

  const level = StorageManager.getLearnerLevel() || 'B2';
  const profile = StorageManager.getOnboardingProfile();
  // The study time chosen in Settings sets how many cards a day asks for
  const cardGoal = { 10: 5, 15: 8, 30: 12, 60: 18 }[StorageManager.getDailyTimeBudget()] ?? 12;
  const personalized = Boolean(profile?.goals.length);
  let tasks: TodayTask[];

  if (profile && personalized) {
    const beginner = level === 'A1' || level === 'A2';
    const speak = once('speak', seen.speaking, t('tree.goal_task_speak'));
    const sounds = activity('sounds', 'sounds', 'tree.goal_task_sounds');
    const byGoal: Record<string, TodayTask[]> = {
      // Beginners warm up with sounds and phrases before they have to speak on their own
      speaking: beginner ? [sounds, colloc(cardGoal), speak] : [speak, sounds],
      listening: [
        once('listen', seen.listening, t('tree.goal_task_listen')),
        beginner ? activity('drills', 'drill', 'tree.goal_task_drill') : activity('mediate', 'mediation', 'tree.goal_task_mediate'),
      ],
      vocab: [vocab(cardGoal), colloc(cardGoal)],
      reading_writing: [
        once('read', seen.reading, t('tree.goal_task_read')),
        once('write', seen.writing, t('tree.goal_task_write')),
      ],
    };
    const all = profile.goals.flatMap(goal => byGoal[goal] ?? []);
    tasks = all.filter((task, i) => all.findIndex(x => x.route === task.route) === i).slice(0, 3);
    if (tasks.length < 3 && !tasks.some(task => task.route === 'colloc')) tasks.push(colloc(cardGoal));
  } else {
    const scaled = (goal: number) => Math.max(3, Math.round(goal * cardGoal / 12));
    const listen = once('listen', seen.listening, t('tree.task_listen_one'));
    const speak = once('speak', seen.speaking, t('tree.task_speak_one'));
    const grammar = once('grammar', seen.grammar, t('tree.task_grammar_one'));
    const read = once('read', seen.reading, t('tree.task_read_one'));
    const write = once('write', seen.writing, t('tree.task_write_one'));
    // Listening and speaking stay in every day; reading and writing grow with the level
    const plans: Record<Cefr, TodayTask[]> = {
      A1: [vocab(scaled(8)), listen, speak],
      A2: [vocab(scaled(8)), colloc(scaled(5)), listen, speak],
      B1: [vocab(scaled(8)), colloc(scaled(8)), grammar, listen, speak],
      B2: [colloc(scaled(10)), listen, speak, read],
      C1: [colloc(scaled(12)), read, speak, write],
      C2: [colloc(scaled(12)), listen, speak, write],
    };
    tasks = plans[level] ?? plans.C2;
  }

  if (StorageManager.isWeaknessFirstEnabled()) {
    const fixed = ProgressionEngine.activityToday('mistake');
    // Mistakes made or put off today wait until tomorrow, so a finished day stays finished
    const goal = Math.min(2, fixed + SerlGauntletEngine.getDueRecords(start).length);
    if (goal > 0) tasks = [cards('mistakes', fixed, goal, t('tree.task_mistakes')), ...tasks];
  }

  const open = tasks.filter(task => !task.ok);
  return { level, personalized, tasks, left: open.length, next: open[0]?.route ?? 'tree' };
}

/** How much of what was practised in each skill the learner still got right at the last review. */
export function getSkillRecall(cards: Record<string, SRSCardState> = StorageManager.loadState().cardStates): Record<SkillId, SkillRecall> {
  const result = Object.fromEntries(ALL_SKILLS.map(skill => [skill, { reviewed: 0, remembered: 0, pct: null }])) as Record<SkillId, SkillRecall>;
  for (const [id, card] of Object.entries(cards)) {
    const skill = skillOfCard(id);
    if (!skill || !card?.lastReviewed) continue; // saved but never reviewed
    result[skill].reviewed++;
    if (card.repetitions > 0) result[skill].remembered++;
  }
  for (const recall of Object.values(result)) {
    if (recall.reviewed >= MIN_CARDS) recall.pct = Math.round((recall.remembered / recall.reviewed) * 100);
  }
  return result;
}

/** The skill with the lowest recall, or null when none is measured or nothing is slipping. */
export function weakestSkill(recall = getSkillRecall()): SkillId | null {
  const measured = ALL_SKILLS.filter(skill => (recall[skill].pct ?? 100) < 100);
  return measured.sort((a, b) => recall[a].pct! - recall[b].pct!)[0] ?? null;
}

type Bilingual = Record<'en' | 'vi', string>;
const TASK_NAMES: Partial<Record<TaskRoute, Bilingual>> = {
  mistakes: { en: 'fix old mistakes', vi: 'sửa câu sai cũ' },
  vocab: { en: 'word cards', vi: 'thẻ từ vựng' },
  colloc: { en: 'phrase cards', vi: 'thẻ cụm từ' },
  listen: { en: 'one listening task', vi: 'một bài nghe' },
  speak: { en: 'one speaking task', vi: 'một bài nói' },
  grammar: { en: 'one grammar card', vi: 'một thẻ ngữ pháp' },
  read: { en: 'one reading text', vi: 'một bài đọc' },
  write: { en: 'one writing task', vi: 'một bài viết' },
  sounds: { en: 'one sound exercise', vi: 'một bài luyện âm' },
  drills: { en: 'one short exercise', vi: 'một bài tập ngắn' },
  mediate: { en: 'one summary', vi: 'một bài tóm tắt' },
};
const SKILL_NAMES: Record<SkillId, Bilingual> = {
  vocab: { en: 'vocabulary', vi: 'từ vựng' },
  grammar: { en: 'grammar', vi: 'ngữ pháp' },
  reading: { en: 'reading', vi: 'đọc' },
  listening: { en: 'listening', vi: 'nghe' },
  writing: { en: 'writing', vi: 'viết' },
  speaking: { en: 'speaking', vi: 'nói' },
};

/** What Cô Cú calls a task inside a sentence. */
export const taskName = (route: TaskRoute): string => TASK_NAMES[route]?.[getLocale()] ?? '';

/** Cô Cú's answer to "How am I doing?", without an AI model. */
export function progressAnswer(): Bilingual {
  const { tasks, left } = getToday();
  const names = (lang: 'en' | 'vi') => tasks.filter(task => !task.ok).map(task => TASK_NAMES[task.route]?.[lang] ?? task.label).join(', ');
  const recall = getSkillRecall();
  const weak = weakestSkill(recall);
  const en = [left ? `Today you finished ${tasks.length - left} of ${tasks.length}. Still to do: ${names('en')}.` : `You finished all ${tasks.length} tasks today.`];
  const vi = [left ? `Hôm nay em xong ${tasks.length - left}/${tasks.length} bài. Còn: ${names('vi')}.` : `Hôm nay em xong hết ${tasks.length} bài rồi.`];
  if (weak) {
    const { remembered, reviewed } = recall[weak];
    en.push(`Your weakest skill is ${SKILL_NAMES[weak].en}: you remember ${remembered} of ${reviewed} cards.`);
    vi.push(`Em yếu nhất phần ${SKILL_NAMES[weak].vi}: nhớ ${remembered}/${reviewed} thẻ.`);
  } else if (ALL_SKILLS.every(skill => recall[skill].pct === null)) {
    en.push('I need a few more reviews before I can judge your skills.');
    vi.push('Em ôn thêm vài thẻ nữa cô mới biết em mạnh yếu chỗ nào.');
  }
  return { en: en.join(' '), vi: vi.join(' ') };
}

const shorten = (text: string, max: number): string => {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat;
};

/** The same numbers for the AI model. Built for each request, so it is never out of date. */
export function learnerFacts(): string {
  const state = StorageManager.loadState();
  const recall = getSkillRecall();
  const measured = ALL_SKILLS.filter(skill => recall[skill].pct !== null);
  const unknown = ALL_SKILLS.filter(skill => recall[skill].pct === null);
  const recentMistakes = SerlGauntletEngine.getActiveRecords()
    .slice(0, 3)
    .map(r => `"${shorten(r.learnerInput, 28)}" -> "${shorten(r.expectedOutput, 28)}"`);
  const recentWords = Object.values(state.savedWords ?? {})
    .sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0))
    .slice(0, 5)
    .map(w => shorten(w.word, 24));
  return [
    'Facts about this learner, from the app. Mention them only when they matter. Never invent other numbers.',
    `Level: ${StorageManager.getLearnerLevel()}. Streak: ${ProgressionEngine.getState().streak} days.`,
    progressAnswer().en,
    `Cards due for review now: ${SRSEngine.getDueCount(state.cardStates)}.`,
    measured.length ? `Cards remembered at the last review: ${measured.map(s => `${SKILL_NAMES[s].en} ${recall[s].remembered} of ${recall[s].reviewed}`).join(', ')}.` : '',
    unknown.length ? `Not enough data yet: ${unknown.map(s => SKILL_NAMES[s].en).join(', ')}.` : '',
    recentMistakes.length ? `Recent mistakes to keep in mind: ${recentMistakes.join('; ')}.` : '',
    recentWords.length ? `Recently saved words: ${recentWords.join(', ')}.` : '',
  ].filter(Boolean).join('\n');
}
