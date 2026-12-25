import { AtomicCard } from '../core/atomic-card';
import { icon } from '../utils/icons';
import { SRSEngine } from '../core/srs-engine';
import { StorageManager } from '../utils/storage';
import { ProgressionEngine } from '../core/progression-engine';
import { UndoManager } from '../core/undo-manager';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { computeDiffTokens, ProofreadDiffToken } from './writing-dossier';
import grammarData from '../assets/data/grammar.json';
import { Cefr, srsTier } from '../core/cefr';
import { defaultLevel } from '../core/level-filter';
import { SkillTreeEngine } from '../core/skill-tree-engine';
import { feedback } from '../core/feedback';
import { t } from '../core/i18n';
import { isBeginner, viLine } from '../core/beginner-help';
import { openBottomSheet } from '../core/mobile-ui-kit';
import { illustration } from '../utils/illustrations';
import { TensesDossier } from './tenses-dossier';

export type GrammarMode = string;

const SESSION_SIZE = 10;

const prettyMode = (m: string): string => t(`grammar.mode_${m.toLowerCase()}`, undefined,
  m.split('_').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' '));

/** Same sentence once case, punctuation and common short forms are set aside. */
function sameSentence(a: string, b: string): boolean {
  const plain = (text: string) => text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\bcan't\b/g, 'can not').replace(/\bcannot\b/g, 'can not').replace(/\bwon't\b/g, 'will not')
    .replace(/n't\b/g, ' not').replace(/'ll\b/g, ' will').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/\bi'm\b/g, 'i am')
    .replace(/\b(it|he|she|that|there|what|where|who)'s\b/g, '$1 is')
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  // "I'd" is "I would" or "I had", so either full form counts
  const readings = (text: string) => [plain(text).replace(/'d\b/g, ' would'), plain(text).replace(/'d\b/g, ' had')];
  return readings(a).some(form => readings(b).includes(form));
}

export interface GrammarItem {
  id: string;
  mode: GrammarMode;
  level: number; // legacy tier 1-3, superseded by cefrLevel
  cefrLevel: Cefr;
  title: string;
  promptSentence: string;
  targetTransformation: string;
  grammaticalCue: string;
  vietnamese: string;
  formula: string;
  analysis: string;
  exemplarContext: string;
}

