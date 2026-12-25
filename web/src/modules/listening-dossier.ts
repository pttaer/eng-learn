import { revealAnswer } from '../core/preserve-scroll';
import { Cefr } from '../core/cefr';
import { defaultLevel, levelRowHtml, bindLevelChips } from '../core/level-filter';
import { AtomicCard } from '../core/atomic-card';
import { icon } from '../utils/icons';
import { stationLineHtml } from '../core/station-line';
import { SRSEngine } from '../core/srs-engine';
import { StorageManager } from '../utils/storage';
import { ProgressionEngine } from '../core/progression-engine';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { DialoguePlayer, DialogueTurn } from '../core/dialogue-player';
import listeningData from '../assets/data/listening.json';
import { getLocale, t } from '../core/i18n';
import { openBottomSheet } from '../core/mobile-ui-kit';
import { illustration } from '../utils/illustrations';
import { viLine } from '../core/beginner-help';

export type ListeningMode = 'passive' | 'cloze' | 'quiz';

export interface ListeningQuestion {
  q: string;
  options: string[];
  answer: number;
  why: string;
  whyVi: string;
}

export interface ClozeToken {
  type: 'text' | 'blank';
  text: string;
  cleanWord: string;
  trailingPunct?: string;
  gapIndex?: number;
}

export interface ListeningPassage {
  id: string;
  cefrLevel: Cefr;
  title: string;
  audioText: string;
  ipa: string;
  traps: string;
  clozeGaps?: string[];
  turns?: DialogueTurn[];
  questions?: ListeningQuestion[];
}

const SESSION_SIZE = 5;

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'in', 'on', 'at', 'to', 'of', 'for', 'is', 'am', 'are', 'was', 'were',
  'it', 'its', 'he', 'she', 'we', 'i', 'my', 'his', 'her', 'and', 'but', 'or', 'so', 'as',
  'by', 'do', 'does', 'did', 'if', 'be', 'been', 'being', 'this', 'that', 'these', 'those',
  'with', 'from', 'they', 'them', 'their', 'you', 'your', 'have', 'has', 'had', 'what',
  'who', 'whom', 'which', 'where', 'when', 'why', 'how', 'all', 'any', 'both', 'each',
  'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own',
  'same', 'than', 'too', 'very', 'can', 'will', 'just', 'should', 'now'
]);

const NUMBER_WORDS: Record<string, string> = Object.fromEntries([
  ...'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'
    .split(' ').map((word, i) => [String(i), word]),
  ...'thirty forty fifty sixty seventy eighty ninety'.split(' ').map((word, i) => [String((i + 3) * 10), word]),
]);

/** Compares words the way a listener would: "15" and "fifteen" are the same answer. */
export function cleanListeningWord(text: string): string {
  const word = text
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^a-z0-9']/g, '');
  return NUMBER_WORDS[word] ?? word;
}

/**
 * Extracts and tokenizes a passage into normal text and blanked cloze keywords.
 */
