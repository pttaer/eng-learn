/**
 * Sounds tab: 44-sound RP phonemic chart. Tapping a symbol opens its example words,
 * and each word is read aloud by browser TTS. Isolated phonemes are not spoken
 * (browser voices cannot reliably produce them), so the example words carry the sound.
 */

import { speakText } from '../core/exercise-engine';
import { t } from '../core/i18n';
import { ProgressionEngine } from '../core/progression-engine';
import phonemeData from '../assets/data/phonemes.json';
import { ArticulatoryBiomechanics } from '../core/articulatory-biomechanics';

/** Hearing this many different words in a visit counts as one practice. */
const WORDS_PER_PRACTICE = 5;

interface Phoneme {
  symbol: string;
  kind: 'monophthong' | 'diphthong' | 'consonant';
  examples: string[];
  voicing?: 'voiced' | 'voiceless';
  tipVi?: string;
  pairs?: [string, string][];
  practice?: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

const getKindLabel = (kind: Phoneme['kind']): string => {
  if (kind === 'monophthong') return t('sounds.vowels', undefined, 'Vowels');
  if (kind === 'diphthong') return t('sounds.diphthongs', undefined, 'Diphthongs');
  return t('sounds.consonants', undefined, 'Consonants');
};

export function renderSoundsPanel(): HTMLElement {
  const phonemes = (phonemeData as { phonemes: Phoneme[] }).phonemes;
  const root = document.createElement('div');
  root.className = 'sounds-panel';

  const kinds: Phoneme['kind'][] = ['monophthong', 'diphthong', 'consonant'];
  const groups = kinds.map(kind => {
    const items = phonemes.filter(p => p.kind === kind);
    const gridClass = kind === 'diphthong' ? 'sounds-grid sounds-grid--diphthongs' : 'sounds-grid';
    const tiles = items.map(p => `
      <button type="button" class="sound-tile" data-sound="${esc(p.symbol)}" aria-label="${esc(t('sounds.sound_aria', { symbol: p.symbol }, `Sound ${p.symbol}`))}">${esc(p.symbol)}</button>`).join('');
    return `<section class="sounds-group"><h3 class="drill-kicker">${getKindLabel(kind)} • ${items.length}</h3><div class="${gridClass}">${tiles}</div></section>`;
  }).join('');

  root.innerHTML = `
    <p class="drill-note">${t('sounds.intro_note', undefined, 'Tap a symbol to see mouth position tips (jaw, tongue, lips) and hear example words.')}</p>
    <p class="drill-note sounds-progress" role="status">${t('sounds.progress', { n: 0, total: WORDS_PER_PRACTICE })}</p>
    <div class="sound-detail" aria-live="polite"></div>
    ${groups}`;

  const detail = root.querySelector('.sound-detail') as HTMLElement;
  let playingTimer: number | null = null;
  const heard = new Set<string>();

  const clearPlaying = () => {
    if (playingTimer !== null) {
      window.clearTimeout(playingTimer);
      playingTimer = null;
    }
    root.querySelectorAll('.sound-word-chip.is-playing').forEach(el => el.classList.remove('is-playing'));
  };

  const playWordChip = (word: string) => {
    clearPlaying();
    if (!heard.has(word)) {
      heard.add(word);
      if (heard.size === WORDS_PER_PRACTICE) ProgressionEngine.recordActivity('sounds', 1);
    }
    const progress = root.querySelector('.sounds-progress') as HTMLElement;
    progress.textContent = heard.size < WORDS_PER_PRACTICE
      ? t('sounds.progress', { n: heard.size, total: WORDS_PER_PRACTICE })
      : t('sounds.progress_done');
    const chip = Array.from(root.querySelectorAll<HTMLElement>('.sound-word-chip')).find(el => el.dataset.word === word);
    if (chip) chip.classList.add('is-playing');
    playingTimer = window.setTimeout(clearPlaying, 3000);
    speakText(word, 'uk', clearPlaying);
  };

  const selectSymbol = (symbol: string, scrollDetail = false, speakFirstWord = false) => {
    const p = phonemes.find(x => x.symbol === symbol);
    if (!p) return;
    root.querySelectorAll('.sound-tile').forEach(tile => tile.classList.toggle('is-selected', (tile as HTMLElement).dataset.sound === symbol));
    const voicing = p.voicing ? `<span class="sound-voicing-chip">${esc(p.voicing)}</span>` : '';
    const bioProfile = ArticulatoryBiomechanics.getProfile(p.symbol);

    let biomechanicHtml = '';
    if (bioProfile) {
      biomechanicHtml = `
        <div class="biomechanic-card">
          <div class="biomechanic-title">${t('sounds.guide_title', undefined, 'PRONUNCIATION GUIDE')}</div>
          <div class="biomechanic-rows">
            <div class="biomechanic-row"><strong>${t('sounds.jaw_aperture', { mm: bioProfile.jawApertureMm }, `Jaw Opening (~${bioProfile.jawApertureMm}mm):`)}</strong> <span>${esc(bioProfile.jawInstruction)}</span></div>
            <div class="biomechanic-row"><strong>${t('sounds.tongue_place', undefined, 'Tongue Position:')}</strong> <span>${esc(bioProfile.tonguePosition)}</span></div>
            <div class="biomechanic-row"><strong>${t('sounds.lip_posture', { posture: bioProfile.lipPosture.toUpperCase() }, `Lip Shape (${bioProfile.lipPosture.toUpperCase()}):`)}</strong> <span>${esc(bioProfile.lipInstruction)}</span></div>
            ${bioProfile.targetFormants ? `
              <div class="biomechanic-formants">
                <span>${t('sounds.target_f1', { hz: bioProfile.targetFormants.f1 }, `TARGET F1: ${bioProfile.targetFormants.f1}Hz`)}</span>
                <span>${t('sounds.target_f2', { hz: bioProfile.targetFormants.f2 }, `TARGET F2: ${bioProfile.targetFormants.f2}Hz`)}</span>
              </div>
            ` : ''}
            ${bioProfile.vietnameseL1Contrast && !p.tipVi ? `
              <div class="biomechanic-tip">
                <strong>${t('sounds.vi_tip', undefined, 'Vietnamese Tip:')}</strong> ${esc(bioProfile.vietnameseL1Contrast)}
              </div>
            ` : ''}
          </div>
          <div class="biomechanic-pitch">
            <div class="biomechanic-pitch-label">${t('sounds.pitch_contour', undefined, 'Sentence Stress Pitch (Falling Tone):')}</div>
            ${ArticulatoryBiomechanics.generatePitchContourSvg('fall', 240, 42)}
          </div>
        </div>
      `;
    }

    detail.innerHTML = `
      <div class="sound-detail-head">
        <span class="sound-detail-symbol">/${esc(p.symbol)}/</span>
        ${voicing}
      </div>
      <div class="sound-words">${p.examples.map(w => `
        <button type="button" class="sound-word-chip" data-word="${esc(w)}" aria-label="${esc(t('sounds.play_word_aria', { word: w }, `Play ${w}`))}">${esc(w)} <span aria-hidden="true">▶</span></button>`).join('')}
      </div>
      ${p.tipVi ? `<p class="sound-tip"><strong>${t('sounds.vi_tip', undefined, 'Vietnamese Tip:')}</strong> ${esc(p.tipVi)}</p>` : ''}
      ${p.pairs?.length ? `
        <div class="sound-pairs">
          <strong>${t('sounds.pairs_title')}</strong>
          ${p.pairs.map(pair => `<div class="sound-pair">${pair.map(w => `<button type="button" class="sound-word-chip" data-word="${esc(w)}" aria-label="${esc(t('sounds.play_word_aria', { word: w }))}">${esc(w)} <span aria-hidden="true">▶</span></button>`).join('')}</div>`).join('')}
        </div>` : ''}
      ${p.practice ? `
        <div class="sound-practice">
          <strong>${t('sounds.practice_title')}</strong>
          <button type="button" class="sound-word-chip" data-word="${esc(p.practice)}">${esc(p.practice)} <span aria-hidden="true">▶</span></button>
        </div>` : ''}
      ${biomechanicHtml}`;

    if (scrollDetail) {
      const rect = detail.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > window.innerHeight) {
        detail.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
    if (speakFirstWord && p.examples.length > 0) {
      playWordChip(p.examples[0]);
    }
  };

  if (phonemes.length > 0) {
    selectSymbol(phonemes[0].symbol, false, false);
  }

  root.addEventListener('click', e => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-sound], [data-word]');
    if (!target) return;
    if (target.dataset.word !== undefined) {
      playWordChip(target.dataset.word);
      return;
    }
    selectSymbol(target.dataset.sound as string, true, true);
  });

  return root;
}
