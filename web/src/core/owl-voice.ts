import { AudioSynthesizer } from './audio-synthesizer';

/** Miss Owl's voices, in the order android-voice.cjs mixes them. Named by how they sound. */
export const OWL_VOICES = ['bright', 'warm', 'deep'] as const;
export type OwlVoiceId = (typeof OWL_VOICES)[number];

/** Heard when a voice is picked in Settings. */
export const OWL_SAMPLE = {
  en: 'Hi! I am Miss Owl. Shall we practise a little today?',
  vi: 'Chào em, cô Cú đây. Hôm nay mình luyện một chút nhé!',
};

const KEY = 'eng_owl_voice_id';

export function owlVoice(): OwlVoiceId {
  const saved = localStorage.getItem(KEY) as OwlVoiceId;
  return OWL_VOICES.includes(saved) ? saved : 'bright';
}

export function setOwlVoice(id: string): void {
  try { localStorage.setItem(KEY, id); } catch { /* storage is full: she keeps the first voice */ }
}

const RATE = 0.95;
const LANG_TAG = { en: 'en-GB', vi: 'vi-VN' };

/** Makes a line that comes next, while another is being said. */
export function prepareAsOwl(text: string, lang: 'en' | 'vi'): void {
  if (!AudioSynthesizer.isMute()) AudioSynthesizer.prepareOwlVoice(text, LANG_TAG[lang], RATE, OWL_VOICES.indexOf(owlVoice()));
}

/** Says one line as Miss Owl: from the recordings in the chosen voice, or made in the app when it is a new line. */
export function speakAsOwl(text: string, lang: 'en' | 'vi', on: { onEnd?: () => void; onError?: () => void } = {}): void {
  if (AudioSynthesizer.isMute()) return on.onEnd?.();
  AudioSynthesizer.speak(text, {
    rate: RATE,
    pitch: 1,
    clipVoice: `owl-${owlVoice()}-${lang}`,
    owlVoice: OWL_VOICES.indexOf(owlVoice()),
    lang: lang === 'vi' || AudioSynthesizer.hasOwlVoice() ? LANG_TAG[lang] : undefined,
    ...on,
  });
}