export class GrammarDossier {
  private container: HTMLElement;
  private allDeck: GrammarItem[];
  private activeMode: GrammarMode = 'INVERSION_EMPHASIS';
  private activeLevel: Cefr;
  private currentList: GrammarItem[] = [];
  private currentIndex: number = 0;
  private reviewCountInRun: number = 0;
  private currentCardHandle: any = null;
  /** Each visit builds a new session, so cards due again come first. */
  private isStale: boolean = false;
  private activeSection: 'syntax' | 'tenses' = 'syntax';
  private tensesDossier: TensesDossier;
  public onBatchComplete?: () => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'dossier-workspace dossier-grammar interactive';
    this.allDeck = grammarData as GrammarItem[];
    this.tensesDossier = new TensesDossier();
    this.tensesDossier.onNavigateBackToGrammar = () => this.setSection('syntax');
    this.tensesDossier.onBatchComplete = () => this.onBatchComplete?.();
    this.activeLevel = defaultLevel(this.allDeck, StorageManager.getSkillLevel('grammar'));
    this.filterDeck();
    window.addEventListener('learner-level-change', () => {
      this.activeLevel = defaultLevel(this.allDeck, StorageManager.getSkillLevel('grammar'));
      this.filterDeck();
      if (this.container.isConnected) this.render();
    });
    window.addEventListener('eng:locale-changed', () => {
      if (this.container.isConnected) this.render();
    });
  }

  public setSection(section: 'syntax' | 'tenses'): void {
    if (this.activeSection === section) return;
    this.activeSection = section;
    if (this.container.isConnected) {
      this.render();
    }
  }

  public getSection(): 'syntax' | 'tenses' {
    return this.activeSection;
  }

  public teardown(): void {
    this.isStale = true;
    this.tensesDossier.teardown();
  }

  private modesAtLevel(): GrammarMode[] {
    return [...new Set(this.allDeck.filter(i => i.cefrLevel === this.activeLevel).map(i => i.mode))];
  }

  private filterDeck(): void {
    const modes = this.modesAtLevel();
    if (modes.length > 0 && !modes.includes(this.activeMode)) this.activeMode = modes[0];
    const inTopic = this.allDeck.filter(
      item => item.mode === this.activeMode && item.cefrLevel === this.activeLevel
    );
    const states = StorageManager.loadState().cardStates;
    // Some topics hold only two cards at a level: fill the session with other topics
    const others = this.allDeck.filter(item => item.mode !== this.activeMode && item.cefrLevel === this.activeLevel);
    this.currentList = [
      ...SRSEngine.studyOrder(inTopic, states),
      ...SRSEngine.studyOrder(others, states)
    ].slice(0, SESSION_SIZE);
    this.currentIndex = 0;
    this.reviewCountInRun = 0;
    this.isStale = false;
  }

  private sectionSwitcherHtml(): string {
    return `
      <div class="grammar-section-bar">
        <div class="ios-segmented-control grammar-mode-switch" role="tablist" aria-label="${t('grammar.section_switch_aria', undefined, 'Grammar Section')}">
          <button type="button" class="ios-seg-btn ${this.activeSection === 'syntax' ? 'is-active' : ''}" data-section="syntax" role="tab" aria-selected="${this.activeSection === 'syntax'}">
            ${t('grammar.section_syntax', undefined, 'Syntax Rules')}
          </button>
          <button type="button" class="ios-seg-btn ${this.activeSection === 'tenses' ? 'is-active' : ''}" data-section="tenses" role="tab" aria-selected="${this.activeSection === 'tenses'}">
            ${t('grammar.section_tenses', undefined, '12 Tenses')}
          </button>
        </div>
      </div>
    `;
  }

  public render(): HTMLElement {
    if (this.isStale) this.filterDeck();
    if (this.activeSection === 'tenses') {
      this.container.innerHTML = `
        ${this.sectionSwitcherHtml()}
        <div class="grammar-tenses-host"></div>
      `;
      const host = this.container.querySelector('.grammar-tenses-host');
      if (host) {
        host.appendChild(this.tensesDossier.render());
      }
      this.bindSectionSwitch();
      return this.container;
    }

    this.container.innerHTML = `
      ${this.sectionSwitcherHtml()}

      <div class="dossier-control-bar">
        <div class="grammar-mode-tabs">
          <button type="button" class="ui-filter-pill btn-grammar-topic-pill">
            <span>${prettyMode(this.activeMode)} ▾</span>
          </button>
        </div>
      </div>

      <div class="dossier-card-slot"></div>
    `;

    this.bindSectionSwitch();
    this.bindEvents();
    this.renderCurrentCard();
    return this.container;
  }

  private bindSectionSwitch(): void {
    this.container.querySelectorAll('.grammar-mode-switch .ios-seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = (btn as HTMLElement).dataset.section as 'syntax' | 'tenses';
        if (target && target !== this.activeSection) {
          AudioSynthesizer.play('click');
          this.setSection(target);
        }
      });
    });
  }

  private bindEvents(): void {
    this.container.querySelector('.btn-grammar-topic-pill')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      const modes = this.modesAtLevel();
      const curItem = this.currentList[this.currentIndex];
      openBottomSheet({
        title: t('grammar.section_syntax', undefined, 'Syntax Topics & Audio'),
        items: [
          ...(curItem ? [{
            id: 'listen-prompt',
            label: t('action.pronounce', undefined, 'Listen to pronunciation'),
            onSelect: () => AudioSynthesizer.speak(curItem.targetTransformation),
          }] : []),
          ...modes.map(m => ({
            id: m,
            label: prettyMode(m),
            active: this.activeMode === m,
            onSelect: () => {
              this.activeMode = m;
              this.filterDeck();
              this.render();
            },
          })),
        ],
      });
    });
  }

  private navigateCard(delta: number): void {
    if (this.currentList.length === 0) return;
    this.currentIndex = (this.currentIndex + delta + this.currentList.length) % this.currentList.length;
    this.renderCurrentCard();
    const counter = this.container.querySelector('.card-counter');
    if (counter) {
      counter.textContent = t('grammar.syntax_node_counter', { current: this.currentIndex + 1, total: Math.max(1, this.currentList.length) }, `SYNTAX NODE ${this.currentIndex + 1} / ${Math.max(1, this.currentList.length)}`);
    }
  }

  private renderCurrentCard(): void {
    const slot = this.container.querySelector('.dossier-card-slot');
    if (!slot) return;
    slot.innerHTML = '';

    if (this.currentList.length === 0) {
      slot.innerHTML = `
        <div class="empty-state-notice">
          <div class="app-illustration-wrap" style="margin-bottom: var(--space-12, 12px);">
            ${illustration('no-data', { size: 'empty', ariaLabel: t('vocab.empty_tier') })}
          </div>
          <div class="telemetry-label">${t('grammar.tier_empty_label', undefined, 'NO ITEMS IN LEVEL')}</div>
          <p>${t('vocab.empty_tier')}</p>
        </div>
      `;
      return;
    }

    const item = this.currentList[this.currentIndex];

    const srsState = StorageManager.getCardState(item.id);
    let statusBadge: 'NEW' | 'REVIEW' | 'MASTERED' = 'NEW';
    if (srsState) {
      statusBadge = srsState.repetitions >= 3 ? 'MASTERED' : 'REVIEW';
    }

    const categoryLabel = `${prettyMode(item.mode)} · ${item.cefrLevel}`;

    // FRONT: Prompt sentence, Cue, Formula Bar, and Interactive Transformation Console (ENG-60)
    const frontEl = document.createElement('div');
    frontEl.className = 'grammar-front-content';
    frontEl.innerHTML = `
      <div class="card-prompt-label">${item.title}${viLine(item.title, 'grammar')}</div>
      <div class="card-main-text" style="font-family: var(--font-sans); font-size: var(--font-learn-prompt, clamp(17px, 2.5vw, 20px)); line-height: var(--font-learn-prompt-line, 1.55); font-weight: 600; max-width: 68ch; margin: 10px 0; letter-spacing: -0.01em;">
        "${item.promptSentence}"${viLine(item.promptSentence, 'grammar')}
      </div>
      <div class="card-sub-text" style="font-family: var(--font-mono); font-size: var(--font-body-compact); margin-bottom: 8px;">
        ${t('grammar.cue_label', undefined, 'Tip:')} ${item.grammaticalCue}${viLine(item.grammaticalCue, 'grammar')}
      </div>
      <div class="grammar-formula-bar" style="margin-bottom: 12px;">
        ${t('grammar.formula_step', undefined, 'STEP-BY-STEP SYNTACTIC FORMULA')}: ${item.formula}${viLine(item.formula, 'grammar')}
      </div>
      ${isBeginner('grammar') ? `<p class="beginner-rule" lang="vi">${item.vietnamese}</p>` : ''}

      <!-- Interactive Syntactic Transformation Console (ENG-60) -->
      <div class="grammar-transform-console">
        <label for="grammar-transform-input" class="telemetry-label" style="display: block; margin-bottom: 6px;">
          ${t('grammar.active_input', undefined, 'SYNTACTIC TRANSFORMATION (OPTIONAL BEFORE FLIP)')}
        </label>
        <div class="grammar-input-row">
          <input
            type="text"
            class="grammar-transform-input"
            id="grammar-transform-input"
            placeholder="${t('placeholder.type_response')}"
            autocomplete="off"
            spellcheck="false"
            aria-label="${t('grammar.transform_input_aria', undefined, 'Type transformed syntactic resolution')}"
          />
          <button type="button" class="hud-btn grammar-verify-btn" aria-label="${t('grammar.verify_transformation_aria', undefined, 'Verify Transformation')}" data-i18n="grammar.verify_transformation">
            ${icon('zap', 14)} ${t('grammar.verify_transformation', undefined, 'Verify Transformation')}
          </button>
        </div>
        <div class="grammar-diff-feedback grammar-diff-preview" aria-live="polite"></div>
      </div>
    `;

    // BACK: Target Resolution, Repair Diff, Vietnamese Callout, Rhetorical Analysis
    const backEl = document.createElement('div');
    backEl.className = 'grammar-back-content';

    const diffTokens = computeDiffTokens(item.promptSentence, item.targetTransformation);
    const repairDiffHtml = this.formatRepairDiffHtml(diffTokens);

    backEl.innerHTML = `
      <div class="card-prompt-label">${t('grammar.target_resolution', undefined, 'TARGET RESOLUTION')} // ${item.title.toUpperCase()}</div>
      <div class="card-main-text" style="font-family: var(--font-sans); font-size: var(--font-learn-prompt, clamp(17px, 2.5vw, 20px)); line-height: var(--font-learn-prompt-line, 1.55); font-weight: 700; max-width: 68ch; margin: 10px 0; letter-spacing: -0.01em;">
        "${item.targetTransformation}"${viLine(item.targetTransformation, 'grammar')}
      </div>

      <!-- Syntactic Repair Diff -->
      <div class="grammar-repair-diff-box">
        <div class="telemetry-label" style="margin-bottom: 4px;">${t('grammar.repair_diff_title', undefined, 'SYNTACTIC REPAIR DIFF: BASELINE → TRANSFORMED')}</div>
        <div class="repair-diff-content" style="line-height: 1.8;">
          ${repairDiffHtml}
        </div>
      </div>

      <!-- Formula Bar -->
      <div class="grammar-formula-bar">
        ${t('grammar.syntactic_matrix_step', undefined, 'STEP-BY-STEP SYNTACTIC MATRIX')}: ${item.formula}${viLine(item.formula, 'grammar')}
      </div>

      <!-- Vietnamese Comparative Syntax Drawer -->
      <div class="grammar-vietnamese-callout">
        <strong style="white-space: normal; overflow-wrap: anywhere;">${t('grammar.l1_interference', undefined, 'VIETNAMESE L1 COMPARATIVE INTERFERENCE')}:</strong>
        ${item.vietnamese}
      </div>

      <!-- Rhetorical Analysis -->
      <div class="grammar-analysis-box" style="margin-top: 8px;" ${isBeginner('grammar') ? 'hidden' : ''}>
        <span class="telemetry-label">${t('grammar.rhetorical_analysis', undefined, 'RHETORICAL & SYNTACTIC ANALYSIS')}:</span>
        <p style="font-size: var(--font-body-compact); line-height: 1.5; margin-top: 4px;">${item.analysis}</p>
      </div>

      <!-- Contrastive Advanced Register Exemplar -->
      <div class="grammar-exemplar-box" style="margin-top: 8px;">
        <span class="telemetry-label">${t('grammar.contrastive_exemplar', undefined, 'CONTRASTIVE EXEMPLAR IN ADVANCED REGISTER')}:</span>
        <blockquote style="font-style: italic; border-left: 2px solid var(--accent-gold); padding-left: 10px; margin: 6px 0; font-size: var(--font-body-compact); line-height: 1.5;">
          "${item.exemplarContext}"${viLine(item.exemplarContext, 'grammar')}
        </blockquote>
      </div>
    `;

    this.currentCardHandle = AtomicCard.create({
      id: item.id,
      pillar: 'GRAMMAR',
      category: categoryLabel,
      indexStr: `${this.currentIndex + 1} / ${this.currentList.length}`,
      statusBadge,
      hideFrontRating: true,
      front: {
        customContent: frontEl,
        mainText: item.promptSentence
      },
      back: {
        customContent: backEl,
        mainText: item.targetTransformation
      },
      onRate: (rating: 'again' | 'good') => {
        this.handleRate(item.id, rating, srsTier(item.cefrLevel));
      }
    });

    slot.appendChild(this.currentCardHandle.element);

    // Interactive Syntactic Console Event Wiring (ENG-60)
    const transformInput = frontEl.querySelector('.grammar-transform-input') as HTMLInputElement | null;
    const verifyBtn = frontEl.querySelector('.grammar-verify-btn') as HTMLButtonElement | null;
    const diffFeedback = frontEl.querySelector('.grammar-diff-feedback') as HTMLElement | null;

    let lastKeystrokeTime = 0;
    transformInput?.addEventListener('input', () => {
      const now = performance.now();
      if (now - lastKeystrokeTime >= 35) {
        lastKeystrokeTime = now;
        AudioSynthesizer.play('keystroke');
      }
    });

    const runVerify = () => {
      if (!transformInput || !diffFeedback) return;
      const userText = transformInput.value.trim();
      const targetText = item.targetTransformation.trim();

      if (userText.length === 0) {
        diffFeedback.className = 'grammar-diff-feedback grammar-diff-preview match-mismatch';
        diffFeedback.innerHTML = `<span class="diff-token-delete" style="padding: 4px 8px;">${t('grammar.enter_before_verify', undefined, 'Please type your rewritten sentence before checking.')}</span>`;
        AudioSynthesizer.play('alarm');
        transformInput.focus();
        return;
      }

      const cleanUser = userText.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
      const cleanTarget = targetText.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');

      const diffTokens = computeDiffTokens(cleanUser, cleanTarget);
      let matchCount = 0;
      for (const token of diffTokens) {
        if (token.type === 'match') {
          matchCount += token.value.length;
        }
      }
      const maxLen = Math.max(cleanTarget.length, cleanUser.length);
      const accuracyPct = maxLen === 0 ? 100 : Math.round((matchCount / maxLen) * 100);
      const isCaseInsensitiveExact = cleanUser.toLowerCase() === cleanTarget.toLowerCase() ||
        cleanUser.toLowerCase().replace(/[.,!?;:]$/, '') === cleanTarget.toLowerCase().replace(/[.,!?;:]$/, '');
      // One missing "-s" is the point of many cards, so close is not enough
      const isSuccess = isCaseInsensitiveExact || sameSentence(cleanUser, cleanTarget);

      const diffHtml = this.formatInlineDiffHtml(diffTokens);

      if (isSuccess) {
        diffFeedback.className = 'grammar-diff-feedback grammar-diff-preview match-success';
        diffFeedback.innerHTML = `
          <div class="diff-result-header" style="color: var(--good); font-weight: 700; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
            ${icon('zap', 14)} ${t('grammar.answer_right')}
          </div>
          <div class="diff-tokens-stream">${diffHtml}</div>
        `;
        AudioSynthesizer.play('absorb');
        setTimeout(() => {
          if (this.currentCardHandle && !this.currentCardHandle.isFlipped()) {
            this.currentCardHandle.flip();
          }
        }, 750);
      } else {
        diffFeedback.className = 'grammar-diff-feedback grammar-diff-preview match-mismatch';
        diffFeedback.innerHTML = `
          <div class="diff-result-header" style="color: var(--warning); font-weight: 700; margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
            ${t('grammar.answer_close', { pct: accuracyPct })}
          </div>
          <div class="diff-tokens-stream">${diffHtml}</div>
        `;
        AudioSynthesizer.play('alarm');
      }
    };

    verifyBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      AudioSynthesizer.play('click');
      runVerify();
    });

    transformInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        runVerify();
      } else if (e.key === ' ' && transformInput.value.trim().length === 0) {
        e.preventDefault();
        e.stopPropagation();
        this.currentCardHandle?.flip();
      }
    });
  }

  public formatInlineDiffHtml(tokens: ProofreadDiffToken[]): string {
    return this.formatRepairDiffHtml(tokens);
  }

  private formatRepairDiffHtml(tokens: ProofreadDiffToken[]): string {
    if (tokens.length === 0) return '';
    let html = '';
    let currentType = tokens[0].type;
    let currentVal = '';

    const flushChunk = () => {
      if (!currentVal) return;
      const escaped = this.escapeHtml(currentVal);
      if (currentType === 'match') {
        html += `<span class="diff-token-match">${escaped}</span>`;
      } else if (currentType === 'delete') {
        html += `<del class="diff-token-delete" title="${t('grammar.diff_omission_title', undefined, 'Missing or original word')}">${escaped}</del>`;
      } else {
        html += `<ins class="diff-token-insert" title="${t('grammar.diff_insert_title', undefined, 'Added or corrected word')}">${escaped}</ins>`;
      }
    };

    for (const token of tokens) {
      if (token.type === currentType) {
        currentVal += token.value;
      } else {
        flushChunk();
        currentType = token.type;
        currentVal = token.value;
      }
    }
    flushChunk();
    return html;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  private handleRate(cardId: string, rating: 'again' | 'good', cardLevel: number): void {
    const srsState = StorageManager.getCardState(cardId);
    const nextCardState = SRSEngine.rateCard(srsState, cardId, rating, cardLevel);
    StorageManager.setCardState(cardId, nextCardState);
    ProgressionEngine.recordActivity('grammar', 1);

    const prevList = this.currentList;
    const prevIndex = this.currentIndex;
    const prevMode = this.activeMode;
    UndoManager.register(t('grammar.rated_undo'), () => {
      StorageManager.undoReview(cardId, srsState);
      if (this.isStale || this.activeMode !== prevMode || !this.container.isConnected || this.activeSection !== 'syntax') return;
      this.reviewCountInRun = Math.max(0, this.reviewCountInRun - 1);
      this.currentList = prevList;
      this.currentIndex = prevIndex;
      this.navigateCard(0);
    });

    if (rating === 'good') {
      SkillTreeEngine.advanceBranchMastery('grammar', this.activeLevel, 5);
    }

    this.reviewCountInRun += 1;
    const streakEl = this.container.querySelector('.streak-counter');
    if (streakEl) {
      streakEl.textContent = t('grammar.transformations_count', { count: this.reviewCountInRun }, `${this.reviewCountInRun} REWRITES`);
    }

    // Forgotten cards come back a few cards later
    if (rating === 'again') {
      this.currentList = SRSEngine.requeue(this.currentList, this.currentIndex);
      this.renderCurrentCard();
      return;
    }

    // Standard progression
    this.currentIndex = (this.currentIndex + 1) % this.currentList.length;

    // Check tier completion (e.g. reviewed full list)
    if (this.currentIndex === 0 && this.reviewCountInRun >= this.currentList.length) {
      feedback.emit({ type: 'milestone', label: t('grammar.set_complete') });
      UndoManager.dismiss();
      this.filterDeck();
      this.renderCurrentCard();
      if (this.onBatchComplete) {
        this.onBatchComplete();
        return;
      }
    }

    this.renderCurrentCard();
    const counter = this.container.querySelector('.card-counter');
    if (counter) {
      counter.textContent = t('grammar.syntax_node_counter', { current: this.currentIndex + 1, total: Math.max(1, this.currentList.length) }, `SYNTAX NODE ${this.currentIndex + 1} / ${Math.max(1, this.currentList.length)}`);
    }
  }

  public handleGlobalKey(key: string): boolean {
    if (key === 'ArrowRight' || key === 'l') {
      this.navigateCard(1);
      return true;
    }
    if (key === 'ArrowLeft' || key === 'h') {
      this.navigateCard(-1);
      return true;
    }
    if (this.currentCardHandle) {
      if (key === ' ') {
        this.currentCardHandle.flip();
        return true;
      }
      if (key === '1') {
        this.currentCardHandle.rate('again');
        return true;
      }
      if (key === '2') {
        this.currentCardHandle.rate('good');
        return true;
      }
      if (key === 'Enter') {
        const verifyBtn = this.container.querySelector('.grammar-verify-btn') as HTMLButtonElement | null;
        if (verifyBtn && (!this.currentCardHandle || !this.currentCardHandle.isFlipped())) {
          verifyBtn.click();
          return true;
        }
      }
    }
    return false;
  }
}
