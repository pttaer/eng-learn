/**
 * Measures the two resonances (F1, F2) that tell vowels apart, from microphone samples.
 * Linear prediction gives the smooth outline of the mouth's resonances, so the result does not
 * jump to whichever voice harmonic happens to be loudest.
 */

const TARGET_RATE = 10000;
const LPC_ORDER = 12;
const STEP_HZ = 10;
const MIN_RMS = 0.01;
/** Rooms and phones differ in loudness: a frame counts as the vowel when it is this close to the loudest one. */
const VOWEL_LEVEL = 0.35;
const MIN_VOWEL_FRAMES = 3;
const MIN_PEAK = 0.35;

export interface Formants {
  f1: number;
  f2: number;
}

export interface TakeFrame {
  timeMs: number;
  rms: number;
  /** Null when the frame is silent, noisy or a voiceless consonant. */
  formants: Formants | null;
}

export interface VowelTake extends Formants {
  durationMs: number;
}

export function rmsOf(samples: ArrayLike<number>): number {
  let sum = 0;
  for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
  return samples.length ? Math.sqrt(sum / samples.length) : 0;
}

/** Averages the samples that fall in each output step, which also filters out what is above the new range. */
function downsample(samples: ArrayLike<number>, sampleRate: number): Float64Array {
  const ratio = sampleRate / TARGET_RATE;
  if (ratio <= 1) return Float64Array.from(samples);
  const half = Math.ceil(ratio * 4);
  const out = new Float64Array(Math.floor(samples.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const centre = i * ratio;
    let sum = 0;
    let weight = 0;
    for (let k = Math.max(0, Math.ceil(centre - half)); k <= Math.min(samples.length - 1, centre + half); k++) {
      const x = (k - centre) / ratio;
      const sinc = x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x);
      const w = sinc * (0.5 + 0.5 * Math.cos((Math.PI * (k - centre)) / half));
      sum += samples[k] * w;
      weight += w;
    }
    out[i] = weight ? sum / weight : 0;
  }
  return out;
}

function linearPrediction(x: Float64Array): Float64Array | null {
  const r = new Float64Array(LPC_ORDER + 1);
  for (let lag = 0; lag <= LPC_ORDER; lag++) {
    for (let i = lag; i < x.length; i++) r[lag] += x[i] * x[i - lag];
  }
  if (r[0] <= 0) return null;
  let a = new Float64Array(LPC_ORDER + 1);
  a[0] = 1;
  let error = r[0];
  for (let i = 1; i <= LPC_ORDER; i++) {
    let acc = r[i];
    for (let j = 1; j < i; j++) acc += a[j] * r[i - j];
    const k = -acc / error;
    const next = Float64Array.from(a);
    for (let j = 1; j < i; j++) next[j] = a[j] + k * a[i - j];
    next[i] = k;
    a = next;
    error *= 1 - k * k;
    if (error <= 0) return null;
  }
  return a;
}

/** F1 and F2 of one short frame, or null when it holds no clear vowel. */
export function measureFormants(samples: ArrayLike<number>, sampleRate: number): Formants | null {
  if (rmsOf(samples) < MIN_RMS) return null;
  let crossings = 0;
  for (let i = 1; i < samples.length; i++) if (samples[i] >= 0 !== samples[i - 1] >= 0) crossings++;
  // Hissing sounds such as /s/ cross zero far more often than any vowel
  if ((crossings * sampleRate) / (2 * samples.length) > 3500) return null;

  const x = downsample(samples, sampleRate);
  if (x.length < LPC_ORDER * 4) return null;
  const rate = Math.min(sampleRate, TARGET_RATE);
  const windowed = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const emphasised = i === 0 ? x[0] : x[i] - 0.95 * x[i - 1];
    windowed[i] = emphasised * (0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (x.length - 1)));
  }
  const a = linearPrediction(windowed);
  if (!a) return null;

  const outline: number[] = [];
  for (let f = 0; f <= 3600; f += STEP_HZ) {
    let re = 0;
    let im = 0;
    for (let k = 0; k <= LPC_ORDER; k++) {
      const w = (2 * Math.PI * f * k) / rate;
      re += a[k] * Math.cos(w);
      im -= a[k] * Math.sin(w);
    }
    outline.push(1 / Math.sqrt(re * re + im * im));
  }
  const peaks: number[] = [];
  for (let i = 1; i < outline.length - 1; i++) {
    if (outline[i] > outline[i - 1] && outline[i] >= outline[i + 1]) peaks.push(i * STEP_HZ);
  }
  const f1 = peaks.find(f => f >= 200 && f <= 1100);
  if (!f1) return null;
  // A faint bump between the two resonances is not F2
  const above = peaks.filter(f => f >= Math.max(700, f1 + 150) && f <= 3300);
  const height = (f: number) => outline[f / STEP_HZ];
  const tallest = Math.max(0, ...above.map(height));
  const f2 = above.find(f => height(f) >= tallest * MIN_PEAK);
  return f2 ? { f1, f2 } : null;
}

const median = (values: number[]): number => {
  const sorted = [...values].sort((p, q) => p - q);
  return sorted[Math.floor(sorted.length / 2)];
};

/** Vowel length and resonances of one recorded word, or null when no word was heard. */
export function measureTake(frames: TakeFrame[]): VowelTake | null {
  const peak = Math.max(0, ...frames.map(f => f.rms));
  const isVowel = (f: TakeFrame) => f.formants !== null && f.rms >= peak * VOWEL_LEVEL;
  // The longest unbroken stretch, so a cough or a second try does not add to the length
  let best: TakeFrame[] = [];
  let run: TakeFrame[] = [];
  for (const frame of frames) {
    run = isVowel(frame) ? [...run, frame] : [];
    if (run.length > best.length) best = run;
  }
  if (best.length < MIN_VOWEL_FRAMES) return null;
  const span = best[best.length - 1].timeMs - best[0].timeMs;
  return {
    durationMs: Math.round(span + span / (best.length - 1)),
    f1: median(best.map(f => f.formants!.f1)),
    f2: median(best.map(f => f.formants!.f2))
  };
}
