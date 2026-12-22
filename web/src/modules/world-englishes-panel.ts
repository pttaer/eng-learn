/**
 * WorldEnglishesPanel: Cross-border accent ear-tuner and connected speech demasking engine.
 * Modes:
 * 1. 4-Quadrant Accent Matrix (US, UK, AU, IN)
 * 2. Ghost Word Hunter (Connected Speech Demasking)
 */

import {
  WORLD_ACCENTS_BANK,
  GHOST_WORDS_BANK,
  EscapePathEngine,
  type GhostWordDemaskingItem
} from '../core/escape-path-engine';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { AcousticHaptics } from '../core/acoustic-haptics';
import { t } from '../core/i18n';
import { withPreservedScroll } from '../core/preserve-scroll';

type WorldMode = 'matrix' | 'ghosts';

export function renderWorldEnglishesPanel(): HTMLElement {
  const root = document.createElement('div');
  root.className = 'world-englishes-workspace';

  let currentMode: WorldMode = 'matrix';
  let matrixIndex = 0;
  let ghostIndex = 0;
  let activeAccentKey = 'uk';
  let ghostsRevealed = false;
  let playingToken: string | null = null;
  let playingSafetyTimer: number | null = null;

  function clearPlayingState(): void {
    if (playingSafetyTimer !== null) {
      window.clearTimeout(playingSafetyTimer);
      playingSafetyTimer = null;
    }
    playingToken = null;
    root.querySelectorAll('.is-playing').forEach(el => el.classList.remove('is-playing'));
  }

  function playWorldAudio(
    token: string,
    btnSelector: string,
    text: string,
    opts: { accent?: any; rate?: number }
  ): void {
    if (playingToken === token) {
      AudioSynthesizer.stopSpeech();
      clearPlayingState();
      return;
    }
    clearPlayingState();
    playingToken = token;
    const btn = root.querySelector(btnSelector);
    if (btn) btn.classList.add('is-playing');
    playingSafetyTimer = window.setTimeout(clearPlayingState, 12000);
    AudioSynthesizer.speak(text, {
      ...opts,
      onEnd: clearPlayingState,
      onError: clearPlayingState,
    });
  }

  function draw(): void {
    root.innerHTML = `
      <section class="world-panel-card">
        <div class="world-head-row">
          <div>
            <span class="drill-kicker">${t('world.kicker_cross', undefined, 'GLOBAL LISTENING · WORLD ENGLISHES')}</span>
            <h3 class="world-title">${t('world.title', undefined, 'Decoding Global Accents & Connected Speech')}</h3>
          </div>
        </div>

        <p class="drill-note">
          ${t('world.intro_desc', undefined, 'English is <strong>stress-timed</strong> and often reduces unstressed vowels to schwa (/ə/), while Vietnamese is <strong>syllable-timed</strong>. Train your ear for connected speech and global accents.')}
        </p>

        <div class="ios-segmented-control world-mode-bar" role="tablist">
          <button type="button" role="tab" aria-selected="${currentMode === 'matrix'}" class="ios-seg-btn world-mode-btn ${currentMode === 'matrix' ? 'is-active active' : ''}" data-mode="matrix">
            ${t('world.mode_matrix', undefined, 'Compare Accents')}
          </button>
          <button type="button" role="tab" aria-selected="${currentMode === 'ghosts'}" class="ios-seg-btn world-mode-btn ${currentMode === 'ghosts' ? 'is-active active' : ''}" data-mode="ghosts">
            ${t('world.mode_ghosts', undefined, 'Ghost Words')}
          </button>
        </div>

        <div class="world-stage-mount"></div>
      </section>
    `;

    // Bind mode tabs
    root.querySelectorAll('.world-mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        AcousticHaptics.tap();
        currentMode = (btn as HTMLElement).dataset.mode as WorldMode;
        ghostsRevealed = false;
        draw();
      });
    });

    const mount = root.querySelector('.world-stage-mount') as HTMLElement;
    if (currentMode === 'matrix') renderMatrixMode(mount);
    else renderGhostMode(mount);
  }

  function renderMatrixMode(container: HTMLElement): void {
    container.innerHTML = `
      <div class="matrix-card">
        <div class="matrix-item-meta">
          <span class="drill-kicker matrix-meta-kicker"></span>
        </div>
        <h4 class="matrix-item-title"></h4>

        <div class="matrix-sentence-box">
          <p class="matrix-utterance-text"></p>
        </div>

        <div class="quadrant-switcher" role="group" aria-label="${t('world.select_accent_aria', undefined, 'Select global accent')}">
          <button type="button" class="quadrant-btn ${activeAccentKey === 'us' ? 'active' : ''}" data-accent="us">
            <span class="flag-icon">US</span>
            <span class="cadence-name">${t('englishes.general_american', undefined, 'General American')}</span>
          </button>
          <button type="button" class="quadrant-btn ${activeAccentKey === 'uk' ? 'active' : ''}" data-accent="uk">
            <span class="flag-icon">UK</span>
            <span class="cadence-name">${t('englishes.uk_rp', undefined, 'British RP')}</span>
          </button>
          <button type="button" class="quadrant-btn ${activeAccentKey === 'au' ? 'active' : ''}" data-accent="au">
            <span class="flag-icon">AU</span>
            <span class="cadence-name">${t('englishes.australian', undefined, 'Australian')}</span>
          </button>
          <button type="button" class="quadrant-btn ${activeAccentKey === 'in' ? 'active' : ''}" data-accent="in">
            <span class="flag-icon">IN</span>
            <span class="cadence-name">${t('englishes.indian_english', undefined, 'Indian English')}</span>
          </button>
        </div>

        <div class="cadence-details-card">
          <div class="cadence-details-head">
            <span class="cadence-title"></span>
            <button type="button" class="drill-btn play-cadence-btn">▶ ${t('world.listen_cadence', undefined, 'Play sample')}</button>
          </div>
          <div class="cadence-ipa-line"></div>
          <p class="cadence-desc-line"></p>
        </div>

        <div class="divergence-table-wrap">
          <span class="kicker-muted">${t('world.divergence_breakdown', undefined, 'PHONETIC DIVERGENCE BREAKDOWN ACROSS DIALECTS:')}</span>
          <table class="divergence-table">
            <thead>
              <tr>
                <th>${t('common.word', undefined, 'Word')}</th>
                <th>US</th>
                <th>UK</th>
                <th>AU</th>
                <th>IN</th>
                <th>${t('englishes.th_linguistic_marker', undefined, 'Linguistic Marker')}</th>
              </tr>
            </thead>
            <tbody class="divergence-tbody"></tbody>
          </table>
        </div>

        <div class="escape-footer-nav">
          <button type="button" class="drill-btn prev-btn">${t('world.prev_scenario', undefined, 'Previous Scenario')}</button>
          <button type="button" class="drill-btn next-btn">${t('world.next_scenario', undefined, 'Next Scenario')}</button>
        </div>
      </div>
    `;

    patchMatrixItem(container);

    // Quadrant switcher (in-place patch only)
    container.querySelectorAll('.quadrant-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        AcousticHaptics.flip();
        activeAccentKey = (btn as HTMLElement).dataset.accent || 'uk';
        const activeItem = WORLD_ACCENTS_BANK[matrixIndex];
        const cadence = activeItem.cadences[activeAccentKey] || activeItem.cadences.uk;
        patchMatrixAccent(container, activeItem);
        playWorldAudio(`matrix_${activeItem.id}_${activeAccentKey}`, '.play-cadence-btn', activeItem.audioPrompt, { accent: cadence.accentId });
      });
    });

    // Listen button
    container.querySelector('.play-cadence-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      const activeItem = WORLD_ACCENTS_BANK[matrixIndex];
      const cadence = activeItem.cadences[activeAccentKey] || activeItem.cadences.uk;
      playWorldAudio(`matrix_${activeItem.id}_${activeAccentKey}`, '.play-cadence-btn', activeItem.audioPrompt, { accent: cadence.accentId });
    });

    // Nav buttons (in-place patch only, preserves card & outer DOM)
    container.querySelector('.prev-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      if (matrixIndex > 0) {
        matrixIndex -= 1;
        withPreservedScroll(root, () => patchMatrixItem(container));
      }
    });
    container.querySelector('.next-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      if (matrixIndex < WORLD_ACCENTS_BANK.length - 1) {
        matrixIndex += 1;
        withPreservedScroll(root, () => patchMatrixItem(container));
      }
    });
  }

  function patchMatrixAccent(container: HTMLElement, item: typeof WORLD_ACCENTS_BANK[number]): void {
    const currentCadence = item.cadences[activeAccentKey] || item.cadences.uk;
    container.querySelectorAll<HTMLButtonElement>('.quadrant-btn').forEach(b => {
      const isAct = b.dataset.accent === activeAccentKey;
      b.classList.toggle('active', isAct);
      b.setAttribute('aria-pressed', isAct ? 'true' : 'false');
    });
    const titleEl = container.querySelector('.cadence-title');
    if (titleEl) titleEl.textContent = currentCadence.label;
    const ipaEl = container.querySelector('.cadence-ipa-line');
    if (ipaEl) ipaEl.textContent = currentCadence.ipa;
    const descEl = container.querySelector('.cadence-desc-line');
    if (descEl) {
      descEl.innerHTML = `<strong>${t('world.phonetic_profile_label', undefined, 'Key Phonetic Profile:')}</strong> ${currentCadence.characteristics}`;
    }
  }

  function patchMatrixItem(container: HTMLElement): void {
    const item = WORLD_ACCENTS_BANK[matrixIndex];
    const metaEl = container.querySelector('.matrix-meta-kicker');
    if (metaEl) {
      metaEl.textContent = t('world.matrix_meta', { current: matrixIndex + 1, total: WORLD_ACCENTS_BANK.length }, `ACCENT COMPARISON · EXAMPLE ${matrixIndex + 1} OF ${WORLD_ACCENTS_BANK.length}`);
    }
    const titleEl = container.querySelector('.matrix-item-title');
    if (titleEl) titleEl.textContent = item.title;
    const uttEl = container.querySelector('.matrix-utterance-text');
    if (uttEl) uttEl.textContent = `"${item.utterance}"`;

    patchMatrixAccent(container, item);

    const tbody = container.querySelector('.divergence-tbody');
    if (tbody) {
      tbody.innerHTML = item.divergenceFeatures.map(f => `
        <tr>
          <td><strong>${f.word}</strong></td>
          <td class="ipa-cell">${f.us}</td>
          <td class="ipa-cell">${f.uk}</td>
          <td class="ipa-cell">${f.au}</td>
          <td class="ipa-cell">${f.in}</td>
          <td class="feature-note-cell">${f.featureNote}</td>
        </tr>
      `).join('');
    }

    const prevBtn = container.querySelector('.prev-btn') as HTMLButtonElement | null;
    if (prevBtn) prevBtn.disabled = matrixIndex === 0;
    const nextBtn = container.querySelector('.next-btn') as HTMLButtonElement | null;
    if (nextBtn) nextBtn.disabled = matrixIndex === WORLD_ACCENTS_BANK.length - 1;
  }

  function renderGhostMode(container: HTMLElement): void {
    container.innerHTML = `
      <div class="ghost-card">
        <div class="matrix-item-meta">
          <span class="drill-kicker ghost-meta-kicker"></span>
        </div>
        <h4 class="matrix-item-title ghost-item-title"></h4>

        <div class="ghost-sentence-display">
          <p class="ghost-audio-sentence"></p>
        </div>

        <div class="ghost-audio-controls">
          <button type="button" class="drill-btn play-connected-btn">${t('world.listen_connected', undefined, '▶ Listen Connected (1.0x)')}</button>
          <button type="button" class="drill-btn play-stretched-btn">${t('world.listen_stretched', undefined, 'Listen Stretched (0.8x)')}</button>
          <button type="button" class="drill-btn demask-toggle-btn"></button>
        </div>

        <div class="ghost-demask-body">
          <div class="ghost-tokens-grid"></div>
          <div class="ghost-pedagogical-box">
            <span class="kicker-muted">${t('world.vn_listening_tip', undefined, 'LISTENING TIP FOR VIETNAMESE LEARNERS:')}</span>
            <p class="ghost-vn-tip"></p>
          </div>
        </div>

        <div class="escape-footer-nav">
          <button type="button" class="drill-btn prev-btn">${t('escape.previous', undefined, 'Previous')}</button>
          <button type="button" class="drill-btn next-btn">${t('world.next_drill', undefined, 'Next Drill')}</button>
        </div>
      </div>
    `;

    patchGhostItem(container);

    container.querySelector('.play-connected-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      const activeItem = GHOST_WORDS_BANK[ghostIndex];
      playWorldAudio(`ghost_1x_${activeItem.id}`, '.play-connected-btn', activeItem.audioText, { rate: 1.0, accent: 'uk-rp' });
    });

    container.querySelector('.play-stretched-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      const activeItem = GHOST_WORDS_BANK[ghostIndex];
      playWorldAudio(`ghost_08x_${activeItem.id}`, '.play-stretched-btn', activeItem.audioText, { rate: 0.8, accent: 'uk-rp' });
    });

    container.querySelector('.demask-toggle-btn')?.addEventListener('click', () => {
      const activeItem = GHOST_WORDS_BANK[ghostIndex];
      ghostsRevealed = !ghostsRevealed;
      if (ghostsRevealed) {
        AcousticHaptics.chime();
        EscapePathEngine.markCompleted('ghost', activeItem.id, 15);
      } else {
        AcousticHaptics.tap();
      }
      patchGhostReveal(container, activeItem);
    });

    container.querySelector('.prev-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      if (ghostIndex > 0) {
        ghostIndex -= 1;
        ghostsRevealed = false;
        withPreservedScroll(root, () => patchGhostItem(container));
      }
    });
    container.querySelector('.next-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      if (ghostIndex < GHOST_WORDS_BANK.length - 1) {
        ghostIndex += 1;
        ghostsRevealed = false;
        withPreservedScroll(root, () => patchGhostItem(container));
      }
    });
  }

  function patchGhostReveal(container: HTMLElement, item: GhostWordDemaskingItem): void {
    const sentenceEl = container.querySelector('.ghost-audio-sentence');
    if (sentenceEl) {
      sentenceEl.textContent = `"${ghostsRevealed ? item.fullSentence : maskSentence(item)}"`;
    }
    const toggleBtn = container.querySelector('.demask-toggle-btn');
    if (toggleBtn) {
      toggleBtn.textContent = ghostsRevealed
        ? t('world.hide_ghosts', undefined, 'Hide Ghost Words')
        : t('world.reveal_ghosts', undefined, 'Reveal Ghost Words');
    }
    const bodyEl = container.querySelector('.ghost-demask-body') as HTMLElement | null;
    if (bodyEl) {
      bodyEl.style.display = ghostsRevealed ? 'block' : 'none';
    }
  }

  function patchGhostItem(container: HTMLElement): void {
    const item = GHOST_WORDS_BANK[ghostIndex];
    const metaEl = container.querySelector('.ghost-meta-kicker');
    if (metaEl) {
      metaEl.textContent = t('world.ghost_meta', { current: ghostIndex + 1, total: GHOST_WORDS_BANK.length }, `CONNECTED SPEECH · DRILL ${ghostIndex + 1} OF ${GHOST_WORDS_BANK.length}`);
    }
    const titleEl = container.querySelector('.ghost-item-title');
    if (titleEl) titleEl.textContent = item.title;

    patchGhostReveal(container, item);

    const gridEl = container.querySelector('.ghost-tokens-grid');
    if (gridEl) {
      gridEl.innerHTML = item.ghostTokens.map(g => `
        <div class="ghost-token-card">
          <div class="ghost-token-header">
            <span class="ghost-word-name">${g.word}</span>
            <span class="ghost-reduction-tag">${g.reductionType.toUpperCase()}</span>
          </div>
          <div class="ghost-ipa-compare">
            <div><strong>${t('world.citation_ipa', undefined, 'Slow / Clear:')}</strong> <span class="ipa-span">${g.citationIpa}</span></div>
            <div><strong>${t('world.connected_ipa', undefined, 'Fast / Connected:')}</strong> <span class="ipa-span-highlight">${g.connectedIpa}</span></div>
          </div>
          <p class="ghost-explanation-text">${g.explanation}</p>
        </div>
      `).join('');
    }
    const tipEl = container.querySelector('.ghost-vn-tip');
    if (tipEl) tipEl.textContent = item.pedagogicalTip;

    const prevBtn = container.querySelector('.prev-btn') as HTMLButtonElement | null;
    if (prevBtn) prevBtn.disabled = ghostIndex === 0;
    const nextBtn = container.querySelector('.next-btn') as HTMLButtonElement | null;
    if (nextBtn) nextBtn.disabled = ghostIndex === GHOST_WORDS_BANK.length - 1;
  }

  function maskSentence(item: GhostWordDemaskingItem): string {
    let masked = item.fullSentence;
    item.ghostTokens.forEach(g => {
      const reg = new RegExp(`\\b${g.word}\\b`, 'gi');
      masked = masked.replace(reg, `[ • • • ]`);
    });
    return masked;
  }

  draw();
  return root;
}
