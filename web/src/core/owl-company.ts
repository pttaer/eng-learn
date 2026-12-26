import { daysSince } from '../utils/streak';
import type { OwlMood } from '../utils/owl';
import type { TutorTone } from './ai-tutor';

/** What Cô Cú says when the learner opens a task through her instead of the plain button. */
const KEY = 'eng_owl_company';
const SURPRISES = ['nap', 'snack', 'spin', 'hug'] as const;
export type CompanyLine = 'late' | 'back' | 'again' | 'last' | 'go' | typeof SURPRISES[number];

export interface CompanyMemory {
  day: string;
  /** Tasks opened with her today, so she notices a second try. */
  routes: string[];
  /** Said today; everything but "go" is said once a day. */
  said: CompanyLine[];
}

export interface CompanyMoment {
  route: string;
  left: number;
  hour: number;
  today: string;
  /** Last day with any practice, or '' for a new learner. */
  lastActive: string;
  random: () => number;
}

const MOODS: Record<CompanyLine, Record<TutorTone, OwlMood>> = {
  late: { gentle: 'sleepy', snark: 'sleepy' },
  back: { gentle: 'touched', snark: 'shy' },
  again: { gentle: 'wink', snark: 'unimpressed' },
  last: { gentle: 'cheer', snark: 'surprised' },
  go: { gentle: 'kiss', snark: 'unimpressed' },
  nap: { gentle: 'surprised', snark: 'surprised' },
  snack: { gentle: 'happy', snark: 'shy' },
  spin: { gentle: 'curious', snark: 'curious' },
  hug: { gentle: 'hug', snark: 'shy' },
};
export const companyMood = (line: CompanyLine, tone: TutorTone): OwlMood => MOODS[line][tone];

/** The most telling thing about this moment comes first; a surprise only fills an ordinary one. */
export function pickCompanyLine(moment: CompanyMoment, memory: CompanyMemory | null): { line: CompanyLine; memory: CompanyMemory } {
  const past = memory?.day === moment.today ? memory : { day: moment.today, routes: [], said: [] };
  const fresh = (line: CompanyLine): boolean => !past.said.includes(line);
  const surprises = SURPRISES.filter(fresh);

  let line: CompanyLine = 'go';
  if ((moment.hour >= 23 || moment.hour < 4) && fresh('late')) line = 'late';
  else if (moment.lastActive && daysSince(moment.lastActive, moment.today) >= 3 && fresh('back')) line = 'back';
  else if (past.routes.includes(moment.route) && fresh('again')) line = 'again';
  else if (moment.left === 1 && fresh('last')) line = 'last';
  else if (surprises.length && moment.random() < 0.25) line = surprises[Math.floor(moment.random() * surprises.length)];

  return {
    line,
    memory: { day: moment.today, routes: [...new Set([...past.routes, moment.route])], said: [...new Set([...past.said, line])] },
  };
}

export function loadCompanyMemory(): CompanyMemory | null {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return m && typeof m.day === 'string' && Array.isArray(m.routes) && Array.isArray(m.said) ? m : null;
  } catch {
    return null;
  }
}

export function saveCompanyMemory(memory: CompanyMemory): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(memory));
  } catch { /* storage is full: she only forgets what she said */ }
}
