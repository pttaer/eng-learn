/**
 * Turns the learner's speech into text. Uses the phone's own recogniser through MainActivity.java inside the
 * Android app, where WebView has none, and the browser's elsewhere. Neither is ours: the phone or the browser
 * decides whether the sound is handled on the device or by its maker's servers.
 */
export type SpeechInputProblem = 'denied' | 'silent' | 'failed';

export interface SpeechInputEvents {
  /** What has been understood so far. */
  onText: (text: string) => void;
  /** The learner stopped talking. Never empty. */
  onDone: (text: string) => void;
  onProblem: (problem: SpeechInputProblem) => void;
}

interface NativeBridge {
  isSpeechInputAvailable?: () => boolean;
  startListening?: (lang: string, id: string) => void;
  stopListening?: () => void;
}

type SpeechWindow = Window & {
  AndroidWidgetBridge?: NativeBridge;
  SpeechRecognition?: new () => any;
  webkitSpeechRecognition?: new () => any;
  __onNativeSpeech?: (id: string, type: string, text: string) => void;
};

const win = (): SpeechWindow => window as SpeechWindow;
const recogniser = () => win().SpeechRecognition ?? win().webkitSpeechRecognition;

export function canListen(): boolean {
  const native = win().AndroidWidgetBridge;
  if (native) return native.isSpeechInputAvailable?.() ?? false;
  return !!recogniser();
}

let nativeId = 0;

/** Listens for one sentence. Exactly one of onDone and onProblem runs, unless the returned function stops it first. */
export function listenOnce(events: SpeechInputEvents, lang = 'en-US'): () => void {
  let open = true;
  let heard = '';
  const finish = (problem?: SpeechInputProblem): void => {
    if (!open) return;
    open = false;
    if (heard) events.onDone(heard);
    else events.onProblem(problem ?? 'silent');
  };
  const hear = (text: string): void => {
    if (!open) return;
    heard = text.trim();
    if (heard) events.onText(heard);
  };

  const native = win().AndroidWidgetBridge;
  if (native?.startListening) {
    const id = `listen_${++nativeId}`;
    win().__onNativeSpeech = (from, type, text) => {
      if (from !== id) return;
      if (type === 'partial') hear(text);
      else if (type === 'final') { hear(text); finish(); }
      else finish(text === 'denied' || text === 'silent' ? text : 'failed');
    };
    native.startListening(lang, id);
    return () => { open = false; native.stopListening?.(); };
  }

  const Recogniser = recogniser();
  if (!Recogniser) {
    events.onProblem('failed');
    return () => {};
  }
  const rec = new Recogniser();
  rec.lang = lang;
  rec.interimResults = true;
  rec.onresult = (e: any) => hear(Array.from(e.results as ArrayLike<any>, r => r[0].transcript).join(' '));
  rec.onerror = (e: any) => finish(
    e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : e.error === 'no-speech' ? 'silent' : 'failed');
  rec.onend = () => finish();
  try {
    rec.start();
  } catch {
    finish('failed');
  }
  return () => { open = false; try { rec.abort(); } catch { /* already over */ } };
}
