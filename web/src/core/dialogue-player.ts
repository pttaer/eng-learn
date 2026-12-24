import { AudioSynthesizer } from './audio-synthesizer';
import { getKokoroAudioUrl } from './kokoro-audio-manifest';

export interface DialogueTurn {
  speaker: string;
  voice: 'f' | 'm';
  text: string;
}

const FEMALE_VOICE = /female|zira|aria|jenny|sonia|libby|hazel|susan|samantha|karen|moira|tessa|fiona|serena|kate|google us english/i;
const MALE_VOICE = /(^|[^e])male|david|mark|guy|ryan|george|daniel|alex|fred|oliver|james|thomas/i;
const TURN_GAP_MS = 280;

/** Reads a dialogue turn by turn, one voice per speaker. */
export class DialoguePlayer {
  // Every play or stop bumps this, so callbacks of an older run end quietly
  private static run = 0;
  private static timer: ReturnType<typeof setTimeout> | null = null;

  public static play(turns: DialogueTurn[], rate: number, onEnd?: () => void): void {
    this.stop();
    const run = this.run;
    const speakers = [...new Set(turns.map(turn => turn.speaker))];

    const next = (index: number): void => {
      if (run !== this.run) return;
      const turn = turns[index];
      if (!turn) {
        onEnd?.();
        return;
      }
      const hasClip = Boolean(getKokoroAudioUrl(turn.text));
      AudioSynthesizer.speak(turn.text, {
        rate,
        pitch: hasClip ? 1.0 : this.pitchFor(turn, turns, speakers),
        voice: hasClip ? null : this.voiceFor(turn, turns, speakers),
        onEnd: () => {
          if (run === this.run) this.timer = setTimeout(() => next(index + 1), TURN_GAP_MS);
        },
        onError: () => {
          if (run === this.run) onEnd?.();
        },
      });
    };
    next(0);
  }

  public static stop(): void {
    this.run += 1;
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    AudioSynthesizer.stopSpeech();
  }

  /** Phones often have one English voice only, so pitch alone must tell the speakers apart. */
  private static pitchFor(turn: DialogueTurn, turns: DialogueTurn[], speakers: string[]): number {
    const step = this.rankInGender(turn, turns, speakers) * 0.14;
    return turn.voice === 'f' ? 1.12 + step : 0.86 - step;
  }

  private static rankInGender(turn: DialogueTurn, turns: DialogueTurn[], speakers: string[]): number {
    return speakers.filter(name => turns.find(t => t.speaker === name)?.voice === turn.voice).indexOf(turn.speaker);
  }

  private static voiceFor(turn: DialogueTurn, turns: DialogueTurn[], speakers: string[]): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const pattern = turn.voice === 'f' ? FEMALE_VOICE : MALE_VOICE;
    const matches = window.speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().startsWith('en') && pattern.test(v.name));
    if (matches.length === 0) return null;
    return matches[this.rankInGender(turn, turns, speakers) % matches.length] ?? null;
  }
}
