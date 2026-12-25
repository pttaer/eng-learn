/**
 * EscapePathPanel: Interactive UI for deprogramming Vietnamese exam habits.
 * Modes:
 * 1. Calque Radar (Contrastive L1 Spotting)
 * 2. Chunk Jigsaw (Anti-Linear Assembly)
 * 3. De-Slop Studio (Anti-Template Paraphrase)
 */

import {
  EscapePathEngine,
  ESCAPE_SPOTTING_BANK,
  ESCAPE_JIGSAW_BANK,
  ESCAPE_PARAPHRASE_BANK
} from '../core/escape-path-engine';
import { AcousticHaptics } from '../core/acoustic-haptics';
import { openBottomSheet } from '../core/mobile-ui-kit';
import { attachSwipeCard } from '../core/gesture-kit';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { t } from '../core/i18n';

type EscapeMode = 'radar' | 'jigsaw' | 'deslop';

export function renderEscapePathPanel(): HTMLElement {
  const root = document.createElement('div');
  root.className = 'escape-path-workspace';

  let currentMode: EscapeMode = 'radar';
  let spottingIndex = 0;
  let jigsawIndex = 0;
  let paraphraseIndex = 0;

  // Jigsaw local state
  let assembledTiles: string[] = [];
  let availableTiles: string[] = [];

  function modeLabel(): string {
    const progress = EscapePathEngine.getProgress();
    return currentMode === 'radar'
              ? t('escape.tab_radar', { done: progress.spottingCompleted.length, total: ESCAPE_SPOTTING_BANK.length }, `1. Calque Radar (${progress.spottingCompleted.length}/${ESCAPE_SPOTTING_BANK.length})`)
              : currentMode === 'jigsaw'
                ? t('escape.tab_jigsaw', { done: progress.jigsawCompleted.length, total: ESCAPE_JIGSAW_BANK.length }, `2. Chunk Jigsaw (${progress.jigsawCompleted.length}/${ESCAPE_JIGSAW_BANK.length})`)
                : t('escape.tab_deslop', { done: progress.paraphraseCompleted.length, total: ESCAPE_PARAPHRASE_BANK.length }, `3. Naturalness Studio (${progress.paraphraseCompleted.length}/${ESCAPE_PARAPHRASE_BANK.length})`);
  }

  /** Shows a finished exercise in the header without redrawing the exercise and its feedback. */
  function complete(kind: 'spotting' | 'jigsaw' | 'paraphrase', id: string, xp: number): void {
    EscapePathEngine.markCompleted(kind, id, xp);
    const label = root.querySelector('.escape-mode-label');
    const total = root.querySelector('.escape-xp');
    if (label) label.textContent = modeLabel();
    if (total) total.textContent = `XP: ${EscapePathEngine.getProgress().totalScore}`;
  }

  function draw(): void {
    const progress = EscapePathEngine.getProgress();

    root.innerHTML = `
      <section class="escape-panel-card">
        <div class="escape-head-row">
          <div>
            <span class="drill-kicker">${t('escape.kicker_cognitive', undefined, 'THE ESCAPE PATH')}</span>
            <h3 class="escape-title">${t('escape.deprogramming_title', undefined, 'Breaking Mechanical Writing Habits')}</h3>
          </div>
          <div class="escape-telemetry-badge">
            <span class="drill-mono escape-xp">XP: ${progress.totalScore}</span>
          </div>
        </div>

        <p class="drill-note">
          ${t('escape.intro_desc', undefined, 'Vietnamese learners often translate word-for-word from habit. The Escape Path helps break those habits through error spotting, natural chunk building, and rewriting.')}
        </p>

        <div class="escape-mode-bar">
          <button type="button" class="ui-filter-pill btn-escape-mode-pill" style="width: 100%; justify-content: space-between;">
            <span class="escape-mode-label">${modeLabel()}</span>
            <span>▾</span>
          </button>
        </div>

        <div class="escape-stage-mount"></div>
      </section>
    `;

    // Bind mode sheet pill
    root.querySelector('.btn-escape-mode-pill')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      openBottomSheet({
        title: t('escape.title', undefined, 'Escape Path Mode'),
        items: [
          {
            id: 'radar',
            label: t('escape.tab_radar', { done: progress.spottingCompleted.length, total: ESCAPE_SPOTTING_BANK.length }, `1. Calque Radar (${progress.spottingCompleted.length}/${ESCAPE_SPOTTING_BANK.length})`),
            active: currentMode === 'radar',
            onSelect: () => { currentMode = 'radar'; draw(); },
          },
          {
            id: 'jigsaw',
            label: t('escape.tab_jigsaw', { done: progress.jigsawCompleted.length, total: ESCAPE_JIGSAW_BANK.length }, `2. Chunk Jigsaw (${progress.jigsawCompleted.length}/${ESCAPE_JIGSAW_BANK.length})`),
            active: currentMode === 'jigsaw',
            onSelect: () => { currentMode = 'jigsaw'; draw(); },
          },
          {
            id: 'deslop',
            label: t('escape.tab_deslop', { done: progress.paraphraseCompleted.length, total: ESCAPE_PARAPHRASE_BANK.length }, `3. Naturalness Studio (${progress.paraphraseCompleted.length}/${ESCAPE_PARAPHRASE_BANK.length})`),
            active: currentMode === 'deslop',
            onSelect: () => { currentMode = 'deslop'; draw(); },
          },
        ],
      });
    });

    const mount = root.querySelector('.escape-stage-mount') as HTMLElement;
    if (currentMode === 'radar') renderRadarMode(mount);
    else if (currentMode === 'jigsaw') renderJigsawMode(mount);
    else renderDeslopMode(mount);

    bindSwipe(mount);
  }

  function bindSwipe(mount: HTMLElement): void {
    const card = mount.querySelector('.escape-exercise-card') as HTMLElement | null;
    if (card) {
      attachSwipeCard(card, {
        nudgeKey: 'escape_card',
        onSwipeLeft: () => {
          (mount.querySelector('.next-btn') as HTMLButtonElement | null)?.click();
        },
        onSwipeRight: () => {
          (mount.querySelector('.prev-btn') as HTMLButtonElement | null)?.click();
        },
      });
    }
  }

  function renderRadarMode(container: HTMLElement): void {
    const item = ESCAPE_SPOTTING_BANK[spottingIndex];
    const isDone = EscapePathEngine.getProgress().spottingCompleted.includes(item.id);

    container.innerHTML = `
      <div class="escape-exercise-card">
        <div class="escape-item-meta">
          <span class="drill-kicker">${t('escape.stage1_kicker', { current: spottingIndex + 1, total: ESCAPE_SPOTTING_BANK.length }, `STAGE 1: SPOT THE TRAP · DRILL ${spottingIndex + 1} OF ${ESCAPE_SPOTTING_BANK.length}`)}</span>
          <span class="drill-mono cefr-chip">${item.cefr}</span>
        </div>
        <h4 class="escape-item-title">${item.title}</h4>
        <p class="escape-prompt-guide">${t(`escape.prompt.${item.id}`, undefined, item.contextPrompt)}</p>

        <div class="token-cloud-box">
          ${item.tokens.map((tok, idx) => `
            <button type="button" class="escape-token-btn" data-token-idx="${idx}">${tok.text}</button>
          `).join('')}
        </div>

        <div class="radar-feedback-card" style="display: ${isDone ? 'block' : 'none'};">
          <div class="feedback-badge-good">${t('escape.trap_neutralized', undefined, '✓ L1 TRAP SPOTTED')}</div>
          <div class="radar-explanation-body">
            <strong>${t('escape.l1_cause_label', undefined, 'L1 Transfer Cause:')}</strong> ${item.contrastiveL1Rationale}
          </div>
        </div>

        <div class="escape-footer-nav">
          <button type="button" class="drill-btn prev-btn" ${spottingIndex === 0 ? 'disabled' : ''}>${t('escape.previous', undefined, 'Previous')}</button>
          <button type="button" class="drill-btn next-btn" ${spottingIndex === ESCAPE_SPOTTING_BANK.length - 1 ? 'disabled' : ''}>${t('escape.next_drill', undefined, 'Next Drill')}</button>
        </div>
      </div>
    `;

    container.querySelectorAll('.escape-token-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number((btn as HTMLElement).dataset.tokenIdx);
        const tok = item.tokens[idx];
        const feedbackCard = container.querySelector('.radar-feedback-card') as HTMLElement;

        if (tok.isFault) {
          AcousticHaptics.chime();
          btn.classList.add('token-fault-hit');
          btn.innerHTML = `<span class="fault-struck">${tok.text}</span> → <span class="fault-fixed">${tok.replacement || 'Ø'}</span>`;
          complete('spotting', item.id, 15);
          feedbackCard.style.display = 'block';
          feedbackCard.innerHTML = `
            <div class="feedback-badge-good">${t('escape.trap_neutralized', undefined, '✓ L1 TRANSFER TRAP FIXED')}</div>
            <p class="radar-explanation-text"><strong>${t('escape.why_wrong', undefined, 'Why this sounds unnatural:')}</strong> ${tok.faultExplanation}</p>
            <p class="radar-explanation-vn"><strong>${t('escape.l1_nature_label', undefined, 'L1 Error Nature:')}</strong> ${item.contrastiveL1Rationale}</p>
          `;
        } else {
          AcousticHaptics.nudge();
          btn.classList.add('token-false-touch');
          setTimeout(() => btn.classList.remove('token-false-touch'), 600);
        }
      });
    });

    container.querySelector('.prev-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      spottingIndex = Math.max(0, spottingIndex - 1);
      draw();
    });
    container.querySelector('.next-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      spottingIndex = Math.min(ESCAPE_SPOTTING_BANK.length - 1, spottingIndex + 1);
      draw();
    });
  }

  function renderJigsawMode(container: HTMLElement): void {
    // Moving a tile replaces the card, so the new one needs its swipe again
    const redrawJigsaw = () => {
      renderJigsawMode(container);
      bindSwipe(container);
    };
    const item = ESCAPE_JIGSAW_BANK[jigsawIndex];
    const isDone = EscapePathEngine.getProgress().jigsawCompleted.includes(item.id);

    if (availableTiles.length === 0 && assembledTiles.length === 0) {
      // Shuffle correct tiles and distractors
      const pool = [...item.correctOrder, ...item.distractors];
      availableTiles = pool.sort(() => Math.random() - 0.5);
      assembledTiles = [];
    }

    container.innerHTML = `
      <div class="escape-exercise-card">
        <div class="escape-item-meta">
          <span class="drill-kicker">${t('escape.stage2_meta', { current: jigsawIndex + 1, total: ESCAPE_JIGSAW_BANK.length }, `STAGE 2: PHRASE ORDER · PUZZLE ${jigsawIndex + 1} OF ${ESCAPE_JIGSAW_BANK.length}`)}</span>
          <span class="drill-mono cefr-chip">${item.cefr}</span>
        </div>
        <h4 class="escape-item-title">${item.title}</h4>
        <p class="escape-goal-text"><strong>${t('escape.intent_label', undefined, 'Meaning to express:')}</strong> ${item.communicativeGoal}</p>

        <div class="assembly-slot-box ${assembledTiles.length > 0 ? 'has-tiles' : ''}">
          <span class="slot-placeholder">${assembledTiles.length === 0 ? t('escape.jigsaw_placeholder', undefined, 'Tap chunks below in natural sequence (avoid word-by-word traps)...') : ''}</span>
          ${assembledTiles.map((t, idx) => `
            <button type="button" class="assembled-tile-chip" data-idx="${idx}">${t} ✕</button>
          `).join('')}
        </div>

        <div class="tile-palette-box">
          <span class="palette-label">${t('escape.available_chunks', undefined, 'AVAILABLE PHRASES:')}</span>
          <div class="tiles-flex">
            ${availableTiles.map((t, idx) => `
              <button type="button" class="palette-tile-btn" data-idx="${idx}">${t}</button>
            `).join('')}
          </div>
        </div>

        <div class="jigsaw-actions-row">
          <button type="button" class="drill-btn check-jigsaw-btn">${t('escape.check_assembly', undefined, 'Check Assembly')}</button>
          <button type="button" class="drill-btn reset-jigsaw-btn">${t('common.reset', undefined, 'Reset')}</button>
        </div>

        <div class="jigsaw-feedback-card" style="display: ${isDone ? 'block' : 'none'};">
          <div class="feedback-badge-good">${t('escape.sequence_valid', undefined, '✓ NATURAL ENGLISH PHRASING')}</div>
          <p class="jigsaw-note-text"><strong>${t('escape.frame_note', undefined, 'Structure Note:')}</strong> ${item.grammaticalFrameNote}</p>
          <p class="jigsaw-vn-text"><strong>${t('escape.l1_escape_label', undefined, 'L1 Contrast:')}</strong> ${item.vietnameseContrast}</p>
        </div>

        <div class="escape-footer-nav">
          <button type="button" class="drill-btn prev-btn" ${jigsawIndex === 0 ? 'disabled' : ''}>${t('escape.previous', undefined, 'Previous')}</button>
          <button type="button" class="drill-btn next-btn" ${jigsawIndex === ESCAPE_JIGSAW_BANK.length - 1 ? 'disabled' : ''}>${t('escape.next_drill', undefined, 'Next Drill')}</button>
        </div>
      </div>
    `;

    // Click available tile -> move to assembled
    container.querySelectorAll('.palette-tile-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        AcousticHaptics.tap();
        const idx = Number((btn as HTMLElement).dataset.idx);
        const tile = availableTiles.splice(idx, 1)[0];
        assembledTiles.push(tile);
        redrawJigsaw();
      });
    });

    // Click assembled tile -> return to palette
    container.querySelectorAll('.assembled-tile-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        AcousticHaptics.tap();
        const idx = Number((btn as HTMLElement).dataset.idx);
        const tile = assembledTiles.splice(idx, 1)[0];
        availableTiles.push(tile);
        redrawJigsaw();
      });
    });

    // Reset button
    container.querySelector('.reset-jigsaw-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      availableTiles = [];
      assembledTiles = [];
      redrawJigsaw();
    });

    // Check button
    container.querySelector('.check-jigsaw-btn')?.addEventListener('click', () => {
      const feedback = container.querySelector('.jigsaw-feedback-card') as HTMLElement;
      const isMatch = assembledTiles.length === item.correctOrder.length &&
        assembledTiles.every((t, i) => t === item.correctOrder[i]);

      if (isMatch) {
        AcousticHaptics.chime();
        complete('jigsaw', item.id, 20);
        feedback.style.display = 'block';
        feedback.innerHTML = `
          <div class="feedback-badge-good">${t('escape.sequence_valid', undefined, '✓ NATURAL ENGLISH PHRASING')}</div>
          <p class="jigsaw-note-text"><strong>${t('escape.frame_note', undefined, 'Structure Note:')}</strong> ${item.grammaticalFrameNote}</p>
          <p class="jigsaw-vn-text"><strong>${t('escape.l1_escape_label', undefined, 'L1 Contrast:')}</strong> ${item.vietnameseContrast}</p>
        `;
      } else {
        AcousticHaptics.nudge();
        feedback.style.display = 'block';
        const hasDistractor = assembledTiles.some(t => item.distractors.includes(t));
        feedback.innerHTML = `
          <div class="feedback-badge-bad">${t('escape.sequence_mismatch', undefined, '✕ ORDER DOES NOT SOUND RIGHT')}</div>
          <p class="jigsaw-note-text">${hasDistractor ? t('escape.distractor_warning', undefined, 'You picked a word-for-word Vietnamese translation! English phrases do not order words that way.') : t('escape.order_retry', undefined, 'The phrases are not in natural order yet. Try rearranging them.')}</p>
        `;
      }
    });

    container.querySelector('.prev-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      jigsawIndex = Math.max(0, jigsawIndex - 1);
      availableTiles = [];
      assembledTiles = [];
      draw();
    });
    container.querySelector('.next-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      jigsawIndex = Math.min(ESCAPE_JIGSAW_BANK.length - 1, jigsawIndex + 1);
      availableTiles = [];
      assembledTiles = [];
      draw();
    });
  }

  function renderDeslopMode(container: HTMLElement): void {
    const item = ESCAPE_PARAPHRASE_BANK[paraphraseIndex];
    const isDone = EscapePathEngine.getProgress().paraphraseCompleted.includes(item.id);

    container.innerHTML = `
      <div class="escape-exercise-card">
        <div class="escape-item-meta">
          <span class="drill-kicker">${t('escape.stage3_meta', { current: paraphraseIndex + 1, total: ESCAPE_PARAPHRASE_BANK.length }, `STAGE 3: REWRITE · CLEAN EXPRESSION ${paraphraseIndex + 1} OF ${ESCAPE_PARAPHRASE_BANK.length}`)}</span>
          <span class="drill-mono cefr-chip">${item.cefr}</span>
        </div>
        <h4 class="escape-item-title">${item.title}</h4>

        <div class="bloated-sentence-box">
          <span class="kicker-muted">${t('escape.bloated_label', undefined, 'WORDY TEMPLATE SENTENCE (B1-B2):')}</span>
          <p class="bloated-text">"${item.bloatedSentence}"</p>
          <div class="detected-cliche-pill">${t('escape.cliche_detected', undefined, 'Cliché detected:')} <strong>${item.detectedCliche}</strong></div>
        </div>

        <div class="deslop-guidelines">
          <div class="guideline-chip">${t('escape.catalyst_verb', undefined, 'Key Verb:')} <strong>${item.catalystKeyword}</strong></div>
          <div class="guideline-chip">${t('escape.word_ceiling', undefined, 'Max Length:')} <strong>${t('escape.words_max', { count: item.maxWordCount }, `≤ ${item.maxWordCount} words`)}</strong></div>
        </div>

        <div class="deslop-input-area">
          <label for="deslop-textarea" class="kicker-muted">${t('escape.deslop_textarea_label', undefined, 'YOUR CONCISE ACADEMIC REWRITE (CEFR C2):')}</label>
          <textarea id="deslop-textarea" class="deslop-textarea" rows="2" placeholder="${t('escape.deslop_placeholder', { catalyst: item.catalystKeyword }, `Rewrite concisely without cram clichés using catalyst '${item.catalystKeyword}'...`)}"></textarea>
          <div class="deslop-action-bar">
            <button type="button" class="drill-btn evaluate-deslop-btn">${t('escape.evaluate_deslop', undefined, 'Evaluate De-Slop')}</button>
            <button type="button" class="drill-btn reveal-model-btn">${t('escape.reveal_model', undefined, 'Reveal C2 Model')}</button>
          </div>
        </div>

        <div class="deslop-feedback-card" style="display: ${isDone ? 'block' : 'none'};">
          <div class="feedback-badge-good">${t('escape.deslop_success', undefined, '✓ CLEAN & NATURAL REWRITE')}</div>
          <p class="model-rewrite-box"><strong>${t('escape.c2_model_label', undefined, 'Natural C2 Example:')}</strong> "${item.exemplaryRewrite}"</p>
          <p class="deslop-analysis-vn"><strong>${t('escape.deslop_analysis_label', undefined, 'Concision Analysis:')}</strong> ${item.vietnameseAnalysis}</p>
        </div>

        <div class="escape-footer-nav">
          <button type="button" class="drill-btn prev-btn" ${paraphraseIndex === 0 ? 'disabled' : ''}>${t('escape.previous', undefined, 'Previous')}</button>
          <button type="button" class="drill-btn next-btn" ${paraphraseIndex === ESCAPE_PARAPHRASE_BANK.length - 1 ? 'disabled' : ''}>${t('escape.next_drill', undefined, 'Next Drill')}</button>
        </div>
      </div>
    `;

    const textarea = container.querySelector('#deslop-textarea') as HTMLTextAreaElement;
    const feedback = container.querySelector('.deslop-feedback-card') as HTMLElement;

    container.querySelector('.evaluate-deslop-btn')?.addEventListener('click', () => {
      const result = EscapePathEngine.evaluateParaphrase(textarea.value, item);
      if (result.passed) {
        AcousticHaptics.chime();
        complete('paraphrase', item.id, 25);
        feedback.style.display = 'block';
        feedback.innerHTML = `
          <div class="feedback-badge-good">✓ ${result.feedback}</div>
          <p class="model-rewrite-box"><strong>${t('escape.c2_model_label', undefined, 'Natural C2 Example:')}</strong> "${item.exemplaryRewrite}"</p>
          <p class="deslop-analysis-vn"><strong>${t('escape.academic_analysis_label', undefined, 'Academic Analysis:')}</strong> ${item.vietnameseAnalysis}</p>
        `;
      } else {
        AcousticHaptics.nudge();
        feedback.style.display = 'block';
        feedback.innerHTML = `
          <div class="feedback-badge-bad">${t('escape.revision_critique', undefined, '✕ NEEDS ANOTHER TRY')}</div>
          <p class="deslop-analysis-vn">${result.feedback}</p>
        `;
      }
    });

    container.querySelector('.reveal-model-btn')?.addEventListener('click', () => {
      AcousticHaptics.flip();
      feedback.style.display = 'block';
      feedback.innerHTML = `
        <div class="feedback-badge-neutral">${t('escape.c2_model_badge', undefined, 'ℹ NATURAL C2 EXAMPLE')}</div>
        <p class="model-rewrite-box">"${item.exemplaryRewrite}"</p>
        <p class="deslop-analysis-vn"><strong>${t('escape.academic_analysis_label', undefined, 'Academic Analysis:')}</strong> ${item.vietnameseAnalysis}</p>
      `;
      AudioSynthesizer.speak(item.exemplaryRewrite, { accent: 'uk-rp' });
    });

    container.querySelector('.prev-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      paraphraseIndex = Math.max(0, paraphraseIndex - 1);
      draw();
    });
    container.querySelector('.next-btn')?.addEventListener('click', () => {
      AcousticHaptics.tap();
      paraphraseIndex = Math.min(ESCAPE_PARAPHRASE_BANK.length - 1, paraphraseIndex + 1);
      draw();
    });
  }

  draw();
  return root;
}
