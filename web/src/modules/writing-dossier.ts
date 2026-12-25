import { Cefr } from '../core/cefr';
import { defaultLevel, levelRowHtml, bindLevelChips } from '../core/level-filter';
import { icon } from '../utils/icons';
import { openBottomSheet } from '../core/mobile-ui-kit';
import { SRSEngine } from '../core/srs-engine';
import { StorageManager } from '../utils/storage';
import { ProgressionEngine } from '../core/progression-engine';
import { Drafts } from '../utils/drafts';
import { escapeHtml } from '../utils/html';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { SkillTreeEngine } from '../core/skill-tree-engine';
import { MotionEngine } from '../core/motion-engine';
import drillsData from '../assets/data/drills.json';
import { t } from '../core/i18n';
import { viLine } from '../core/beginner-help';
import { SemanticParaphraseEvaluator } from '../core/semantic-paraphrase-evaluator';
import { scrollPageTop } from '../core/preserve-scroll';
import { attachAutoEvaluate, attachTapContent } from '../core/gesture-kit';

export interface WritingItem {
  id: string;
  index: number;
  title: string;
  question: string;
  mode: string;
  cefrLevel: Cefr;
  register: string;
  masterSentence: string;
  meal: {
    m: string;
    e: string;
    a: string;
    l: string;
  };
  stylistic: string;
}

export interface ProofreadDiffToken {
  type: 'match' | 'insert' | 'delete';
  value: string;
}

export interface WritingTelemetry {
  grossWpm: number;
  netWpm: number;
  accuracyPct: number;
  elapsedSec: number;
  errorCount: number;
  completed: boolean;
}

export function tokenizeWords(text: string): string[] {
  return text.match(/[\w'-]+|[^\w\s]|\s+/g) || [];
}

export function computeDiffTokens(original: string, candidate: string): ProofreadDiffToken[] {
  const normOriginal = original.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
  const normCandidate = candidate.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
  const o = tokenizeWords(normOriginal);
  const c = tokenizeWords(normCandidate);
  const m = o.length;
  const n = c.length;

  const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (o[i - 1] === c[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }

  const tokens: ProofreadDiffToken[] = [];
  let i = m, j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && o[i - 1] === c[j - 1]) {
      tokens.unshift({ type: 'match', value: o[i - 1] });
      i--; j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] <= dp[i - 1][j])) {
      tokens.unshift({ type: 'insert', value: c[j - 1] });
      j--;
    } else {
      tokens.unshift({ type: 'delete', value: o[i - 1] });
      i--;
    }
  }
  return tokens;
}

export function calculateWritingMetrics(targetStr: string, typedStr: string, elapsedSec: number): WritingTelemetry {
  const normTarget = targetStr.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
  const normTyped = typedStr.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');
  const charsTyped = normTyped.length;
  const minutes = Math.max(0.016, elapsedSec / 60);
  const grossWpm = Math.round((charsTyped / 5) / minutes);

  const diffTokens = computeDiffTokens(normTarget, normTyped);
  const targetWords = tokenizeWords(normTarget).filter(w => w.trim().length > 0);
  let errorCount = 0;
  let matchCount = 0;
  for (const token of diffTokens) {
    if (token.value.trim().length === 0) continue;
    if (token.type === 'delete' || token.type === 'insert') {
      errorCount++;
    } else if (token.type === 'match') {
      matchCount++;
    }
  }

  // Active typing errors (excluding untyped trailing tokens of target text)
  let trailingDeletes = 0;
  for (let k = diffTokens.length - 1; k >= 0; k--) {
    if (diffTokens[k].value.trim().length === 0) continue;
    if (diffTokens[k].type === 'delete') {
      trailingDeletes++;
    } else {
      break;
    }
  }
  const activeErrors = Math.max(0, errorCount - trailingDeletes);
  const netWpm = Math.max(0, Math.round(((charsTyped / 5) - Math.floor(activeErrors / 2)) / minutes));
  const rawAcc = targetWords.length === 0 ? 100 : Math.round((matchCount / targetWords.length) * 100);
  const accuracyPct = Number.isFinite(rawAcc) ? Math.max(0, Math.min(100, rawAcc)) : 0;
  const completed = matchCount === targetWords.length && errorCount === 0;

  return {
    grossWpm,
    netWpm,
    accuracyPct,
    elapsedSec,
    errorCount: activeErrors,
    completed
  };
}

