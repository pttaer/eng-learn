/**
 * How the page reaches an AI model: over HTTP to llama.cpp's server on this computer, or through OwlModel.java,
 * which runs the same server inside the Android app. Both take the same request and stream the same answer lines.
 */
export type AskModel = (body: object, signal: AbortSignal) => AsyncGenerator<string>;

/** Models the phone can download by itself. OwlModel.java holds their addresses. */
export type DownloadableModel = 'e2b' | 'e4b';

interface PhoneBridge {
  status(): string;
  choose(): void;
  download?(which: DownloadableModel): void;
  cancelDownload?(): void;
  remove(): void;
  warm(): void;
  ask(id: string, body: string): void;
  stop(id: string): void;
}
interface PackBridge {
  status(): string;
  download(): void;
  cancelDownload(): void;
  remove(): void;
}
type ModelWindow = Window & {
  AndroidOwlPack?: PackBridge;
  AndroidOwlModel?: PhoneBridge;
  __onOwlModel?: (id: string, type: string, text: string) => void;
};
const win = (): ModelWindow => window as ModelWindow;

export function askServer(server: string): AskModel {
  return async function* (body, signal) {
    const res = await fetch(`${server}/v1/chat/completions`, {
      method: 'POST',
      signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok || !res.body) throw new Error(`Model server answered ${res.status}`);
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let pending = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      pending += decoder.decode(value, { stream: true });
      const rows = pending.split('\n');
      pending = rows.pop() ?? '';
      yield* rows;
    }
    if (pending) yield pending;
  };
}

// ---------- The model on the phone ----------
type Listener = (type: string, text: string) => void;
const listeners = new Map<string, Set<Listener>>();
let lastId = 0;

function on(id: string, listener: Listener): () => void {
  // A copy, because a listener may redraw its row and add a new one, which must not hear this same event
  win().__onOwlModel = (from, type, text) => [...(listeners.get(from) ?? [])].forEach(l => l(type, text));
  const all = listeners.get(id) ?? new Set();
  listeners.set(id, all.add(listener));
  return () => {
    all.delete(listener);
    if (!all.size) listeners.delete(id);
  };
}

export const askPhone: AskModel = async function* (body, signal) {
  const bridge = win().AndroidOwlModel!;
  const id = `ask_${++lastId}`;
  const queue: string[] = [];
  let over = false;
  let problem: Error | null = null;
  let wake = (): void => {};
  const finish = (error: Error | null): void => { over = true; problem = error; wake(); };
  const off = on(id, (type, text) => {
    if (type === 'line') { queue.push(text); wake(); }
    else finish(type === 'end' ? null : new Error(text));
  });
  const stop = (): void => finish(new Error('stopped'));
  signal.addEventListener('abort', stop, { once: true });
  try {
    if (signal.aborted) throw new Error('stopped');
    bridge.ask(id, JSON.stringify(body));
    for (;;) {
      if (signal.aborted) throw new Error('stopped');
      if (queue.length) yield queue.shift()!;
      else if (over) break;
      else await new Promise<void>(ok => { wake = ok; });
    }
    if (problem) throw problem;
  } finally {
    signal.removeEventListener('abort', stop);
    off();
    // Harmless once it has ended; stops the model when the caller left early
    if (!over || signal.aborted) bridge.stop(id);
  }
};

export interface PhoneModel {
  /** File name, or '' while there is no model. */
  name: string;
  bytes: number;
  /** Percentage while a file is being copied in, otherwise -1. */
  importing: number;
  /** Percentage while downloading in the background, otherwise -1. */
  downloading?: number;
  downloadDone?: number;
  downloadTotal?: number;
}

/** null where the app cannot run a model: in a browser, on iOS, and on Android phones before version 9 or without a 64-bit chip. */
export function phoneModel(): PhoneModel | null {
  try {
    const status = JSON.parse(win().AndroidOwlModel?.status() ?? 'null');
    return status?.supported ? status : null;
  } catch {
    return null;
  }
}
/** Whether the learner can write or ask anything. Without a model Cô Cú teaches from her prepared lessons. */
export const hasOwlModel = (): boolean => Boolean(phoneModel()?.name || computerModelServer());
export const choosePhoneModel = (): void => win().AndroidOwlModel?.choose();
export const canDownloadPhoneModel = (): boolean => typeof win().AndroidOwlModel?.download === 'function';
export const downloadPhoneModel = (which: DownloadableModel): void => win().AndroidOwlModel?.download?.(which);
export const cancelPhoneModelDownload = (): void => win().AndroidOwlModel?.cancelDownload?.();
export const removePhoneModel = (): void => win().AndroidOwlModel?.remove();
/** Loading takes a while, so start before the first question. Does nothing without a model on the phone. */
export const warmPhoneModel = (): void => { if (phoneModel()?.name) win().AndroidOwlModel!.warm(); };
/** type: progress (percentage), done, cancelled, or error (space, not_model, download_failed, failed). Returns how to stop listening. */
export const onPhoneModelChange = (listener: Listener): (() => void) => on('import', listener);

// ---------- What she hears and speaks with on the phone ----------
export interface SpeechPack {
  ready: boolean;
  bytes: number;
  /** Percentage while downloading in the background, otherwise -1. */
  downloading: number;
}

/** null where the app has no voice of its own: in a browser, on iOS, and on phones without a 64-bit ARM chip. */
export function speechPack(): SpeechPack | null {
  try {
    const status = JSON.parse(win().AndroidOwlPack?.status() ?? 'null');
    return status?.supported ? status : null;
  } catch {
    return null;
  }
}
export const downloadSpeechPack = (): void => win().AndroidOwlPack?.download();
export const cancelSpeechPackDownload = (): void => win().AndroidOwlPack?.cancelDownload();
export const removeSpeechPack = (): void => win().AndroidOwlPack?.remove();
/** type: progress (percentage), done, removed, cancelled, or error (space, download_failed). Returns how to stop listening. */
export const onSpeechPackChange = (listener: Listener): (() => void) => on('pack', listener);

declare const __OWL_SERVER__: string;
/** The server to use on a computer. Only loopback addresses are accepted. `npm run model:pc` fills in the default. */
export function computerModelServer(): string | null {
  const fallback = typeof __OWL_SERVER__ === 'string' ? __OWL_SERVER__ : '';
  const server = (localStorage.getItem('eng_ai_server') ?? fallback).trim().replace(/\/+$/, '');
  return /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(server) ? server : null;
}