export function parseClozeTokens(audioText: string, explicitGaps?: string[]): { tokens: ClozeToken[]; totalGaps: number } {
  const rawWords = audioText.split(/\s+/).filter(Boolean);
  const explicitSet = explicitGaps && explicitGaps.length > 0
    ? new Set(explicitGaps.map(g => cleanListeningWord(g)))
    : null;

  const parsed = rawWords.map((raw) => {
    const clean = cleanListeningWord(raw);
    const m = raw.match(/([^a-zA-Z0-9']+)$/);
    const trailingPunct = m ? m[1] : '';
    return { raw, clean, trailingPunct };
  });

  const blankIndices = new Set<number>();

  if (explicitSet) {
    parsed.forEach((p, idx) => {
      if (explicitSet.has(p.clean)) {
        blankIndices.add(idx);
      }
    });
  } else {
    const candidates: number[] = [];
    parsed.forEach((p, idx) => {
      if (p.clean.length >= 3 && !STOP_WORDS.has(p.clean)) {
        candidates.push(idx);
      }
    });

    if (candidates.length === 0) {
      parsed.forEach((p, idx) => {
        if (p.clean.length >= 2) candidates.push(idx);
      });
    }

    const targetCount = Math.max(1, Math.min(5, Math.round(parsed.length * 0.25)));
    let lastChosen = -2;
    const step = Math.max(1, Math.floor(candidates.length / targetCount));

    for (let i = 0; i < candidates.length && blankIndices.size < targetCount; i += step) {
      const idx = candidates[i];
      if (idx - lastChosen >= 2) {
        blankIndices.add(idx);
        lastChosen = idx;
      }
    }
  }

  let gapCounter = 0;
  const tokens: ClozeToken[] = parsed.map((p, idx) => {
    if (blankIndices.has(idx)) {
      return {
        type: 'blank',
        text: p.raw,
        cleanWord: p.clean,
        trailingPunct: p.trailingPunct,
        gapIndex: gapCounter++
      };
    }
    return {
      type: 'text',
      text: p.raw,
      cleanWord: p.clean
    };
  });

  return { tokens, totalGaps: gapCounter };
}

export class ListeningDossier {
  private container: HTMLElement;
  private allPassages: ListeningPassage[] = [];
  private passages: ListeningPassage[] = [];
  private activeLevel: Cefr;
  private currentIndex: number = 0;
  private currentCardHandle: any = null;
  private currentMode: ListeningMode = 'quiz';
  private playbackSpeed: number = 1.0; // 0.8x, 1.0x, 1.2x
  private userGapInputs: Map<number, string> = new Map();
  private quizAnswers: Map<string, number> = new Map();
  private completedPassages: Set<string> = new Set();
  /** Each visit builds a new session, so passages due again come first. */
  private isStale: boolean = false;
  public onBatchComplete?: () => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'dossier-workspace dossier-listening interactive';
    this.allPassages = (listeningData as any).samplePassages || [];
    this.activeLevel = defaultLevel(this.allPassages, StorageManager.getSkillLevel('listening'));
    this.applyLevel();
    window.addEventListener('learner-level-change', () => {
      this.activeLevel = defaultLevel(this.allPassages, StorageManager.getSkillLevel('listening'));
      this.applyLevel();
      if (this.container.isConnected) this.render();
    });
    window.addEventListener('eng:locale-changed', () => {
      if (this.container.isConnected) this.render();
    });
  }

  private applyLevel(): void {
    DialoguePlayer.stop();
    // Conversations with questions come first; single sentences follow
    const atLevel = this.allPassages.filter(p => p.cefrLevel === this.activeLevel);
    const ordered = [...atLevel.filter(p => p.questions?.length), ...atLevel.filter(p => !p.questions?.length)];
    this.passages = SRSEngine.studyOrder(ordered as any[], StorageManager.loadState().cardStates).slice(0, SESSION_SIZE);
    this.currentIndex = 0;
    this.isStale = false;
    this.userGapInputs.clear();
  }

  /** Passages without questions fall back to free listening. */
  private get shownMode(): ListeningMode {
    const hasQuestions = Boolean(this.passages[this.currentIndex]?.questions?.length);
    return this.currentMode === 'quiz' && !hasQuestions ? 'passive' : this.currentMode;
  }

  private modeLabel(mode: ListeningMode): string {
    if (mode === 'quiz') return t('listening.quiz_mode');
    return mode === 'cloze' ? t('listening.cloze_transcription') : t('listening.passive_passages');
  }

  private playPassage(item: ListeningPassage, rate: number): void {
    if (item.turns?.length) {
      DialoguePlayer.play(item.turns, rate);
    } else {
      DialoguePlayer.stop();
      AudioSynthesizer.speak(item.audioText, rate);
    }
  }

  public setMode(mode: ListeningMode): void {
    this.currentMode = mode;
    this.userGapInputs.clear();
    this.render();
  }

  public getMode(): ListeningMode {
    return this.currentMode;
  }

  public setPlaybackSpeed(speed: number): void {
    this.playbackSpeed = speed;
    this.container.querySelectorAll('.btn-speed').forEach(btn => {
      const s = parseFloat((btn as HTMLElement).dataset.speed || '1.0');
      if (Math.abs(s - speed) < 0.01) {
        btn.classList.add('active-speed');
        btn.setAttribute('aria-pressed', 'true');
      } else {
        btn.classList.remove('active-speed');
        btn.setAttribute('aria-pressed', 'false');
      }
    });
  }

  public getPlaybackSpeed(): number {
    return this.playbackSpeed;
  }

  public getClozeTokens(item?: any): { tokens: ClozeToken[]; totalGaps: number } {
    const targetItem = item || this.passages[this.currentIndex];
    if (!targetItem) return { tokens: [], totalGaps: 0 };
    return parseClozeTokens(targetItem.audioText, targetItem.clozeGaps);
  }

  public getClozeInput(gapIndex: number): string {
    return this.userGapInputs.get(gapIndex) || '';
  }

  public setClozeInput(gapIndex: number, val: string): void {
    this.userGapInputs.set(gapIndex, val);
  }

  public evaluateClozeInput(gapIndex: number, userVal: string): boolean {
    const currentItem = this.passages[this.currentIndex];
    if (!currentItem) return false;
    const { tokens } = this.getClozeTokens(currentItem);
    const token = tokens.find(t => t.type === 'blank' && t.gapIndex === gapIndex);
    if (!token) return false;
    const cleanUser = cleanListeningWord(userVal);
    return cleanUser === token.cleanWord;
  }

  public getClozeScore(item?: any): { correct: number; total: number; percentage: number } {
    const targetItem = item || this.passages[this.currentIndex];
    if (!targetItem) return { correct: 0, total: 0, percentage: 100 };
    const { tokens, totalGaps } = this.getClozeTokens(targetItem);
    if (totalGaps === 0) return { correct: 0, total: 0, percentage: 100 };

    let correct = 0;
    tokens.forEach(t => {
      if (t.type === 'blank' && t.gapIndex !== undefined) {
        const userVal = this.userGapInputs.get(t.gapIndex) || '';
        const cleanUser = cleanListeningWord(userVal);
        if (cleanUser === t.cleanWord) {
          correct++;
        }
      }
    });

    const percentage = Math.round((correct / totalGaps) * 100);
    return { correct, total: totalGaps, percentage };
  }

  public render(): HTMLElement {
    if (this.isStale) this.applyLevel();
    this.container.innerHTML = `
      <!-- Acoustic Studio Hero Banner -->
      <div class="app-hero-banner listening-hero-banner" style="margin-bottom: var(--space-12, 12px);">
        <div class="app-hero-banner-content">
          <span class="telemetry-label" style="color: var(--accent-gold); font-size: var(--font-kicker); font-family: var(--font-mono); font-weight: 700;">
            ${t('listening.title')} · ${t('listening.active_transcription')}
          </span>
          <h2 style="margin: 0; font-size: var(--font-h3, 16px); font-weight: 700; color: var(--ink-primary); line-height: 1.3;">
            ${this.modeLabel(this.currentMode)}
          </h2>
          <div style="font-size: var(--font-kicker); color: var(--ink-secondary); display: flex; gap: 8px; flex-wrap: wrap;">
            <span>CEFR ${this.activeLevel}</span>
            <span>•</span>
            <span>${this.currentMode === 'cloze' ? t('listening.active_cloze') : this.currentMode === 'quiz' ? t('listening.quiz_status') : t('listening.three_pass_protocol')}</span>
          </div>
        </div>
        <div class="app-hero-banner-art">
          ${illustration('podcast-listener', { size: 'banner', ariaLabel: t('listening.title') })}
        </div>
      </div>

      <div class="dossier-control-bar">
        <div class="listening-header-row">
          <span class="telemetry-label">${t('listening.active_transcription')}</span>
          <div class="dossier-status-pill">
            <span class="telemetry-value">${this.currentMode === 'cloze' ? t('listening.active_cloze') : this.currentMode === 'quiz' ? t('listening.quiz_status') : t('listening.three_pass_protocol')}</span>
          </div>
        </div>
        <div class="listening-mode-cluster">
          <button type="button" class="ui-filter-pill btn-listen-mode-pill" aria-label="${t('listening.mode_cluster_aria', undefined, 'Listening Mode')}">
            <span class="practice-mode-name">${this.modeLabel(this.currentMode)}</span>
            <span class="practice-count"></span>
            ${icon('chevronDown', 16)}
          </button>
        </div>
        ${levelRowHtml(this.allPassages, this.activeLevel)}
      </div>
      <div class="dossier-card-slot"></div>
    `;

    this.bindEvents();
    this.renderCurrentCard();
    return this.container;
  }

  private bindEvents(): void {
    bindLevelChips(this.container, level => {
      this.activeLevel = level;
      this.applyLevel();
      this.render();
    });

    this.container.querySelector('.btn-listen-mode-pill')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      openBottomSheet({
        title: t('listening.mode_cluster_aria', undefined, 'Listening Mode'),
        items: [
          {
            id: 'quiz',
            label: t('listening.quiz_mode'),
            active: this.currentMode === 'quiz',
            onSelect: () => { if (this.currentMode !== 'quiz') this.setMode('quiz'); },
          },
          {
            id: 'passive',
            label: t('listening.passive_passages'),
            active: this.currentMode === 'passive',
            onSelect: () => { if (this.currentMode !== 'passive') this.setMode('passive'); },
          },
          {
            id: 'cloze',
            label: t('listening.cloze_transcription'),
            active: this.currentMode === 'cloze',
            onSelect: () => { if (this.currentMode !== 'cloze') this.setMode('cloze'); },
          },
        ],
      });
    });
  }

  private renderCurrentCard(): void {
    const slot = this.container.querySelector('.dossier-card-slot');
    if (!slot) return;
    slot.innerHTML = '';

    if (this.passages.length === 0) {
      slot.innerHTML = `
        <div class="empty-state-notice">
          <div class="app-illustration-wrap" style="margin-bottom: var(--space-12, 12px);">
            ${illustration('no-data', { size: 'empty', ariaLabel: t('reading.no_passages', undefined, 'No passages available for this level.') })}
          </div>
          <p>${t('reading.no_passages', undefined, 'No passages available for this level.')}</p>
        </div>
      `;
      return;
    }

    const item = this.passages[this.currentIndex];
    const srsState = StorageManager.getCardState(item.id);
    let statusBadge: 'NEW' | 'REVIEW' | 'MASTERED' = 'NEW';
    if (srsState) {
      statusBadge = srsState.repetitions >= 3 ? 'MASTERED' : 'REVIEW';
    }

    const mode = this.shownMode;
    const frontEl = mode === 'cloze'
      ? this.renderClozeFront(item)
      : mode === 'quiz'
        ? this.renderQuizFront(item)
        : this.renderPassiveFront(item);

    const backEl = this.renderBackContent(item);

    const cardHandle = AtomicCard.create({
      id: item.id,
      pillar: 'LISTEN',
      category: this.modeLabel(mode),
      indexStr: `${String(this.currentIndex + 1).padStart(2, '0')} / ${String(this.passages.length).padStart(2, '0')}`,
      statusBadge,
      hideFrontRating: true,
      plainFront: true,
      front: {
        customContent: frontEl,
        mainText: item.title
      },
      back: {
        customContent: backEl,
        mainText: item.audioText
      },
      audioText: item.audioText,
      onSpeak: () => this.playPassage(item, this.playbackSpeed),
      onRate: (rating) => {
        DialoguePlayer.stop();
        const nextState = SRSEngine.rateCard(srsState, item.id, rating);
        StorageManager.setCardState(item.id, nextState);
        ProgressionEngine.recordActivity('listening', 1);
        this.userGapInputs.clear();
        // Next time this passage comes up its questions are open again
        item.questions?.forEach((_, i) => this.quizAnswers.delete(`${item.id}:${i}`));
        this.completedPassages.delete(item.id);

        if (rating === 'again' && this.passages.length > 1) {
          this.passages = SRSEngine.requeue(this.passages, this.currentIndex);
        } else if (rating === 'good') {
          this.currentIndex += 1;
        }
        const finished = this.currentIndex >= this.passages.length;
        if (finished) this.applyLevel();
        this.renderCurrentCard();
        if (finished) this.onBatchComplete?.();
      }
    });

    this.currentCardHandle = cardHandle;
    slot.appendChild(cardHandle.element);
    frontEl.querySelector('.btn-show-answer')?.addEventListener('click', e => {
      e.stopPropagation();
      cardHandle.flip();
    });
    const count = this.container.querySelector('.practice-count');
    if (count) count.textContent = `${this.currentIndex + 1}/${this.passages.length}`;
  }

  private renderPassiveFront(item: ListeningPassage): HTMLElement {
    const frontEl = document.createElement('div');
    frontEl.className = 'listening-front';
    frontEl.innerHTML = `
      ${this.heroHtml(item)}
      <div class="practice-body">
        <h2 class="practice-question">${t('listening.transcribe_heading')}</h2>
        <textarea class="listening-transcribe-box practice-textarea" lang="en" aria-label="${t('listening.transcribe_aria', undefined, 'Transcribe spoken audio word-for-word')}" placeholder="${t('listening.transcribe_ph', undefined, 'Pass 2: Transcribe word-for-word here...')}" rows="6"></textarea>
        <p class="practice-note">${t('listening.flip_hint', undefined, 'Listen at least twice before flipping the card to reveal phonetic analysis.')}</p>
      </div>
      ${this.answerDockHtml()}
    `;
    this.bindPlayer(frontEl, item);

    return frontEl;
  }

  private renderQuizFront(item: ListeningPassage): HTMLElement {
    const questions = item.questions ?? [];
    const answerOf = (index: number) => this.quizAnswers.get(`${item.id}:${index}`);
    // Open on the first question still waiting for an answer
    let shown = Math.max(0, questions.findIndex((_, i) => answerOf(i) === undefined));
    const frontEl = document.createElement('div');
    frontEl.className = 'listening-front listening-quiz';
    frontEl.innerHTML = `
      ${this.heroHtml(item, stationLineHtml({
        labels: questions.map((_, i) => t('listening.question_n', { n: i + 1 })),
        current: shown,
        ariaLabel: t('listening.questions_aria'),
        interactive: true,
      }))}
      <div class="practice-body">
        <ol class="listening-quiz-list"></ol>
        <p class="listening-quiz-score" role="status"></p>
      </div>
      <div class="practice-dock">
        <button type="button" class="practice-btn-secondary card-gesture-note btn-show-answer" aria-expanded="false">${t('listening.show_transcript')}</button>
        <button type="button" class="practice-btn-primary btn-next-question"></button>
      </div>
    `;
    this.bindPlayer(frontEl, item);

    const scoreEl = frontEl.querySelector('.listening-quiz-score') as HTMLElement;
    const paintScore = () => {
      const answered = questions.filter((_, i) => answerOf(i) !== undefined).length;
      const correct = questions.filter((question, i) => answerOf(i) === question.answer).length;
      scoreEl.textContent = answered === questions.length
        ? t('listening.quiz_done', { correct, total: questions.length })
        : '';
    };

    const list = frontEl.querySelector('.listening-quiz-list') as HTMLElement;
    questions.forEach((question, index) => {
      const row = document.createElement('li');
      row.className = 'drill-item listening-quiz-item';
      row.innerHTML = `
        <p class="drill-prompt" id="lq-${item.id}-${index}">${this.escapeHTML(question.q)}${viLine(question.q, 'listening')}</p>
        <div class="drill-options" role="group" aria-labelledby="lq-${item.id}-${index}">
          ${question.options.map((option, i) => `<button type="button" class="drill-option" data-option="${i}"><span>${this.escapeHTML(option)}${viLine(option, 'listening')}</span></button>`).join('')}
        </div>
        <div class="drill-feedback" role="status" hidden></div>
      `;
      row.querySelector('.drill-prompt')?.classList.add('practice-question');
      const paint = () => {
        const chosen = answerOf(index);
        if (chosen === undefined) return;
        const right = chosen === question.answer;
        row.classList.add(right ? 'is-right' : 'is-wrong');
        row.querySelectorAll<HTMLButtonElement>('.drill-option').forEach((button, i) => {
          button.disabled = true;
          button.classList.toggle('is-selected', i === chosen);
        });
        const feedback = row.querySelector('.drill-feedback') as HTMLElement;
        feedback.hidden = false;
        feedback.innerHTML = `
          <strong>${right ? t('listening.quiz_right') : t('listening.quiz_wrong', { answer: this.escapeHTML(question.options[question.answer]) })}</strong>
          <span>${this.escapeHTML(getLocale() === 'vi' ? question.whyVi : question.why)}</span>
        `;
      };
      row.querySelectorAll<HTMLButtonElement>('.drill-option').forEach((button, i) => {
        button.addEventListener('click', e => {
          e.stopPropagation();
          this.quizAnswers.set(`${item.id}:${index}`, i);
          AudioSynthesizer.play(i === question.answer ? 'absorb' : 'click');
          paint();
          paintScore();
          revealAnswer(row.querySelector('.drill-feedback'));
        });
      });
      paint();
      list.appendChild(row);
    });
    paintScore();

    // One question at a time; the station line shows which are answered and jumps between them
    const nextBtn = frontEl.querySelector('.btn-next-question') as HTMLButtonElement;
    const showQuestion = (index: number) => {
      shown = index;
      Array.from(list.children).forEach((row, i) => { (row as HTMLElement).hidden = i !== index; });
      frontEl.querySelectorAll<HTMLElement>('.station').forEach((stop, i) => {
        stop.classList.toggle('is-active', i === index);
        stop.classList.toggle('is-done', i !== index && answerOf(i) !== undefined);
        if (i === index) stop.setAttribute('aria-current', 'step');
        else stop.removeAttribute('aria-current');
      });
      const last = index === questions.length - 1;
      frontEl.classList.toggle('is-last-question', last);
      nextBtn.innerHTML = `<span>${last ? t('listening.show_transcript') : t('listening.next_question', { n: index + 2 })}</span>${icon('arrowRight', 22)}`;
    };
    frontEl.querySelectorAll<HTMLElement>('.station').forEach((stop, i) => stop.addEventListener('click', e => {
      e.stopPropagation();
      AudioSynthesizer.play('click');
      showQuestion(i);
    }));
    nextBtn.addEventListener('click', e => {
      e.stopPropagation();
      if (shown === questions.length - 1) {
        this.currentCardHandle?.flip();
        return;
      }
      AudioSynthesizer.play('click');
      showQuestion(shown + 1);
    });
    showQuestion(shown);
    return frontEl;
  }

  /** Title and player on the line colour, shared by the three listening modes. */
  private heroHtml(item: ListeningPassage, extra = ''): string {
    return `
      <div class="practice-hero">
        <h2 class="practice-title" lang="en">${this.escapeHTML(item.title)}${viLine(item.title, 'listening')}</h2>
        <div class="practice-player">
          <button type="button" class="practice-play btn-play-audio" aria-label="${t('listening.play_normal')}">${icon('play', 30)}</button>
          <button type="button" class="practice-round btn-play-stop" aria-label="${t('listening.stop')}">${icon('stop', 20)}</button>
          <button type="button" class="practice-round btn-play-slow">${t('listening.play_slow')}</button>
        </div>
        ${extra}
      </div>
    `;
  }

  private answerDockHtml(): string {
    return `
      <div class="practice-dock">
        <button type="button" class="practice-btn-primary card-gesture-note btn-show-answer" aria-expanded="false"><span>${t('card.reveal', undefined, 'Show answer')}</span>${icon('arrowRight', 22)}</button>
      </div>
    `;
  }

  private bindPlayer(frontEl: HTMLElement, item: ListeningPassage): void {
    const bind = (selector: string, action: () => void) =>
      frontEl.querySelector(selector)?.addEventListener('click', e => {
        e.stopPropagation();
        action();
      });
    bind('.btn-play-audio', () => this.playPassage(item, this.currentMode === 'cloze' ? this.playbackSpeed : 1.0));
    bind('.btn-play-slow', () => this.playPassage(item, 0.8));
    bind('.btn-play-stop', () => {
      DialoguePlayer.stop();
      AudioSynthesizer.stopSpeech();
    });
  }

  private renderClozeFront(item: ListeningPassage): HTMLElement {
    const frontEl = document.createElement('div');
    frontEl.className = 'listening-front listening-cloze-console';

    const { tokens, totalGaps } = this.getClozeTokens(item);
    const score = this.getClozeScore(item);
    const isComplete = totalGaps > 0 && score.correct === totalGaps;

    frontEl.innerHTML = `
      <div class="practice-hero"><h2 class="practice-title" lang="en">${this.escapeHTML(item.title)}</h2></div>
      <div class="practice-body">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <div class="card-prompt-label">
          ${t('listening.cloze_title', undefined, 'CLOZE TRANSCRIPTION')} // CEFR ${item.cefrLevel}
        </div>
        <div class="cloze-progress-badge" style="font-family: var(--font-mono); font-size: var(--font-kicker);">
          ${t('listening.gaps_label', undefined, 'GAPS:')} <span class="cloze-correct-count" style="font-weight: 700; color: ${isComplete ? 'var(--good)' : 'var(--accent-gold)'};">${score.correct}</span> / <span class="cloze-total-count">${totalGaps}</span> (${score.percentage}%)
        </div>
      </div>

      <!-- Audio Player Strip with Speed Controls -->
      <div class="cloze-player-strip">
        <div style="display: flex; align-items: center; gap: 6px;">
          <button type="button" class="hud-btn btn-cloze-play" style="font-size: var(--font-kicker); padding: 8px 14px; min-height: 44px; border-radius: var(--radius-btn, 10px); display: inline-flex; align-items: center; font-weight: 700; background: var(--accent-gold); color: var(--bg-canvas); border: none;">
            ${t('listening.play_audio', undefined, '▶ Play Audio')}
          </button>
        </div>
        <div class="speed-control-group">
          <span style="font-family: var(--font-mono); font-size: var(--font-kicker); color: var(--ink-muted); margin-right: 4px;">${t('listening.speed_label', undefined, 'SPEED:')}</span>
          <button type="button" class="hud-btn btn-speed ${Math.abs(this.playbackSpeed - 0.8) < 0.01 ? 'active-speed' : ''}" data-speed="0.8" aria-pressed="${Math.abs(this.playbackSpeed - 0.8) < 0.01}">0.8x</button>
          <button type="button" class="hud-btn btn-speed ${Math.abs(this.playbackSpeed - 1.0) < 0.01 ? 'active-speed' : ''}" data-speed="1.0" aria-pressed="${Math.abs(this.playbackSpeed - 1.0) < 0.01}">1.0x</button>
          <button type="button" class="hud-btn btn-speed ${Math.abs(this.playbackSpeed - 1.2) < 0.01 ? 'active-speed' : ''}" data-speed="1.2" aria-pressed="${Math.abs(this.playbackSpeed - 1.2) < 0.01}">1.2x</button>
        </div>
      </div>

      <!-- Masked Transcript Sentence Container -->
      <div class="cloze-transcript-container">
        ${this.renderClozeSentenceHTML(tokens)}
      </div>

      <!-- Hint & Reset Controls -->
      <div style="display: flex; justify-content: space-between; align-items: center; font-family: var(--font-mono); font-size: var(--font-kicker); color: var(--ink-muted);">
        <div>
          ${t('listening.transcribe_missing', undefined, 'Listen closely & transcribe the missing phonetic words.')}
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <button type="button" class="hud-btn btn-cloze-hint" style="font-size: var(--font-kicker); padding: 8px 12px; min-height: 44px; border-radius: var(--radius-btn, 10px); display: inline-flex; align-items: center;">${icon('lightbulb', 11)} ${t('listening.hint_btn', undefined, 'Hint')}</button>
          <button type="button" class="hud-btn btn-cloze-reset" style="font-size: var(--font-kicker); padding: 8px 12px; min-height: 44px; border-radius: var(--radius-btn, 10px); display: inline-flex; align-items: center;">↺ ${t('listening.reset_btn', undefined, 'Reset')}</button>
        </div>
      </div>

      <!-- Completion Celebration Banner -->
      <div class="cloze-completion-banner" style="display: ${isComplete ? 'block' : 'none'};">
        ${t('listening.all_gaps_correct', undefined, '☆ ALL GAPS CORRECT (100% ACCURACY)! Press Space or Flip to review IPA & connected speech.')}
      </div>
      </div>
      ${this.answerDockHtml()}
    `;

    this.bindClozeEvents(frontEl, item, tokens);
    return frontEl;
  }

  private renderClozeSentenceHTML(tokens: ClozeToken[]): string {
    return tokens.map(token => {
      if (token.type === 'text') {
        return `<span class="cloze-text">${this.escapeHTML(token.text)}</span>`;
      }

      const idx = token.gapIndex ?? 0;
      const currentVal = this.userGapInputs.get(idx) || '';
      const cleanUser = cleanListeningWord(currentVal);

      let statusClass = '';
      if (cleanUser.length > 0) {
        if (cleanUser === token.cleanWord) {
          statusClass = 'is-correct';
        } else if (!token.cleanWord.startsWith(cleanUser) || cleanUser.length >= token.cleanWord.length) {
          statusClass = 'is-incorrect';
        }
      }

      const widthCh = Math.max(5, token.cleanWord.length + 1.5);
      const placeholder = '_'.repeat(Math.min(token.cleanWord.length, 8));

      return `<span class="cloze-gap-slot"><input type="text" class="cloze-gap-input ${statusClass}" data-gap-index="${idx}" data-answer="${token.cleanWord}" placeholder="${placeholder}" value="${this.escapeHTML(currentVal)}" aria-label="${t('listening.gap_aria', { n: idx + 1 })}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" style="width: ${widthCh}ch;" /><span class="cloze-punct">${this.escapeHTML(token.trailingPunct || '')}</span></span>`;
    }).join(' ');
  }

  private bindClozeEvents(frontEl: HTMLElement, item: ListeningPassage, tokens: ClozeToken[]): void {
    // 1. Play audio at active speed
    frontEl.querySelector('.btn-cloze-play')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.playPassage(item, this.playbackSpeed);
    });

    // 2. Playback speed selection
    frontEl.querySelectorAll('.btn-speed').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const speed = parseFloat((btn as HTMLElement).dataset.speed || '1.0');
        if (!isNaN(speed)) {
          this.setPlaybackSpeed(speed);
          AudioSynthesizer.play('click');
        }
      });
    });

    // 3. Real-time typing evaluation on cloze gap inputs
    const inputs = frontEl.querySelectorAll('.cloze-gap-input') as NodeListOf<HTMLInputElement>;
    inputs.forEach(input => {
      input.addEventListener('input', () => {
        const gapIdx = parseInt(input.dataset.gapIndex || '0', 10);
        const target = cleanListeningWord(input.dataset.answer || '');
        const userVal = input.value;
        this.userGapInputs.set(gapIdx, userVal);

        // Keystroke sound with slight pitch variance
        const pitchMod = 0.94 + Math.random() * 0.12;
        AudioSynthesizer.playMechanicalClick(pitchMod);

        const clean = cleanListeningWord(userVal);
        const wasCorrect = input.classList.contains('is-correct');

        if (clean.length === 0) {
          input.classList.remove('is-correct', 'is-incorrect');
        } else if (clean === target) {
          input.classList.remove('is-incorrect');
          input.classList.add('is-correct');
          if (!wasCorrect) {
            AudioSynthesizer.play('absorb');

            // Auto-advance focus to next incomplete gap
            for (const otherInput of Array.from(inputs)) {
              const otherIdx = parseInt(otherInput.dataset.gapIndex || '0', 10);
              const otherClean = cleanListeningWord(this.userGapInputs.get(otherIdx) || '');
              const otherTarget = cleanListeningWord(otherInput.dataset.answer || '');
              if (otherClean !== otherTarget) {
                otherInput.focus();
                break;
              }
            }
          }
        } else if (!target.startsWith(clean) || clean.length >= target.length) {
          input.classList.remove('is-correct');
          input.classList.add('is-incorrect');
        } else {
          input.classList.remove('is-correct', 'is-incorrect');
        }

        // Update score indicators
        const score = this.getClozeScore(item);
        const correctCountEl = frontEl.querySelector('.cloze-correct-count');
        const badgeEl = frontEl.querySelector('.cloze-progress-badge');
        const bannerEl = frontEl.querySelector('.cloze-completion-banner') as HTMLElement | null;

        if (correctCountEl) {
          correctCountEl.textContent = String(score.correct);
        }
        if (badgeEl) {
          badgeEl.innerHTML = `${t('listening.gaps_label', undefined, 'GAPS:')} <span class="cloze-correct-count" style="font-weight: 700; color: ${score.percentage === 100 ? 'var(--good)' : 'var(--accent-gold)'};">${score.correct}</span> / <span class="cloze-total-count">${score.total}</span> (${score.percentage}%)`;
        }

        if (score.percentage === 100 && score.total > 0) {
          if (!this.completedPassages.has(item.id)) {
            this.completedPassages.add(item.id);
            AudioSynthesizer.play('level-up');
            AudioSynthesizer.play('streak-chime');
          }
          if (bannerEl) {
            bannerEl.style.display = 'block';
          }
        } else if (bannerEl) {
          bannerEl.style.display = 'none';
        }
      });
    });

    // 4. Hint button: fills in the first letter of the first incomplete gap
    frontEl.querySelector('.btn-cloze-hint')?.addEventListener('click', (e) => {
      e.stopPropagation();
      for (const input of Array.from(inputs)) {
        const gapIdx = parseInt(input.dataset.gapIndex || '0', 10);
        const target = cleanListeningWord(input.dataset.answer || '');
        const currentClean = cleanListeningWord(this.userGapInputs.get(gapIdx) || '');
        if (currentClean !== target && target.length > 0) {
          const hint = target.slice(0, Math.min(2, target.length));
          input.value = hint;
          input.dispatchEvent(new Event('input'));
          input.focus();
          AudioSynthesizer.play('tick');
          break;
        }
      }
    });

    // 5. Reset button: clears inputs for current passage
    frontEl.querySelector('.btn-cloze-reset')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.userGapInputs.clear();
      inputs.forEach(input => {
        input.value = '';
        input.classList.remove('is-correct', 'is-incorrect');
      });
      AudioSynthesizer.play('click');
      const bannerEl = frontEl.querySelector('.cloze-completion-banner') as HTMLElement | null;
      if (bannerEl) bannerEl.style.display = 'none';
      const badgeEl = frontEl.querySelector('.cloze-progress-badge');
      if (badgeEl) {
        badgeEl.innerHTML = `${t('listening.gaps_label', undefined, 'GAPS:')} <span class="cloze-correct-count" style="font-weight: 700; color: var(--accent-gold);">0</span> / <span class="cloze-total-count">${tokens.filter(t => t.type === 'blank').length}</span> (0%)`;
      }
    });
  }

  private renderBackContent(item: ListeningPassage): HTMLElement {
    const backEl = document.createElement('div');
    backEl.className = 'listening-back';

    const transcriptHtml = this.shownMode === 'cloze'
      ? this.renderHighlightedTranscript(item)
      : item.turns?.length
        ? item.turns.map((turn, i, all) => `<span class="listening-turn">${turn.speaker === all[i - 1]?.speaker ? '' : `<strong>${this.escapeHTML(turn.speaker)}:</strong> `}${this.escapeHTML(turn.text)}</span>`).join('')
        : `"${this.escapeHTML(item.audioText)}"`;

    backEl.innerHTML = `
      <div class="card-prompt-label">${t('listening.pass3_title', undefined, 'Pass 3 · Phonetic Gap Analysis & Transcript')}</div>
      <div class="card-main-text" style="font-size: var(--font-body); font-weight: 600; line-height: 1.6; margin-bottom: 10px;">
        ${transcriptHtml}
      </div>
      ${viLine(item.audioText, 'listening')}
      <div class="card-ipa-text" style="font-size: var(--font-kicker); margin-bottom: 8px; background: var(--bg-surface-sunk); color: var(--accent-gold); border: 1px solid var(--border-subtle); border-radius: var(--radius-squircle-sm, 10px); padding: 6px 10px; font-family: var(--font-mono);">
        IPA: ${this.escapeHTML(item.ipa)}
      </div>
      <div style="font-family: var(--font-mono); font-size: var(--font-kicker); line-height: 1.4; border-top: 1px solid var(--border-hairline); padding-top: 6px;">
        <strong>${t('listening.connected_speech_label', undefined, 'CONNECTED SPEECH PHENOMENA:')}</strong><br />
        ${this.escapeHTML(item.traps)}
      </div>
    `;

    return backEl;
  }

  private renderHighlightedTranscript(item: ListeningPassage): string {
    const { tokens } = this.getClozeTokens(item);
    return `"${tokens.map(token => {
      if (token.type === 'blank') {
        return `<strong class="cloze-target-chip" style="color: var(--accent-gold); text-decoration: underline;">${this.escapeHTML(token.text)}</strong>`;
      }
      return this.escapeHTML(token.text);
    }).join(' ')}"`;
  }

  private escapeHTML(str: string): string {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  public handleGlobalKey(key: string): boolean {
    if (!this.currentCardHandle) return false;

    const active = document.activeElement;
    if (active && (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT')) {
      return false;
    }

    if (key === ' ' || key === 'Space') {
      this.currentCardHandle.flip();
      return true;
    }
    if (key === '1' || key === 'ArrowLeft') {
      this.currentCardHandle.rate('again');
      return true;
    }
    if (key === '2' || key === 'ArrowRight') {
      this.currentCardHandle.rate('good');
      return true;
    }
    return false;
  }

  public teardown(): void {
    DialoguePlayer.stop();
    this.currentCardHandle = null;
    this.userGapInputs.clear();
    this.isStale = true;
  }
}
