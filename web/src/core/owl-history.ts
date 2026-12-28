import type { ChatLine } from './ai-tutor';

export type OwlSessionKind = 'talk' | 'desk-talk' | 'desk-fix' | 'desk-ask';

export interface OwlSessionMessage {
  who: 'learner' | 'owl' | 'partner';
  text: string;
  /** Vietnamese translation shown alongside English in scripted talk. */
  vi?: string;
  /** Corrected version of a learner sentence, when checked. */
  fixed?: string;
  at: number;
}

export interface OwlChatSession {
  id: string;
  kind: OwlSessionKind;
  mode: 'model' | 'script';
  title: string;
  topicId?: string;
  sceneId?: string;
  /** Next scripted step index when resuming an unfinished scripted talk. */
  step?: number;
  done?: boolean;
  startedAt: number;
  updatedAt: number;
  messages: OwlSessionMessage[];
}

export const OWL_SESSIONS_KEY = 'eng_owl_sessions_v1';
export const MAX_OWL_SESSIONS = 40;
export const MAX_MESSAGES_PER_SESSION = 120;
/** Tells an open chat that its saved copy is gone, so the next message does not bring it back. */
export const OWL_SESSION_DELETED = 'eng:owl-session-deleted';
const TITLE_LIMIT = 48;

const isMessage = (value: unknown): value is OwlSessionMessage => {
  if (!value || typeof value !== 'object') return false;
  const m = value as Record<string, unknown>;
  return (m.who === 'learner' || m.who === 'owl' || m.who === 'partner')
    && typeof m.text === 'string'
    && typeof m.at === 'number';
};

const isSession = (value: unknown): value is OwlChatSession => {
  if (!value || typeof value !== 'object') return false;
  const s = value as Record<string, unknown>;
  return typeof s.id === 'string'
    && (s.kind === 'talk' || s.kind === 'desk-talk' || s.kind === 'desk-fix' || s.kind === 'desk-ask')
    && (s.mode === 'model' || s.mode === 'script')
    && typeof s.title === 'string'
    && typeof s.startedAt === 'number'
    && typeof s.updatedAt === 'number'
    && Array.isArray(s.messages);
};

function writeAll(sessions: OwlChatSession[]): void {
  const capped = [...sessions]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_OWL_SESSIONS)
    .map(s => (s.messages.length > MAX_MESSAGES_PER_SESSION
      ? { ...s, messages: s.messages.slice(-MAX_MESSAGES_PER_SESSION) }
      : s));
  try {
    localStorage.setItem(OWL_SESSIONS_KEY, JSON.stringify(capped));
  } catch {
    // Storage quota hit: drop the oldest half once and retry so recent talks survive.
    try {
      localStorage.setItem(OWL_SESSIONS_KEY, JSON.stringify(capped.slice(0, Math.max(1, Math.floor(capped.length / 2)))));
    } catch { /* storage completely unavailable */ }
  }
}

export function createSessionId(): string {
  return `owl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function sessionTitleFrom(messages: OwlSessionMessage[], fallback: string): string {
  const first = messages.find(m => m.who === 'learner' && m.text.trim())?.text.replace(/\s+/g, ' ').trim();
  const base = first || fallback.trim() || 'Miss Owl';
  return base.length > TITLE_LIMIT ? `${base.slice(0, TITLE_LIMIT - 1).trimEnd()}…` : base;
}

export function listOwlSessions(): OwlChatSession[] {
  try {
    const raw = JSON.parse(localStorage.getItem(OWL_SESSIONS_KEY) ?? '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .filter(isSession)
      .map(s => ({ ...s, messages: s.messages.filter(isMessage) }))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}

export function getOwlSession(id: string): OwlChatSession | null {
  return listOwlSessions().find(s => s.id === id) ?? null;
}

/** Saves a session only once the learner has sent at least one message. */
export function saveOwlSession(session: OwlChatSession): void {
  if (!session.messages.some(m => m.who === 'learner' && m.text.trim())) return;
  const rest = listOwlSessions().filter(s => s.id !== session.id);
  writeAll([session, ...rest]);
}

export function deleteOwlSession(id: string): void {
  writeAll(listOwlSessions().filter(s => s.id !== id));
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(OWL_SESSION_DELETED, { detail: id }));
  }
}

export function sessionToChatLines(session: Pick<OwlChatSession, 'messages'>): ChatLine[] {
  return session.messages
    .filter(m => m.text.trim() !== '')
    .map(m => ({ who: m.who === 'learner' ? 'learner' : 'partner', text: m.text }));
}
