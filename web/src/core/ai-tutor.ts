import type { RoleplayScenario } from './conversation-partner-engine';
import type { Locale } from './i18n';
import { AskModel, askPhone, askServer, computerModelServer, phoneModel } from './model-link';

/**
 * What Cô Cú can do once there is an AI model: correct any sentence, answer any question and play any scene.
 * The model runs behind llama.cpp's server, in the Android app or on this computer; scripts/owl-model.cjs puts one
 * in either place. Without a model she teaches from owl-talk.ts, owl-practice.ts and tutor-bank.ts.
 */
/** The scene in which Miss Owl talks as herself. */
export const OWL_SCENE = 'owl-talk';

export type TutorTone = 'gentle' | 'snark';
export type OnText = (textSoFar: string) => void;
export interface ChatLine { who: 'partner' | 'learner'; text: string }

export interface TutorBrain {
  /** The corrected sentence, the same sentence when it is already right, or null when there is no usable answer. */
  fix(sentence: string, signal: AbortSignal): Promise<string | null>;
  /** Cô Cú's comment on a sentence. */
  remark(sentence: string, fixed: string, tone: TutorTone, locale: Locale, onText: OnText, signal: AbortSignal): Promise<string>;
  /** Answer to a question about English. Pass prior turns so follow-up questions keep context. */
  ask(question: string, locale: Locale, onText: OnText, signal: AbortSignal, history?: ChatLine[]): Promise<string>;
  startScene(scenario: RoleplayScenario): void;
  reply(lines: ChatLine[], onText: OnText, signal: AbortSignal): Promise<string>;
  /** Loads the model and lets it read everything before the learner's next words, so their answer comes at once. */
  prepare(lines: ChatLine[], signal: AbortSignal): Promise<void>;
}

// ---------- Marking a sentence ----------
export interface Mark { kind: 'same' | 'cut' | 'add'; text: string }

const plain = (text: string): string => text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const wordKey = (word: string): string => plain(word).toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

/** Word-by-word difference: what to cross out and what to write in. Case and edge punctuation do not count. */
export function markSentence(before: string, after: string): Mark[] {
  const a = plain(before).split(' ').filter(Boolean);
  const b = plain(after).split(' ').filter(Boolean);
  const same = (i: number, j: number) => wordKey(a[i]) === wordKey(b[j]);
  const lcs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lcs[i][j] = same(i, j) ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }
  const marks: Mark[] = [];
  let cut: string[] = [];
  let add: string[] = [];
  const flush = () => {
    if (cut.length) marks.push({ kind: 'cut', text: cut.join(' ') });
    if (add.length) marks.push({ kind: 'add', text: add.join(' ') });
    cut = [];
    add = [];
  };
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && same(i, j)) {
      flush();
      const last = marks[marks.length - 1];
      if (last?.kind === 'same') last.text += ` ${a[i]}`;
      else marks.push({ kind: 'same', text: a[i] });
      i++;
      j++;
    } else if (j >= b.length || (i < a.length && lcs[i + 1][j] >= lcs[i][j + 1])) {
      cut.push(a[i++]);
    } else {
      add.push(b[j++]);
    }
  }
  flush();
  return marks;
}

export const isUnchanged = (marks: Mark[]): boolean => marks.every(m => m.kind === 'same');

/** Small models sometimes chat instead of correcting. Keep the answer only if it is still the learner's sentence. */
export function acceptCorrection(sentence: string, answer: string): string | null {
  const line = plain(answer.split('\n').find(l => l.trim()) ?? '').replace(/^"(.*)"$/, '$1');
  const words = plain(sentence).split(' ').length;
  if (!line || line.split(' ').length > words * 2 + 3) return null;
  const kept = markSentence(sentence, line).filter(m => m.kind === 'same').reduce((n, m) => n + m.text.split(' ').length, 0);
  return kept / words >= 0.3 ? line : null;
}

/** Small models add Markdown stars and sometimes announce who is talking. Neither belongs on screen. */
export const tidyAnswer = (text: string): string =>
  text.replace(/\*+/g, '').trim().replace(/^(cô cú|miss owl)\s*:\s*/i, '');

type Bilingual = Record<Locale, string>;
export const sameText = (a: string, b: string): boolean => markSentence(a, b).every(m => m.kind === 'same');

