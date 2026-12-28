import type { TutorTone } from '../core/ai-tutor';
import { t } from '../core/i18n';
import { MotionEngine } from '../core/motion-engine';
import { escapeHtml } from './html';

export const TONE_KEY = 'eng_tutor_tone';
/** The voice the learner picked, or null before the first visit. */
export function getTutorTone(): TutorTone | null {
  const saved = localStorage.getItem(TONE_KEY);
  return saved === 'snark' || saved === 'gentle' ? saved : null;
}

/** Little lines about what she is up to while an answer is on its way. Ends by itself once something else is written there. */
export function museIn(el: HTMLElement): void {
  const lines = t('talk.thinking').split('|').sort(() => Math.random() - 0.5);
  let at = 0;
  const write = (): void => {
    el.textContent = lines[at];
    if (MotionEngine.isReducedMotion()) return;
    // Each line hops up into place
    el.animate?.([{ translate: '0 10px', opacity: 0 }, { translate: '0 -3px', opacity: 1, offset: 0.6 }, { translate: '0 0' }],
      { duration: 380, easing: 'ease-out' });
  };
  write();
  const timer = window.setInterval(() => {
    if (!el.isConnected || el.textContent !== lines[at]) {
      window.clearInterval(timer);
      el.removeAttribute('aria-live');
      return;
    }
    // A screen reader hears the first line only
    el.setAttribute('aria-live', 'off');
    at = (at + 1) % lines.length;
    write();
  }, 2800);
}

/** Cô Cú's faces. Every part is in the drawing; ai-tutor.css shows the ones each mood needs. */
export type OwlMood =
  | 'idle' | 'reading' | 'unimpressed' | 'pleased'
  | 'happy' | 'love' | 'wink' | 'sleepy' | 'sad' | 'surprised' | 'pout'
  | 'shy' | 'hug' | 'cheer' | 'touched' | 'curious' | 'kiss';

/** Her face for a finished exercise: a low score gets a hug, not a sad look. Without a score, finishing is reason enough to be happy. */
export function scoreMood(pct?: number): OwlMood {
  if (pct === undefined) return 'happy';
  return pct >= 90 ? 'love' : pct >= 60 ? 'cheer' : 'hug';
}

export interface OwlOptions {
  /** Leave out when a parent element carries data-mood. */
  mood?: OwlMood;
  className?: string;
  /** Read out by screen readers. Without it the drawing is decoration. */
  label?: string;
}

const HEART = 'M0 9C-13 1-10-8-5-8-2-8 0-6 0-4 0-6 2-8 5-8 10-8 13 1 0 9Z';

let drawn = 0;

/** Cô Cú, the app's mascot. */
export function owl({ mood, className = '', label }: OwlOptions = {}): string {
  // Each drawing needs its own ids: a clip path inside a hidden copy would hide the eyes of the others
  const id = `owl-${++drawn}`;
  const eye = (side: 'l' | 'r', x: number): string => `
    <circle class="owl-white" cx="${x}" cy="44" r="17"/>
    <g class="owl-open is-${side}" clip-path="url(#${id}-${side})">
      <g class="owl-pupil"><circle cx="${x}" cy="44" r="11"/><circle class="owl-shine" cx="${x + 3.6}" cy="39.6" r="3.6"/><circle class="owl-shine" cx="${x - 4}" cy="48.6" r="1.9"/></g>
      <path class="owl-water" d="M${x - 14} 54q7-5 14 0t14 0v9h-28Z"/>
      <rect class="owl-lid" x="${x - 18}" y="-10" width="36" height="36"/>
    </g>
    <path class="owl-shut is-up is-${side}" d="M${x - 9} 48q9-13 18 0"/>
    <path class="owl-shut is-down is-${side}" d="M${x - 9} 43q9 10 18 0"/>
    <path class="owl-heart" d="${HEART}" transform="translate(${x} 44)"/>
    <circle class="owl-ring" cx="${x}" cy="44" r="17"/>`;
  const a11y = label ? `role="img" aria-label="${escapeHtml(label)}"` : 'aria-hidden="true"';
  return `
  <svg class="owl ${className}" viewBox="0 0 96 84" ${mood ? `data-mood="${mood}"` : ''} ${a11y} focusable="false">
    <defs>
      <clipPath id="${id}-l"><circle cx="31" cy="44" r="17"/></clipPath>
      <clipPath id="${id}-r"><circle cx="65" cy="44" r="17"/></clipPath>
    </defs>
    <path class="owl-wing is-raised is-l" d="M7 60C-6 56-13 45-11 33c9 1 18 9 22 20Z"/>
    <path class="owl-wing is-raised is-r" d="M89 60c13-4 20-15 18-27-9 1-18 9-22 20Z"/>
    <path class="owl-head" d="M11 13C10 4 15 0 21 4c8 5 16 7 27 7s19-2 27-7c6-4 11 0 10 9 0 5 2 9 4 14 3 8 4 16 3 24-3 21-19 32-44 32S7 72 4 51c-1-8 0-16 3-24 2-5 4-9 4-14Z"/>
    <path class="owl-tuft" d="M42 17.5q3 5 6 0 3 5 6 0"/>
    <g class="owl-blush"><ellipse cx="17" cy="65" rx="7" ry="4.5"/><ellipse cx="79" cy="65" rx="7" ry="4.5"/></g>
    ${eye('l', 31)}${eye('r', 65)}
    <path class="owl-brow is-worried" d="M20 26 33 20.5M76 26 63 20.5"/>
    <path class="owl-brow is-cross" d="M20 21 35 27M76 21 61 27"/>
    <path class="owl-brow is-lifted" d="M57 21q8-7 16-1"/>
    <path class="owl-mouth" d="M41.5 65h13c0 8-3 11-6.5 11s-6.5-3-6.5-11Z"/>
    <path class="owl-beak" d="m48 57.5 5 4.5-5 6.5-5-6.5Z"/>
    <path class="owl-tear" d="M20 59c4 5 5.5 7.5 5.5 10a5.5 5.5 0 0 1-11 0c0-2.5 1.5-5 5.5-10Z"/>
    <path class="owl-zzz" d="M80-9h7l-7 8h7M92-19h5l-5 6h5"/>
    <path class="owl-kiss" d="${HEART}" transform="translate(88 8) rotate(14)"/>
    <path class="owl-hug" d="${HEART}" transform="translate(48 77) scale(1.45)"/>
    <path class="owl-wing is-folded is-l" d="M5 63c10-2 22 3 32 15-9 9-25 8-31-1-3-4-3-9-1-14Z"/>
    <path class="owl-wing is-folded is-r" d="M91 63c-10-2-22 3-32 15 9 9 25 8 31-1 3-4 3-9 1-14Z"/>
  </svg>`;
}
