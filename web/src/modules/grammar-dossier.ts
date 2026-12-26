import { AtomicCard } from '../core/atomic-card';
import { icon } from '../utils/icons';
import { SRSEngine } from '../core/srs-engine';
import { StorageManager } from '../utils/storage';
import { ProgressionEngine } from '../core/progression-engine';
import { UndoManager } from '../core/undo-manager';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { CheckResult, DiffPart, checkSentence, wordDiff } from '../core/answer-checker';
import grammarData from '../assets/data/grammar.json';
import { Cefr, srsTier } from '../core/cefr';
import { defaultLevel } from '../core/level-filter';
import { SkillTreeEngine } from '../core/skill-tree-engine';
import { feedback } from '../core/feedback';
import { t } from '../core/i18n';
import { renderOverflowButton } from '../core/mobile-ui-kit';
import { illustration } from '../utils/illustrations';
import { TensesDossier } from './tenses-dossier';

export type GrammarMode = string;

const SESSION_SIZE = 10;

const prettyMode = (m: string): string => t(`grammar.mode_${m.toLowerCase()}`, undefined,
  m.split('_').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' '));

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
  /** Other right rewrites, besides targetTransformation. */
  accept?: string[];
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
        <div class="grammar-overflow-slot"></div>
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
    const current = () => this.currentList[this.currentIndex];
    const answered = () => Boolean(this.currentCardHandle?.isFlipped());
    this.container.querySelector('.grammar-overflow-slot')?.appendChild(
      renderOverflowButton(t('grammar.section_syntax', undefined, 'Sentence patterns'), [
        {
          id: 'listen-prompt',
          label: t('action.pronounce', undefined, 'Listen to pronunciation'),
          // The sentence to repair is wrong on purpose, so it is not read out
          get disabled() { return !answered() && current()?.mode === 'L1_CONTRASTIVE_REPAIR'; },
          // Until the card is turned over, only the sentence on it: the new one is the answer
          onSelect: () => {
            const item = current();
            if (item) AudioSynthesizer.speak(answered() ? item.targetTransformation : item.promptSentence);
          },
        },
        ...this.modesAtLevel().map(m => ({
          id: m,
          label: prettyMode(m),
          active: this.activeMode === m,
          onSelect: () => {
            this.activeMode = m;
            this.filterDeck();
            this.render();
          },
        })),
      ])
    );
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



    // FRONT: Prompt sentence, Cue, Formula Bar, and Interactive Transformation Console (ENG-60)
    const askEl = document.createElement('div');
    askEl.innerHTML = `
      <div class="grammar-task">${t('grammar.task', undefined, 'Rewrite this sentence. Follow the tip.')}</div>
      <div class="card-main-text">
        "${item.promptSentence}"
      </div>
    `;
    const frontEl = document.createElement('div');
    frontEl.className = 'grammar-front-content';
    frontEl.innerHTML = `
      <div class="card-sub-text" style="font-family: var(--font-mono); font-size: var(--font-body-compact); margin-bottom: 8px;">
        ${t('grammar.cue_label', undefined, 'Tip:')} ${item.grammaticalCue}
      </div>
      <details class="view-more">
        <summary>${t('grammar.formula_step', undefined, 'Formula')}</summary>
        <div class="grammar-formula-bar">${item.formula}</div>
      </details>

      <!-- Interactive Syntactic Transformation Console (ENG-60) -->
      <div class="grammar-transform-console">
        <label for="grammar-transform-input" class="sr-only">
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
    const answerEl = document.createElement('div');
    answerEl.innerHTML = `
      <div class="card-prompt-label">${item.title}</div>
      <div class="card-main-text">
        "${item.targetTransformation}"
      </div>
    `;
    const backEl = document.createElement('div');
    backEl.className = 'grammar-back-content';

    const repairDiffHtml = this.formatDiffHtml(wordDiff(item.promptSentence, item.targetTransformation));

    backEl.innerHTML = `
      <!-- Syntactic Repair Diff -->
      <div class="grammar-repair-diff-box">
        <div class="telemetry-label" style="margin-bottom: 4px;">${t('grammar.repair_diff_title', undefined, 'SYNTACTIC REPAIR DIFF: BASELINE → TRANSFORMED')}</div>
        <div class="repair-diff-content" style="line-height: 1.8;">
          ${repairDiffHtml}
        </div>
      </div>

      <!-- Formula Bar -->
      <div class="grammar-formula-bar">
        ${t('grammar.syntactic_matrix_step', undefined, 'STEP-BY-STEP SYNTACTIC MATRIX')}: ${item.formula}
      </div>

      <!-- Vietnamese Comparative Syntax Drawer -->
      <div class="grammar-vietnamese-callout">
        <strong style="white-space: normal; overflow-wrap: anywhere;">${t('grammar.l1_interference', undefined, 'VIETNAMESE L1 COMPARATIVE INTERFERENCE')}:</strong>
        ${item.vietnamese}
      </div>

      <!-- Rhetorical Analysis -->
      <div class="grammar-analysis-box" style="margin-top: 8px;">
        <span class="telemetry-label">${t('grammar.rhetorical_analysis', undefined, 'RHETORICAL & SYNTACTIC ANALYSIS')}:</span>
        <p style="font-size: var(--font-body-compact); line-height: 1.5; margin-top: 4px;">${item.analysis}</p>
      </div>

      <!-- Contrastive Advanced Register Exemplar -->
      <div class="grammar-exemplar-box" style="margin-top: 8px;">
        <span class="telemetry-label">${t('grammar.contrastive_exemplar', undefined, 'CONTRASTIVE EXEMPLAR IN ADVANCED REGISTER')}:</span>
        <blockquote style="font-style: italic; border-left: 2px solid var(--accent-gold); padding-left: 10px; margin: 6px 0; font-size: var(--font-body-compact); line-height: 1.5;">
          "${item.exemplarContext}"
        </blockquote>
      </div>
    `;

    this.currentCardHandle = AtomicCard.create({
      id: item.id,
      position: { current: this.currentIndex + 1, total: this.currentList.length },
      front: {
        ask: askEl,
        customContent: frontEl,
        mainText: item.promptSentence
      },
      back: {
        ask: answerEl,
        customContent: backEl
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

      if (userText.length === 0) {
        diffFeedback.className = 'grammar-diff-feedback grammar-diff-preview match-mismatch';
        diffFeedback.innerHTML = `<span>${t('grammar.enter_before_verify', undefined, 'Please type your rewritten sentence before checking.')}</span>`;
        AudioSynthesizer.play('alarm');
        transformInput.focus();
        return;
      }

      const result = checkSentence(userText, item.targetTransformation, { prompt: item.promptSentence, accept: item.accept });
      const isSuccess = result.verdict === 'right' || result.verdict === 'spelling';
      // Marking every word of an unrelated or untouched sentence teaches nothing
      const showDiff = result.verdict === 'close' || result.verdict === 'spelling';

      diffFeedback.className = `grammar-diff-feedback grammar-diff-preview ${isSuccess ? 'match-success' : 'match-mismatch'}`;
      diffFeedback.innerHTML = `
        <div class="diff-result-header">${this.feedbackText(result, item)}</div>
        ${showDiff ? `<div class="diff-tokens-stream">${this.formatDiffHtml(result.diff)}</div>` : ''}
      `;
      diffFeedback.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      if (isSuccess) {
        AudioSynthesizer.play('absorb');
        const card = this.currentCardHandle;
        setTimeout(() => {
          if (card === this.currentCardHandle && card && !card.isFlipped()) card.flip();
        }, result.verdict === 'spelling' ? 2200 : 750);
      } else {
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

  /** Says what is wrong and what to do next. */
  private feedbackText(result: CheckResult, item: GrammarItem): string {
    switch (result.verdict) {
      case 'right':
        return t('grammar.answer_right');
      case 'spelling':
        return t('grammar.answer_spelling', { typed: this.escapeHtml(result.typo?.typed ?? ''), correct: this.escapeHtml(result.typo?.correct ?? '') });
      case 'unchanged':
        return t('grammar.answer_unchanged');
      case 'other': {
        const used = result.structures[0];
        const praise = used ? `${t('grammar.structure_used', { name: t(`grammar.structure_${used}`) })} ` : '';
        return praise + t('grammar.answer_other', { prompt: this.escapeHtml(item.promptSentence) });
      }
      default:
        return t('grammar.answer_close');
    }
  }

  private formatDiffHtml(parts: DiffPart[]): string {
    return parts.map(part => {
      const text = this.escapeHtml(part.text);
      if (part.type === 'same') return `<span class="diff-token-match">${text}</span>`;
      return part.type === 'remove'
        ? `<del class="diff-token-delete"><span class="sr-only">${t('grammar.diff_remove')} </span>${text}</del>`
        : `<ins class="diff-token-insert"><span class="sr-only">${t('grammar.diff_add')} </span>${text}</ins>`;
    }).join(' ');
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
