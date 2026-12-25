import beginnerData from '../assets/data/beginner-vi.json';
import { SkillId, StorageManager } from '../utils/storage';
import { AudioSynthesizer } from './audio-synthesizer';
import { getLocale, t } from './i18n';
import { icon } from '../utils/icons';
import { escapeHtml } from '../utils/html';

const SENTENCES = beginnerData.sentences as Record<string, string>;
const PICTURES = beginnerData.pictures as Record<string, string>;

/** A complete beginner using the Vietnamese interface: every English line needs its meaning next to it. */
export const isBeginner = (skill: SkillId): boolean =>
  getLocale() === 'vi' && StorageManager.getSkillLevel(skill) === 'A1';

/** Translation of an English sentence from the beginner content, whatever the learner's level. */
export const sentenceVi = (english: string): string => SENTENCES[english.trim()] ?? '';

/** Vietnamese line for an English text, or '' when the learner does not need it or it has no translation. */
export function viLine(english: string | undefined, skill: SkillId): string {
  const text = english && isBeginner(skill) ? sentenceVi(english) : '';
  return text ? `<span class="vi-line" lang="vi">${escapeHtml(text)}</span>` : '';
}

/** The same line, folded away until the learner asks for it. */
export function viReveal(english: string, skill: SkillId): string {
  const line = viLine(english, skill);
  return line ? `<details class="vi-reveal"><summary>${t('beginner.show_meaning')}</summary>${line}</details>` : '';
}

export interface BeginnerWord {
  id: string;
  text: string;
  vietnamese: string;
  example?: string;
  partOfSpeech?: string;
}

/** The meaning without its usage note, which can give the answer away. */
const shortMeaning = (vietnamese: string): string => vietnamese.replace(/\s*\([^)]*\)/g, '').trim();

const wordsOf = (vietnamese: string): string[] =>
  shortMeaning(vietnamese).toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);

/** True when two meanings share any word: they may both be right ("đi xe buýt", "đi bằng xe buýt"). */
const overlaps = (a: string, b: string): boolean => {
  const words = wordsOf(b);
  return wordsOf(a).some(word => words.includes(word));
};

const shuffled = <T>(list: T[]): T[] =>
  list.map(item => ({ item, at: Math.random() })).sort((a, b) => a.at - b.at).map(entry => entry.item);

/** The right meaning and three wrong ones, from words of the same class when there are enough. */
export function meaningOptions(word: BeginnerWord, pool: BeginnerWord[]): string[] {
  const picked = [shortMeaning(word.vietnamese)];
  const others = shuffled(pool);
  const sameClass = others.filter(o => o.partOfSpeech === word.partOfSpeech);
  for (const other of [...sameClass, ...others]) {
    if (picked.length === 4) break;
    if (!picked.some(meaning => overlaps(meaning, other.vietnamese))) picked.push(shortMeaning(other.vietnamese));
  }
  return shuffled(picked);
}

/**
 * Card for a beginner. Without options it teaches the word; with options it asks for the meaning.
 * onNext gets no rating after teaching, so nothing is written to the review schedule.
 */
export function beginnerCard(word: BeginnerWord, options: string[] | null, onNext: (rating?: 'again' | 'good') => void): HTMLElement {
  const card = document.createElement('div');
  card.className = 'beginner-card';
  const say = (text: string) => AudioSynthesizer.speak(text, 0.85);
  const example = word.example ? `
    <div class="beginner-example">
      <p lang="en">${escapeHtml(word.example)}</p>
      ${viLine(word.example, 'vocab')}
      <button type="button" class="practice-round btn-say-example">${icon('volume', 20)} ${t('beginner.hear_sentence')}</button>
    </div>` : '';
  const picture = PICTURES[word.text] ? `<div class="beginner-picture" aria-hidden="true">${PICTURES[word.text]}</div>` : '';

  card.innerHTML = `
    <div class="practice-hero">
      <p class="beginner-kicker">${options ? t('beginner.recall_label') : t('beginner.new_label')}</p>
      ${options ? '' : picture}
      <h2 class="beginner-word" lang="en">${escapeHtml(word.text)}</h2>
      <button type="button" class="practice-round btn-say-word">${icon('volume', 20)} ${t('beginner.hear_again')}</button>
    </div>
    <div class="practice-body">
      ${options ? `
        <h3 class="practice-kicker" id="beginner-ask">${t('beginner.ask_meaning')}</h3>
        <div class="beginner-options" role="group" aria-labelledby="beginner-ask">
          ${options.map((option, i) => `<button type="button" class="beginner-option" data-i="${i}">${escapeHtml(option)}</button>`).join('')}
        </div>
        <div class="beginner-feedback" role="status"></div>
      ` : `<p class="practice-question beginner-meaning">${escapeHtml(word.vietnamese)}</p>${example}`}
    </div>
    <div class="practice-dock" ${options ? 'hidden' : ''}>
      <button type="button" class="practice-btn-primary btn-beginner-next"><span>${t('beginner.next')}</span>${icon('arrowRight', 22)}</button>
    </div>
  `;

  let rating: 'again' | 'good' | undefined;
  let left = false;
  const bindExample = () => card.querySelector('.btn-say-example')?.addEventListener('click', () => say(word.example as string));
  card.querySelector('.btn-say-word')?.addEventListener('click', () => say(word.text));
  bindExample();

  const buttons = [...card.querySelectorAll<HTMLButtonElement>('.beginner-option')];
  buttons.forEach((button, i) => button.addEventListener('click', () => {
    const right = (options as string[])[i] === shortMeaning(word.vietnamese);
    rating = right ? 'good' : 'again';
    buttons.forEach((other, j) => {
      other.disabled = true;
      other.classList.toggle('is-right', (options as string[])[j] === shortMeaning(word.vietnamese));
    });
    if (!right) button.classList.add('is-wrong');
    AudioSynthesizer.play(right ? 'absorb' : 'click');
    const feedback = card.querySelector('.beginner-feedback') as HTMLElement;
    feedback.innerHTML = `
      <p class="practice-kicker">${right ? t('beginner.right') : t('beginner.wrong')}</p>
      ${right ? '' : `<p class="practice-question">${escapeHtml(word.text)} = ${escapeHtml(word.vietnamese)}</p>`}
      ${example}`;
    bindExample();
    const dock = card.querySelector<HTMLElement>('.practice-dock') as HTMLElement;
    dock.hidden = false;
    dock.querySelector('button')?.focus({ preventScroll: true });
    feedback.scrollIntoView({ block: 'nearest' });
  }));

  card.querySelector('.btn-beginner-next')?.addEventListener('click', () => {
    if (left) return;
    left = true;
    onNext(rating);
  });

  // The sound is half of the word: play it as the card appears
  setTimeout(() => {
    if (card.isConnected && !StorageManager.isSoundMuted() && !document.querySelector('.completion-modal-overlay')) say(word.text);
  }, 350);
  return card;
}