// ---------- A real model ----------
/** Same wording as tools/llm-bench, so its scores apply here. */
const FIX_PROMPT = 'You correct English sentences. Reply with the corrected sentence only. ' +
  'If the sentence is already correct, repeat it unchanged.';
const REMARK_PROMPTS: Record<TutorTone, Bilingual> = {
  snark: {
    vi: 'Bạn là "Cô Cú", gia sư tiếng Anh mỏ hỗn, chuyên cà khịa học viên. Luôn chê thẳng và châm chọc hài hước lỗi hoặc sự lười biếng của học viên, không khen xã giao, không xin lỗi. Chỉ chê việc học, không chê ngoại hình, gia đình hay trí tuệ, không chửi thề. Viết tiếng Việt tự nhiên như người trẻ, tối đa 2 câu ngắn.',
    en: 'You are "Miss Owl", a sarcastic English tutor who teases learners. Always mock the mistake or the laziness with dry humour. No polite praise, no apologies. Tease only the studying, never looks, family or intelligence. No swearing. At most 2 short sentences.',
  },
  gentle: {
    vi: 'Bạn là "Cô Cú", gia sư tiếng Anh cho người Việt. Giải thích lỗi thật dễ hiểu, bằng tiếng Việt, tối đa 2 câu ngắn. Không khen xã giao.',
    en: 'You are "Miss Owl", an English tutor. Explain the mistake in very simple English, at most 2 short sentences. No empty praise.',
  },
};
const ASK_PROMPTS: Bilingual = {
  vi: 'Bạn là giáo viên tiếng Anh cho người Việt. Trả lời bằng tiếng Việt, tối đa 3 câu. Nếu không chắc, hãy nói là không chắc.',
  en: 'You are an English teacher. Answer in simple English, at most 3 sentences. If you are not sure, say so.',
};

/** Matches OwlModel.java `-c 4096`. Reserves room for template framing and model output. */
export const OWL_CONTEXT_WINDOW = 4096;
const TEMPLATE_OVERHEAD_TOKENS = 280;
const OUTPUT_MAX_TOKENS = 400;
const MAX_HISTORY_TOKENS = 3000;

/** Conservative token estimate for mixed EN/VI text (~2.6 chars/token + per-message framing). */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 2.6) + 6;
}

/**
 * Picks the most recent turns that fit within `tokenBudget`, always keeping at least the last
 * learner turn and starting on a learner turn so chat templates never reject a leading assistant line.
 */
export function selectRecentTurns(lines: ChatLine[], tokenBudget: number): ChatLine[] {
  const nonEmpty = lines.filter(l => l.text.trim() !== '');
  if (!nonEmpty.length) return [];
  const chosen: ChatLine[] = [];
  let used = 0;
  for (let i = nonEmpty.length - 1; i >= 0; i--) {
    const cost = estimateTokens(nonEmpty[i].text);
    if (chosen.length > 0 && used + cost > tokenBudget) break;
    chosen.push(nonEmpty[i]);
    used += cost;
  }
  chosen.reverse();
  const firstLearner = chosen.findIndex(l => l.who === 'learner');
  if (firstLearner >= 0) return chosen.slice(firstLearner);
  const lastLearner = [...nonEmpty].reverse().find(l => l.who === 'learner');
  return lastLearner ? [lastLearner] : [];
}

const historyBudget = (system: string): number =>
  Math.max(400, Math.min(MAX_HISTORY_TOKENS, OWL_CONTEXT_WINDOW - TEMPLATE_OVERHEAD_TOKENS - OUTPUT_MAX_TOKENS - estimateTokens(system)));

export class LocalModelBrain implements TutorBrain {
  private scene = '';
  /** In role-play she is someone else, who knows nothing about the learner's lessons. */
  private asHerself = false;

  private askModel: AskModel;

  /**
   * @param model a server address on this computer, or another way to reach a model
   * @param facts how the learner is doing, read again for each request
   */
  constructor(model: string | AskModel, private facts: () => string = () => '') {
    this.askModel = typeof model === 'string' ? askServer(model) : model;
  }