const countWords = (text: string): number => text.trim() ? text.trim().split(/\s+/).length : 0;

const SESSION_SIZE = 5;

export type CopyworkStep = 'analyze' | 'type' | 'diff';

const STEPS: CopyworkStep[] = ['analyze', 'type', 'diff'];
const STEP_LABEL_KEYS: Record<CopyworkStep, string> = {
  analyze: 'writing.step1_analyze',
  type: 'writing.step2_type',
  diff: 'writing.step3_evaluate',
};

export class WritingDossier {
  private container: HTMLElement;
  private allItems: WritingItem[] = [];
  private items: WritingItem[] = [];
  private activeLevel: Cefr;
  private currentIndex: number = 0;
  private currentStep: CopyworkStep = 'analyze';
  private ownAnswers: Map<string, string> = new Map();
  private typedContent: string = '';
  private timerInterval: any = null;
  private elapsedSeconds: number = 0;
  private lastKeystrokeTime: number = 0;
  public onBatchComplete?: () => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'dossier-workspace dossier-writing interactive';
    this.allItems = (drillsData as any).writing || [];
    this.activeLevel = defaultLevel(this.allItems, StorageManager.getSkillLevel('writing'));
    this.items = this.buildSession();
    window.addEventListener('learner-level-change', () => this.setLevel(defaultLevel(this.allItems, StorageManager.getSkillLevel('writing'))));
    window.addEventListener('eng:locale-changed', () => {
      if (this.container.isConnected) this.render();
    });
  }

  private draftId(): string {
    return `writing_${this.items[this.currentIndex]?.id ?? ''}`;
  }

  /** Sentences due again first, then new ones. */
  private buildSession(): WritingItem[] {
    const atLevel = this.allItems.filter(i => i.cefrLevel === this.activeLevel);
    return (SRSEngine.studyOrder(atLevel as any[], StorageManager.loadState().cardStates) as WritingItem[]).slice(0, SESSION_SIZE);
  }

  private setLevel(level: Cefr): void {
    // The level event also fires when nothing changed; do not send the learner back to step one
    if (level === this.activeLevel && this.items.length > 0) return;
    this.clearTimer();
    this.activeLevel = level;
    this.items = this.buildSession();
    this.currentIndex = 0;
    this.currentStep = 'analyze';
    this.typedContent = '';
    if (this.container.isConnected) this.render();
  }

  public render(): HTMLElement {
    if (this.items.length === 0) {
      this.container.innerHTML = `<div class="empty-state-notice">${t('reading.no_passages', undefined, 'No passages available for this level.')}</div>`;
      return this.container;
    }

    const item = this.items[this.currentIndex];

    this.container.innerHTML = `
      <div class="copywork-studio">
        <!-- Top Studio Bar -->
        <div class="dossier-control-bar">
          <button type="button" class="ui-filter-pill btn-writing-prompts" aria-label="${t('writing.prompts_aria')}">
            <span class="practice-mode-name">${item.register.split('/')[0].trim()}</span>
            <span class="practice-count card-counter">${this.currentIndex + 1}/${this.items.length}</span>
            ${icon('chevronDown', 16)}
          </button>
          ${levelRowHtml(this.allItems, this.activeLevel)}
        </div>
        <div class="practice-hero">
          <div class="step-indicator copywork-stepper-grid station-line" role="tablist" aria-label="${t('writing.copywork_steps_aria', undefined, 'Copywork steps')}">
            ${STEPS.map((step, i) => `
            <button type="button" role="tab" aria-selected="${this.currentStep === step}" data-step="${step}" class="station ${this.currentStep === step ? 'is-active' : i < STEPS.indexOf(this.currentStep) ? 'is-done' : ''}">${t(STEP_LABEL_KEYS[step])}</button>`).join('')}
          </div>
          ${this.renderStepHero(item)}
        </div>

        <!-- Dynamic Studio Content Pane -->
        <div class="copywork-body-pane">
          ${this.renderStepContent(item)}
        </div>

      </div>
    `;

    this.bindEvents(item);

    // Choreograph step entrance animation
    const copyworkCard = this.container.querySelector('.copywork-card') as HTMLElement | null;
    if (copyworkCard) {
      MotionEngine.fadeSlideIn(copyworkCard);
    }

    // Dynamic number rollups for Accuracy % and Net WPM in Step 3
    if (this.currentStep === 'diff') {
      const metrics = calculateWritingMetrics(item.masterSentence, this.typedContent, this.elapsedSeconds);
      const accEl = this.container.querySelector('.val-accuracy') as HTMLElement | null;
      const wpmEl = this.container.querySelector('.val-wpm') as HTMLElement | null;
      if (accEl) {
        MotionEngine.tweenNumber(accEl, 0, metrics.accuracyPct, '%');
      }
      if (wpmEl) {
        MotionEngine.tweenNumber(wpmEl, 0, metrics.netWpm);
      }
    }

    return this.container;
  }

  /** What the learner works on, on the line colour: the sentence itself, the task, or the result. */
  private renderStepHero(item: WritingItem): string {
    if (this.currentStep === 'analyze') {
      return `<p class="model-sentence-display practice-title" lang="en">${item.masterSentence}${viLine(item.masterSentence, 'writing')}</p>
        <button type="button" class="practice-round btn-speak-model" title="${t('writing.listen_model_title', undefined, 'Listen to Native Pronunciation')}">${icon('volume', 20)} ${t('writing.play_model')}</button>`;
    }
    if (this.currentStep === 'type') {
      return `<h2 class="practice-title">${t('writing.type_heading')}</h2><p class="practice-lead">${t('writing.type_hint')}</p>`;
    }
    const metrics = calculateWritingMetrics(item.masterSentence, this.typedContent, this.elapsedSeconds);
    return `<p class="practice-score"><strong class="val-accuracy">${metrics.accuracyPct}%</strong><span>${t('writing.accuracy_caption')}</span></p>`;
  }

  private renderStepContent(item: WritingItem): string {
    switch (this.currentStep) {
      case 'analyze':
        return `
          <div class="copywork-card practice-body">
            <div class="writing-question">
              <h2 class="practice-kicker">${t('writing.question_label')}</h2>
              <p lang="en">${item.question}</p>
              ${viLine(item.question, 'writing')}
            </div>

            <h2 class="practice-kicker">${t('writing.meal_scaffolding')}</h2>
            <ol class="anchor-line meal-line" lang="en">
              ${[item.meal.m, item.meal.e, item.meal.a, item.meal.l].map((part, i) => `<li data-letter="${'MEAL'[i]}">${part}${viLine(part, 'writing')}</li>`).join('')}
            </ol>

            <p class="practice-note"><strong>${t('writing.rhetorical_commentary')}</strong> ${item.stylistic}${viLine(item.stylistic, 'writing')}</p>
          </div>
          <div class="practice-dock">
            <button type="button" class="practice-btn-primary btn-proceed-type"><span>${t('writing.memorized_start')}</span>${icon('arrowRight', 22)}</button>
          </div>
        `;

      case 'type':
        return `
          <div class="copywork-card practice-body practice-body--fill">
            <div class="copywork-header-row">
              <label class="practice-kicker" for="copywork-input">${t('writing.your_sentence')}</label>
              <button type="button" class="practice-link btn-peek-model">${icon('eye', 20)} ${t('writing.peek_model', undefined, 'Peek Model (2s)')}</button>
            </div>
            ${viLine(item.masterSentence, 'writing')}
            <div id="peek-container" lang="en" style="display: none;">${item.masterSentence}</div>
            <textarea
              id="copywork-input"
              class="copywork-input practice-textarea"
              lang="en"
              rows="6"
              placeholder="${t('writing.reconstruct_placeholder', undefined, 'Reconstruct the complete master sentence from memory...')}"
            >${escapeHtml(this.typedContent)}</textarea>
            <div class="typing-telemetry-bar">
              <span id="char-word-counter">${t('writing.words_counter', { words: countWords(this.typedContent) })}</span>
              <span id="elapsed-timer">0:00</span>
            </div>
            <div class="copywork-empty-error" role="alert" style="display: none;"></div>
          </div>
          <div class="practice-dock">
            <button type="button" class="practice-btn-primary btn-evaluate-type"><span>${t('writing.evaluate_reconstruction', undefined, 'Evaluate Reconstruction')}</span>${icon('arrowRight', 22)}</button>
          </div>
        `;

      case 'diff':
        const metrics = calculateWritingMetrics(item.masterSentence, this.typedContent, this.elapsedSeconds);
        const tokens = computeDiffTokens(item.masterSentence, this.typedContent);
        const semantic = SemanticParaphraseEvaluator.evaluate(item.masterSentence, this.typedContent);


        return `
          <div class="copywork-card practice-body">
            <dl class="copywork-metrics-grid">
              <div><dt>${t('writing.errors', undefined, 'Errors')}</dt><dd class="val-errors">${metrics.errorCount}</dd></div>
              <div><dt>${t('writing.net_wpm', undefined, 'Words per minute')}</dt><dd class="val-wpm">${metrics.netWpm}</dd></div>
              <div><dt>${t('writing.time', undefined, 'Time')}</dt><dd class="val-time">${metrics.elapsedSec}s</dd></div>
            </dl>

            <!-- Dual Parallel Pedagogical Comparison: Candidate Attempt vs Target Model -->
            <div class="copywork-diff-container" role="region" aria-label="${t('writing.diff_eval_aria', undefined, 'Sentence comparison')}" aria-live="polite" aria-atomic="true" style="margin-bottom: 16px;">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; flex-wrap: wrap; gap: 8px;">
                <div class="telemetry-label">${t('writing.reconstruction_corrections', undefined, 'YOUR RECONSTRUCTION (HIGHLIGHTED ERRORS)')}</div>
                <div class="diff-legend" style="display: flex; flex-wrap: wrap; gap: 14px; font-size: var(--font-kicker); font-family: var(--font-mono);">
                  <span style="color: var(--ink-primary); display: inline-flex; align-items: center; gap: 5px;">${t('writing.diff_matched', undefined, '● Matched')}</span>
                  <span style="color: var(--status-warning, #fbbf24); display: inline-flex; align-items: center; gap: 5px;">${t('writing.diff_needs_correction', undefined, '● Needs correction')}</span>
                </div>
              </div>
              <div class="diff-sub-block candidate-attempt-container" style="font-size: var(--font-body); line-height: 1.8; padding: 14px; border: none; border-left: 3px solid var(--status-warning, #fbbf24); border-radius: var(--radius-squircle-sm, 10px); background: var(--bg-surface-sunk); white-space: normal; word-break: break-word; margin-bottom: 14px;">${this.renderCandidateDiffHTML(tokens)}</div>

              <!-- Exemplar Model with Missed Targets -->
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px; flex-wrap: wrap; gap: 8px;">
                <div class="telemetry-label">${t('writing.original_exemplar', undefined, 'TARGET EXEMPLAR')}</div>
                <div class="diff-legend" style="display: flex; gap: 8px; font-size: var(--font-kicker); font-family: var(--font-mono);">
                  <span style="color: var(--accent-gold); display: inline-flex; align-items: center; gap: 4px; font-weight: 600;">${t('writing.diff_target_missed', undefined, '● Target / Missed')}</span>
                </div>
              </div>
              <div class="diff-sub-block target-exemplar-container" style="font-size: var(--font-body); line-height: 1.8; padding: 14px; border-left: 3px solid var(--accent-gold); border-radius: var(--radius-squircle-sm, 10px); background: var(--bg-surface-sunk); white-space: normal; word-break: break-word;">${this.renderTargetDiffHTML(tokens)}</div>
            </div>

            <!-- Intelligent Semantic Paraphrase Evaluation & Flexibility Diagnostic -->
            <div class="semantic-evaluation-panel" style="margin-bottom: 24px; padding: 14px; background: var(--bg-surface-sunk); border-radius: var(--radius-squircle-sm, 10px); border-left: 3px solid ${semantic.isAcceptableParaphrase ? 'var(--ink-good)' : 'var(--accent-gold)'};">
              <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px;">
                <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px;">
                  <span class="telemetry-label" style="color: var(--accent-gold); font-weight: 700;">${t('writing.semantic_paraphrase_eval', undefined, 'SEMANTIC PARAPHRASE EVALUATION')}</span>
                  <span class="hud-status-badge" style="background: ${semantic.isAcceptableParaphrase ? 'var(--good-soft)' : 'var(--warning-soft)'}; color: ${semantic.isAcceptableParaphrase ? 'var(--good)' : 'var(--warning)'}; border: none; white-space: nowrap;">
                    ${semantic.isAcceptableParaphrase ? t('writing.valid_paraphrase', undefined, '✓ VALID PARAPHRASE') : t('writing.syntactic_variation', undefined, 'SYNTACTIC VARIATION')}
                  </span>
                </div>
                <span style="font-family: var(--font-mono); font-size: var(--font-body-compact); font-weight: 700; color: ${semantic.isAcceptableParaphrase ? 'var(--ink-good)' : 'var(--accent-gold)'};">
                  ${t('writing.overall_score', { score: semantic.overallScore }, `OVERALL: ${semantic.overallScore}%`)}
                </span>
              </div>

              <!-- Multi-dimensional scoring bars -->
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 8px; margin-bottom: 12px; font-size: var(--font-kicker);">
                ${[
            [t('writing.concept_recall', undefined, 'Concept Recall'), `${semantic.conceptCoveragePct}%`, 'var(--ink-primary)'],
            [t('writing.syntactic_level', undefined, 'Syntactic Level'), `${semantic.syntacticSophisticationScore}%`, 'var(--ink-primary)'],
            [t('writing.collocation_bonus', undefined, 'Collocation Bonus'), `+${semantic.collocationBonus} pts`, 'var(--ink-good)']
          ].map(([label, val, col]) => `
                  <div style="padding: 6px 10px; background: rgba(255,255,255,0.03); border-radius: var(--radius-squircle-sm, 10px);">
                    <div style="color: var(--ink-muted);">${label}</div>
                    <div style="font-weight: 700; color: ${col}; font-size: var(--font-body-compact);">${val}</div>
                  </div>`).join('')}
              </div>

              <!-- Synonyms & Syntactic shifts badges -->
              ${semantic.detectedSynonyms.length > 0 ? `
                <div style="margin-bottom: 8px; font-size: var(--font-kicker); color: var(--ink-muted);">
                  <strong style="color: var(--accent-gold);">${t('writing.synonyms_accepted', undefined, 'Synonyms Accepted:')}</strong>
                  ${semantic.detectedSynonyms.map(s => `<span class="hud-status-badge" style="margin-left: 4px; padding: 2px 8px; border: none; background: rgba(165,180,252,0.12); color: var(--accent-gold);">${s.used} ↔ ${s.original}</span>`).join('')}
                </div>
              ` : ''}

              ${semantic.detectedSyntacticShifts.length > 0 ? `
                <div style="margin-bottom: 8px; font-size: var(--font-kicker); color: var(--ink-muted);">
                  <strong style="color: var(--accent-gold);">${t('writing.syntactic_transformations', undefined, 'Syntactic Transformations:')}</strong>
                  ${semantic.detectedSyntacticShifts.map(s => `<span class="hud-status-badge" style="margin-left: 4px; padding: 2px 8px; border: none; background: var(--good-soft); color: var(--ink-good);">${t(`paraphrase.shift.${s.split(' ')[0].toLowerCase()}`, undefined, s)}</span>`).join('')}
                </div>
              ` : ''}

              <!-- Actionable guidance -->
              <div style="margin-top: 8px; font-size: var(--font-body-compact); line-height: 1.45; color: var(--ink-secondary);">
                ${semantic.actionableFeedback.map(fb => `<div>${fb}</div>`).join('')}
              </div>
            </div>

            <!-- The learner's own answer, checked against the full model -->
            <div class="writing-own">
              <span class="telemetry-label">${t('writing.own_title')}</span>
              <p>${item.question}</p>
              ${viLine(item.question, 'writing')}
              <textarea class="writing-own-input" rows="6" aria-label="${t('writing.own_title')}" placeholder="${t('writing.own_placeholder')}"></textarea>
              <button type="button" class="hud-btn btn-own-compare" aria-expanded="false">${t('writing.own_compare')}</button>
              <div class="writing-own-model" hidden>
                <p>${[item.meal.m, item.meal.e, item.meal.a, item.meal.l].join(' ')}</p>
                <p>${t('writing.own_checklist')}</p>
              </div>
            </div>

            <!-- Self-Assessment SRS Rating Bar -->
            <div style="border-top: 1px solid var(--border-hairline); padding-top: 16px;">
              <div class="telemetry-label" style="text-align: center; margin-bottom: 12px;">${t('writing.log_retention_rating', undefined, 'LOG RETENTION RATING · UPDATE CONSTELLATION MASTERY')}</div>
              <div class="copywork-srs-grid">
                <button class="hud-btn btn-rate-srs" data-rating="0" style="padding: 10px 0; justify-content: center; font-size: var(--font-body-compact); border-radius: var(--radius-btn, 10px);"><span style="color: var(--critical); font-weight: 700;">✗</span> ${t('card.again', undefined, 'Again')} (1)</button>
                <button class="hud-btn btn-rate-srs" data-rating="2" style="padding: 10px 0; justify-content: center; font-size: var(--font-body-compact); border-radius: var(--radius-btn, 10px);"><span style="color: var(--warning); font-weight: 700;">▲</span> ${t('card.hard', undefined, 'Hard')} (2)</button>
                <button class="hud-btn btn-rate-srs" data-rating="3" style="padding: 10px 0; justify-content: center; font-size: var(--font-body-compact); font-weight: 700; border-radius: var(--radius-btn, 10px);"><span style="color: var(--good); font-weight: 700;">✓</span> ${t('card.good', undefined, 'Good')} (3)</button>
                <button class="hud-btn btn-rate-srs" data-rating="5" style="padding: 10px 0; justify-content: center; font-size: var(--font-body-compact); color: var(--accent-gold); font-weight: 700; border-radius: var(--radius-btn, 10px);">${t('card.easy', undefined, 'Easy')} (4)</button>
              </div>
            </div>
          </div>
        `;
    }
  }

  private renderCandidateDiffHTML(tokens: ProofreadDiffToken[]): string {
    const candidateTokens = tokens.filter(t => t.type !== 'delete');
    if (candidateTokens.length === 0) {
      return `<em style="color: var(--ink-muted); font-style: italic;">${t('writing.no_text_typed', undefined, '[No text typed yet]')}</em>`;
    }
    const chunked: ProofreadDiffToken[] = [];
    for (const t of candidateTokens) {
      if (chunked.length > 0 && chunked[chunked.length - 1].type === t.type) {
        chunked[chunked.length - 1].value += t.value;
      } else {
        chunked.push({ type: t.type, value: t.value });
      }
    }
    return chunked.map(chunk => {
      if (chunk.type === 'match') {
        return `<span class="diff-match" style="color: var(--ink-primary);">${this.escapeHTML(chunk.value)}</span>`;
      } else {
        return `<span class="diff-delete" style="color: var(--status-warning, #fbbf24); text-decoration: line-through; background: rgba(251, 191, 36, 0.12); padding: 1px 4px; border-radius: 4px; margin: 0 1px;">${this.escapeHTML(chunk.value)}</span>`;
      }
    }).join('');
  }

  private renderTargetDiffHTML(tokens: ProofreadDiffToken[]): string {
    const targetTokens = tokens.filter(t => t.type !== 'insert');
    const chunked: ProofreadDiffToken[] = [];
    for (const t of targetTokens) {
      if (chunked.length > 0 && chunked[chunked.length - 1].type === t.type) {
        chunked[chunked.length - 1].value += t.value;
      } else {
        chunked.push({ type: t.type, value: t.value });
      }
    }
    return chunked.map(chunk => {
      if (chunk.type === 'match') {
        return `<span class="diff-match" style="color: var(--ink-primary);">${this.escapeHTML(chunk.value)}</span>`;
      } else {
        return `<span class="diff-insert" style="color: var(--accent-gold); font-weight: 600; background: var(--accent-gold-soft); padding: 1px 4px; border-radius: 4px; margin: 0 1px;">${this.escapeHTML(chunk.value)}</span>`;
      }
    }).join('');
  }

  public renderDiffHTML(tokens: ProofreadDiffToken[]): string {
    const chunked: ProofreadDiffToken[] = [];
    for (const t of tokens) {
      if (chunked.length > 0 && chunked[chunked.length - 1].type === t.type) {
        chunked[chunked.length - 1].value += t.value;
      } else {
        chunked.push({ type: t.type, value: t.value });
      }
    }
    return chunked.map(chunk => {
      if (chunk.type === 'match') {
        return `<span class="diff-match" style="color: var(--ink-primary);">${this.escapeHTML(chunk.value)}</span>`;
      } else if (chunk.type === 'delete') {
        return `<span class="diff-delete" style="color: #ef4444; text-decoration: line-through; background: rgba(239, 68, 68, 0.12); padding: 1px 4px; border-radius: 4px; margin: 0 1px;">${this.escapeHTML(chunk.value)}</span>`;
      } else {
        return `<span class="diff-insert" style="color: var(--accent-gold); font-weight: 600; background: var(--accent-gold-soft); padding: 1px 4px; border-radius: 4px; margin: 0 1px;">${this.escapeHTML(chunk.value)}</span>`;
      }
    }).join('');
  }

  private escapeHTML(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  private bindEvents(item: WritingItem): void {
    bindLevelChips(this.container, level => this.setLevel(level));

    this.container.querySelector('.btn-writing-prompts')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      openBottomSheet({
        title: t('writing.prompts_aria'),
        items: this.items.map((entry, i) => ({
          id: entry.id,
          label: `${i + 1}. ${entry.title}`,
          subtitle: entry.register,
          active: i === this.currentIndex,
          onSelect: () => {
            if (i === this.currentIndex) return;
            this.clearTimer();
            this.currentIndex = i;
            this.currentStep = 'analyze';
            this.typedContent = '';
            this.render();
          },
        })),
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>('.copywork-stepper-grid [data-step]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        const nextStep = tabBtn.dataset.step as 'analyze' | 'type' | 'diff' | undefined;
        if (!nextStep || nextStep === this.currentStep) return;
        AudioSynthesizer.play('click');
        this.currentStep = nextStep;
        if (nextStep === 'type') {
          this.typedContent ||= Drafts.get(this.draftId());
          this.elapsedSeconds = 0;
          this.render();
          this.startTypingTimer();
          (this.container.querySelector('.copywork-input') as HTMLTextAreaElement | null)?.focus();
        } else {
          this.clearTimer();
          this.render();
        }
      });
    });

    // Step 1: Speak Model
    this.container.querySelector('.btn-speak-model')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      AudioSynthesizer.speak(item.masterSentence, { lang: 'en-US', rate: 0.95 });
    });

    // Step 1 -> Step 2
    const modelDisplay = this.container.querySelector('.model-sentence-display') as HTMLElement | null;
    if (modelDisplay) {
      attachTapContent(this.container, '.model-sentence-display', {
        onTap: () => AudioSynthesizer.speak(item.masterSentence, { lang: 'en-US', rate: 0.95 }),
      });
    }

    const ownInput = this.container.querySelector('.writing-own-input') as HTMLTextAreaElement | null;
    if (ownInput) {
      ownInput.value = this.ownAnswers.get(item.id) ?? '';
      ownInput.addEventListener('input', () => this.ownAnswers.set(item.id, ownInput.value));
    }
    this.container.querySelector('.btn-own-compare')?.addEventListener('click', e => {
      const model = this.container.querySelector('.writing-own-model') as HTMLElement;
      model.hidden = !model.hidden;
      (e.currentTarget as HTMLElement).setAttribute('aria-expanded', String(!model.hidden));
    });

    this.container.querySelector('.btn-proceed-type')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.currentStep = 'type';
      this.typedContent = Drafts.get(this.draftId());
      this.elapsedSeconds = 0;
      this.render();
      scrollPageTop();
      this.startTypingTimer();
      const textarea = this.container.querySelector('.copywork-input') as HTMLTextAreaElement | null;
      textarea?.focus();
    });

    // Step 2: Typing input & Peek
    const textarea = this.container.querySelector('.copywork-input') as HTMLTextAreaElement | null;
    textarea?.addEventListener('input', () => {
      this.typedContent = textarea.value;
      Drafts.save(this.draftId(), this.typedContent);
      const errEl = this.container.querySelector('.copywork-empty-error') as HTMLElement | null;
      if (errEl && errEl.style.display !== 'none') errEl.style.display = 'none';
      const counterEl = this.container.querySelector('#char-word-counter');
      if (counterEl) {
        counterEl.textContent = t('writing.words_counter', { words: countWords(this.typedContent) });
      }

      // Procedural mechanical keystroke acoustics with debounce & slight pitch variance
      const now = performance.now();
      if (now - this.lastKeystrokeTime >= 35) {
        this.lastKeystrokeTime = now;
        const pitchMod = 0.94 + Math.random() * 0.12;
        AudioSynthesizer.playMechanicalClick(pitchMod);
      }
    });

    const peekBtn = this.container.querySelector('.btn-peek-model');
    const peekContainer = this.container.querySelector('#peek-container') as HTMLElement | null;
    peekBtn?.addEventListener('click', () => {
      if (peekContainer) {
        peekContainer.style.display = 'block';
        setTimeout(() => {
          peekContainer.style.display = 'none';
        }, 2000);
      }
    });

    // Step 2 -> Step 3
    const evalBtn = this.container.querySelector('.btn-evaluate-type') as HTMLElement | null;
    if (textarea && evalBtn?.parentElement) {
      attachAutoEvaluate(textarea, {
        delayMs: 1500,
        // Stopping to think is not finishing: wait until most of the sentence is there
        minChars: Math.max(12, Math.round(item.masterSentence.length * 0.8)),
        barHost: evalBtn.parentElement,
        cancelLabel: t('common.cancel_auto_eval', undefined, 'Auto-evaluating... Tap to cancel'),
        onTrigger: () => evalBtn.click(),
      });
    }
    evalBtn?.addEventListener('click', () => {
      const currentVal = (this.container.querySelector('.copywork-input') as HTMLTextAreaElement | null)?.value ?? this.typedContent;
      this.typedContent = currentVal;
      if (currentVal.trim().length === 0) {
        AudioSynthesizer.play('alarm');
        const errEl = this.container.querySelector('.copywork-empty-error') as HTMLElement | null;
        if (errEl) {
          errEl.textContent = t('writing.empty_draft_error', undefined, 'Please type the sentence before evaluating.');
          errEl.style.display = 'block';
        }
        (this.container.querySelector('.copywork-input') as HTMLTextAreaElement | null)?.focus();
        return;
      }
      AudioSynthesizer.play('click');
      this.clearTimer();
      this.currentStep = 'diff';
      this.render();
      scrollPageTop();
    });

    // Step 3: SRS Rating buttons
    this.container.querySelectorAll('.btn-rate-srs').forEach(btn => {
      btn.addEventListener('click', () => {
        const ratingRaw = parseInt((btn as HTMLElement).dataset.rating || '3', 10);
        const rating: 'again' | 'good' = ratingRaw >= 3 ? 'good' : 'again';
        AudioSynthesizer.play('absorb');

        // Update SRS State
        const srsState = StorageManager.getCardState(item.id);
        const nextState = SRSEngine.rateCard(srsState, item.id, rating);
        StorageManager.setCardState(item.id, nextState);

        // Update Constellation Tree Mastery for Writing Branch
        if (rating === 'good') SkillTreeEngine.advanceBranchMastery('writing', this.activeLevel, 5);
        ProgressionEngine.recordActivity('copywork', 1);
        Drafts.clear(this.draftId());

        if (rating === 'again' && this.items.length > 1) this.items = SRSEngine.requeue(this.items, this.currentIndex);
        else if (rating === 'good') this.currentIndex++;
        const finished = this.currentIndex >= this.items.length;
        if (finished) {
          this.items = this.buildSession();
          this.currentIndex = 0;
        }
        this.currentStep = 'analyze';
        this.typedContent = '';
        this.render();
        scrollPageTop();
        if (finished) this.onBatchComplete?.();
      });
    });
  }

  private startTypingTimer(reset = true): void {
    this.clearTimer();
    if (reset) this.elapsedSeconds = 0;
    this.timerInterval = setInterval(() => {
      this.elapsedSeconds++;
      const timerEl = this.container.querySelector('#elapsed-timer');
      if (timerEl) {
        const s = String(this.elapsedSeconds % 60).padStart(2, '0');
        timerEl.textContent = `${Math.floor(this.elapsedSeconds / 60)}:${s}`;
      }
    }, 1000);
  }

  private clearTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  public teardown(): void {
    this.clearTimer();
    // Come back to an unfinished sentence where it was left
    if (this.currentStep === 'type' && this.typedContent.trim()) return;
    this.currentStep = 'analyze';
    this.typedContent = '';
  }
}