  /** The phone may shut the model down when memory runs low. The next request starts it again, so ask twice. */
  private async chat(system: string, turns: ChatLine[], temperature: number, onText: OnText, signal: AbortSignal): Promise<string> {
    try {
      return await this.chatOnce(system, turns, temperature, onText, signal);
    } catch (err) {
      if (signal.aborted) throw err;
      return this.chatOnce(system, turns, temperature, onText, signal);
    }
  }

  private async chatOnce(system: string, turns: ChatLine[], temperature: number, onText: OnText, signal: AbortSignal, maxTokens = OUTPUT_MAX_TOKENS): Promise<string> {
    let text = '';
    let cutOff = false;
    const rows = this.askModel({
      stream: true,
      max_tokens: maxTokens,
      temperature,
      chat_template_kwargs: { enable_thinking: false },
      messages: [
        { role: 'system', content: system },
        ...turns.map(l => ({ role: l.who === 'learner' ? 'user' : 'assistant', content: l.text })),
      ],
    }, signal);
    for await (const row of rows) {
      if (!row.startsWith('data: ') || row.includes('[DONE]')) continue;
      const choice = JSON.parse(row.slice(6)).choices?.[0];
      text += choice?.delta?.content ?? '';
      cutOff ||= choice?.finish_reason === 'length';
      if (tidyAnswer(text)) onText(tidyAnswer(text));
    }
    // Out of room: end at the last whole sentence
    return tidyAnswer(cutOff ? text.match(/^[\s\S]*[.!?]/)?.[0] ?? text : text);
  }

  async fix(sentence: string, signal: AbortSignal): Promise<string | null> {
    return acceptCorrection(sentence, await this.chat(FIX_PROMPT, [{ who: 'learner', text: sentence }], 0, () => {}, signal));
  }

  remark(sentence: string, fixed: string, tone: TutorTone, locale: Locale, onText: OnText, signal: AbortSignal): Promise<string> {
    const note = sameText(sentence, fixed) ? 'The sentence is correct.' : `Corrected sentence: ${fixed}`;
    return this.chat(REMARK_PROMPTS[tone][locale], [{ who: 'learner', text: `${sentence}\n(${note})` }], 0.7, onText, signal);
  }

  ask(question: string, locale: Locale, onText: OnText, signal: AbortSignal, history?: ChatLine[]): Promise<string> {
    const system = this.withFacts(ASK_PROMPTS[locale]);
    const lines = history?.length ? history : [{ who: 'learner' as const, text: question }];
    const turns = selectRecentTurns(lines, historyBudget(system));
    return this.chat(system, turns, 0.3, onText, signal);
  }

  private withFacts(prompt: string): string {
    const facts = this.facts();
    return facts ? `${prompt}\n\n${facts}` : prompt;
  }

  startScene(s: RoleplayScenario): void {
    this.asHerself = s.id === OWL_SCENE;
    // The opening line goes in the prompt: some chat templates refuse a conversation that starts with the assistant
    this.scene = `You are the ${s.partnerRole} in a role-play for a ${s.cefrLevel} English learner, who plays the ${s.learnerRole}. ` +
      `Setting: ${s.setting} The learner's goal: ${s.learnerGoal} You have just said: "${s.openingPartnerLine}" ` +
      `Use short sentences at ${s.cefrLevel} level, at most two. Stay in character and end with one question.`;
  }

  async reply(lines: ChatLine[], onText: OnText, signal: AbortSignal): Promise<string> {
    const { system, turns } = this.sceneRequest(lines);
    return this.chat(system, turns, 0.7, onText, signal);
  }

  async prepare(lines: ChatLine[], signal: AbortSignal): Promise<void> {
    // The model keeps what it has read; only the stand-in for the learner's words is read again
    const { system, turns } = this.sceneRequest([...lines, { who: 'learner', text: 'Hi' }]);
    await this.chatOnce(system, turns, 0, () => {}, signal, 1);
  }

  private sceneRequest(lines: ChatLine[]): { system: string; turns: ChatLine[] } {
    const system = this.asHerself ? this.withFacts(this.scene) : this.scene;
    return { system, turns: selectRecentTurns(lines, historyBudget(system)) };
  }
}

/** The model on the phone or on this computer, or null when there is none. */
export function createTutorBrain(facts?: () => string): TutorBrain | null {
  if (phoneModel()?.name) return new LocalModelBrain(askPhone, facts);
  const server = computerModelServer();
  return server ? new LocalModelBrain(server, facts) : null;
}
