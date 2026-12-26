import { Cefr } from '../core/cefr';
import { defaultLevel, levelRowHtml, bindLevelChips } from '../core/level-filter';
import { AtomicCard } from '../core/atomic-card';
import { icon } from '../utils/icons';
import { SRSEngine } from '../core/srs-engine';
import { StorageManager } from '../utils/storage';
import { ProgressionEngine } from '../core/progression-engine';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { DialoguePlayer, DialogueTurn } from '../core/dialogue-player';
import listeningData from '../assets/data/listening.json';
import { getLocale, t } from '../core/i18n';
import { openBottomSheet } from '../core/mobile-ui-kit';
import { illustration } from '../utils/illustrations';
import { showFromTop } from '../utils/scroll-top';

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
  /** What the learner typed in "listen and write", shown next to the transcript */
  private dictations: Map<string, string> = new Map();
  private isPlaying: boolean = false;
  // Every start or stop bumps this, so the end of an older reading changes nothing
  private playRun: number = 0;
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
    this.stopAudio();
    // Conversations with questions come first; single sentences follow
    const atLevel = this.allPassages.filter(p => p.cefrLevel === this.activeLevel);
    const ordered = [...atLevel.filter(p => p.questions?.length), ...atLevel.filter(p => !p.questions?.length)];
    this.passages = SRSEngine.studyOrder(ordered as any[], StorageManager.loadState().cardStates).slice(0, SESSION_SIZE);
    this.currentIndex = 0;
    this.isStale = false;
    this.userGapInputs.clear();
  }

  /** Passages without questions are written down instead. */
  private get shownMode(): ListeningMode {
    const hasQuestions = Boolean(this.passages[this.currentIndex]?.questions?.length);
    return this.currentMode === 'quiz' && !hasQuestions ? 'passive' : this.currentMode;
  }

  private modeLabel(mode: ListeningMode): string {
    if (mode === 'quiz') return t('listening.quiz_mode');
    return mode === 'cloze' ? t('listening.cloze_transcription') : t('listening.passive_passages');
  }

  private playPassage(item: ListeningPassage): void {
    this.stopAudio();
    const run = this.playRun;
    const onEnd = () => {
      if (run === this.playRun) this.setPlaying(false);
    };
    this.setPlaying(true);
    if (item.turns?.length) {
      DialoguePlayer.play(item.turns, this.playbackSpeed, onEnd);
    } else {
      AudioSynthesizer.speak(item.audioText, { rate: this.playbackSpeed, onEnd, onError: onEnd });
    }
  }

  private stopAudio(): void {
    this.playRun += 1;
    DialoguePlayer.stop();
    this.setPlaying(false);
  }

  private setPlaying(playing: boolean): void {
    this.isPlaying = playing;
    const button = this.container.querySelector('.btn-play-audio');
    if (button) button.innerHTML = this.playLabel();
  }

  private playLabel(): string {
    return this.isPlaying
      ? `${icon('stop', 18)}<span>${t('listening.stop')}</span>`
      : `${icon('play', 18)}<span>${t('listening.play_audio')}</span>`;
  }

  public setMode(mode: ListeningMode): void {
    this.stopAudio();
    this.currentMode = mode;
    this.userGapInputs.clear();
    this.render();
  }

  public getMode(): ListeningMode {
    return this.currentMode;
  }

  public setPlaybackSpeed(speed: number): void {
    this.playbackSpeed = speed;
    const button = this.container.querySelector('.btn-listen-speed');
    if (button) {
      button.textContent = `${speed}x`;
      button.setAttribute('aria-label', `${t('listening.speed_label')}: ${speed}x`);
    }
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
      <div class="dossier-control-bar">
        <div class="listening-mode-cluster">
          <button type="button" class="ui-filter-pill btn-listen-mode-pill" aria-haspopup="dialog"></button>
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

    const mode = this.shownMode;
    const modePill = this.container.querySelector('.btn-listen-mode-pill');
    if (modePill) {
      modePill.textContent = `${this.modeLabel(mode)} ▾`;
      modePill.setAttribute('aria-label', `${t('listening.mode_cluster_aria')}: ${this.modeLabel(mode)}`);
    }
    const frontEl = mode === 'cloze'
      ? this.renderClozeFront(item)
      : mode === 'quiz'
        ? this.renderQuizFront(item)
        : this.renderPassiveFront(item);

    // Only the button turns the card: a stray tap must not give the answer away
    frontEl.addEventListener('click', e => e.stopPropagation());

    const askEl = document.createElement('div');
    askEl.innerHTML = `<div class="card-main-text">${this.escapeHTML(item.title)}</div>`;
    // Registered before the card's own listener, so a tap on the title does not turn the card either
    askEl.addEventListener('click', e => e.stopImmediatePropagation());

    const backEl = this.renderBackContent(item);

    const cardHandle = AtomicCard.create({
      id: item.id,
      position: { current: this.currentIndex + 1, total: this.passages.length },
      front: {
        ask: askEl,
        customContent: frontEl,
        mainText: item.title
      },
      back: {
        customContent: backEl
      },
      audioText: item.audioText,
      onSpeak: () => this.playPassage(item),
      onFlip: (flipped) => {
        if (flipped) showFromTop(this.container);
      },
      onRate: (rating) => {
        this.stopAudio();
        this.dictations.delete(item.id);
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
        showFromTop(this.container);
        if (finished) this.onBatchComplete?.();
      }
    });

    if (mode === 'quiz') {
      const reveal = cardHandle.element.querySelector('.card-reveal-btn');
      if (reveal) reveal.textContent = t('listening.show_transcript');
    }

    this.currentCardHandle = cardHandle;
    slot.appendChild(cardHandle.element);
  }

  /** The one sound control of every mode: play or stop, and how fast. */
  private renderPlayer(item: ListeningPassage): HTMLElement {
    const player = document.createElement('div');
    player.className = 'listening-player';
    player.innerHTML = `
      <button type="button" class="ui-primary-cta btn-play-audio">${this.playLabel()}</button>
      <button type="button" class="ui-filter-pill btn-listen-speed" aria-haspopup="dialog" aria-label="${t('listening.speed_label')}: ${this.playbackSpeed}x">${this.playbackSpeed}x</button>
    `;
    player.querySelector('.btn-play-audio')?.addEventListener('click', () => {
      this.isPlaying ? this.stopAudio() : this.playPassage(item);
    });
    player.querySelector('.btn-listen-speed')?.addEventListener('click', () => {
      const speeds: [number, string][] = [
        [0.8, t('listening.speed_slow')],
        [1.0, t('listening.speed_normal')],
        [1.2, t('listening.speed_fast')],
      ];
      openBottomSheet({
        title: t('listening.speed_label'),
        items: speeds.map(([speed, label]) => ({
          id: `speed-${speed}`,
          label: `${label} (${speed}x)`,
          active: this.playbackSpeed === speed,
          onSelect: () => {
            this.setPlaybackSpeed(speed);
            if (this.isPlaying) this.playPassage(item);
          },
        })),
      });
    });
    return player;
  }

  private renderPassiveFront(item: ListeningPassage): HTMLElement {
    const frontEl = document.createElement('div');
    frontEl.className = 'listening-front';
    const box = document.createElement('textarea');
    box.className = 'listening-transcribe-box';
    box.rows = 4;
    box.setAttribute('aria-label', t('listening.transcribe_aria'));
    box.placeholder = t('listening.transcribe_ph');
    box.value = this.dictations.get(item.id) ?? '';
    box.addEventListener('input', () => {
      this.dictations.set(item.id, box.value);
      this.paintDictation(item);
    });
    frontEl.append(this.renderPlayer(item), box);
    return frontEl;
  }

  private paintDictation(item: ListeningPassage): void {
    const yours = this.container.querySelector<HTMLElement>('.listening-yours');
    if (!yours) return;
    const text = this.dictations.get(item.id)?.trim() ?? '';
    yours.hidden = !text;
    yours.querySelector('p')!.textContent = text;
  }

  private renderQuizFront(item: ListeningPassage): HTMLElement {
    const questions = item.questions ?? [];
    const frontEl = document.createElement('div');
    frontEl.className = 'listening-front listening-quiz';
    const slot = document.createElement('div');
    const scoreEl = document.createElement('p');
    scoreEl.className = 'listening-quiz-score';
    scoreEl.setAttribute('role', 'status');
    frontEl.append(this.renderPlayer(item), slot, scoreEl);

    const answerOf = (index: number) => this.quizAnswers.get(`${item.id}:${index}`);

    // One question at a time, so the player, the question and its answer share one screen
    const show = (index: number): void => {
      const question = questions[index];
      const isLast = index === questions.length - 1;
      const row = document.createElement('div');
      row.className = 'drill-item listening-quiz-item';
      row.innerHTML = `
        <p class="drill-prompt" id="lq-${item.id}-${index}" tabindex="-1">${this.escapeHTML(question.q)}</p>
        <div class="drill-options" role="group" aria-labelledby="lq-${item.id}-${index}">
          ${question.options.map(option => `<button type="button" class="drill-option">${this.escapeHTML(option)}</button>`).join('')}
        </div>
        <div class="drill-feedback" role="status" hidden></div>
        <button type="button" class="ui-primary-cta btn-quiz-next" hidden>${t('listening.next_question')}</button>
      `;
      const next = row.querySelector('.btn-quiz-next') as HTMLButtonElement;
      const options = row.querySelectorAll<HTMLButtonElement>('.drill-option');
      const paint = () => {
        const chosen = answerOf(index);
        if (chosen === undefined) return;
        const right = chosen === question.answer;
        row.classList.add(right ? 'is-right' : 'is-wrong');
        options.forEach((button, i) => {
          button.disabled = true;
          button.classList.toggle('is-selected', i === chosen);
        });
        const feedback = row.querySelector('.drill-feedback') as HTMLElement;
        feedback.hidden = false;
        feedback.innerHTML = `
          <strong>${right ? t('listening.quiz_right') : t('listening.quiz_wrong', { answer: this.escapeHTML(question.options[question.answer]) })}</strong>
          <span>${this.escapeHTML(getLocale() === 'vi' ? question.whyVi : question.why)}</span>
        `;
        next.hidden = isLast;
        if (isLast) {
          const correct = questions.filter((q, i) => answerOf(i) === q.answer).length;
          scoreEl.textContent = t('listening.quiz_done', { correct, total: questions.length });
          frontEl.classList.add('is-done');
        }
      };
      options.forEach((button, i) => {
        button.addEventListener('click', () => {
          this.quizAnswers.set(`${item.id}:${index}`, i);
          AudioSynthesizer.play(i === question.answer ? 'absorb' : 'click');
          paint();
          // The answer and the next step open below the options, often under the edge of a small screen
          const nextStep = isLast ? frontEl.closest('.card-face')?.querySelector('.card-bottom-dock') : next;
          nextStep?.scrollIntoView({ block: 'nearest' });
        });
      });
      next.addEventListener('click', () => {
        show(index + 1);
        showFromTop(frontEl);
        slot.querySelector<HTMLElement>('.drill-prompt')?.focus({ preventScroll: true });
      });
      paint();
      slot.replaceChildren(row);
    };
    const open = questions.findIndex((_, i) => answerOf(i) === undefined);
    show(open < 0 ? questions.length - 1 : open);
    return frontEl;
  }

  private renderClozeFront(item: ListeningPassage): HTMLElement {
    const frontEl = document.createElement('div');
    frontEl.className = 'listening-front listening-cloze-console';

    const { tokens, totalGaps } = this.getClozeTokens(item);
    const isComplete = totalGaps > 0 && this.getClozeScore(item).correct === totalGaps;

    frontEl.innerHTML = `
      <div class="cloze-transcript-container">
        ${this.renderByTurn(item, tokens, part => this.renderClozeSentenceHTML(part))}
      </div>
      <p class="cloze-completion-banner" role="status">${isComplete ? t('listening.all_gaps_correct') : ''}</p>
      <div class="listening-cloze-tools">
        <button type="button" class="hud-btn btn-cloze-hint">${icon('lightbulb', 16)} ${t('listening.hint_btn')}</button>
        <button type="button" class="hud-btn btn-cloze-reset" ${this.userGapInputs.size ? '' : 'hidden'}>${t('listening.reset_btn')}</button>
      </div>
    `;
    frontEl.prepend(this.renderPlayer(item));

    this.bindClozeEvents(frontEl, item);
    return frontEl;
  }

  /** Splits the words at each turn, so the learner sees who says what. */
  private renderByTurn(item: ListeningPassage, tokens: ClozeToken[], render: (part: ClozeToken[]) => string): string {
    if (!item.turns?.length) return render(tokens);
    let start = 0;
    return item.turns.map((turn, i, all) => {
      const part = tokens.slice(start, start += turn.text.split(/\s+/).filter(Boolean).length);
      return this.turnHTML(turn, all[i - 1], render(part));
    }).join('');
  }

  private turnHTML(turn: DialogueTurn, previous: DialogueTurn | undefined, html: string): string {
    const speaker = turn.speaker === previous?.speaker ? '' : `<strong>${this.escapeHTML(turn.speaker)}:</strong> `;
    return `<span class="listening-turn">${speaker}${html}</span>`;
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

  private bindClozeEvents(frontEl: HTMLElement, item: ListeningPassage): void {
    const bannerEl = frontEl.querySelector('.cloze-completion-banner') as HTMLElement;
    const resetBtn = frontEl.querySelector('.btn-cloze-reset') as HTMLElement;

    // Real-time typing evaluation on cloze gap inputs
    const inputs = frontEl.querySelectorAll('.cloze-gap-input') as NodeListOf<HTMLInputElement>;
    inputs.forEach(input => {
      input.addEventListener('input', () => {
        const gapIdx = parseInt(input.dataset.gapIndex || '0', 10);
        const target = cleanListeningWord(input.dataset.answer || '');
        const userVal = input.value;
        this.userGapInputs.set(gapIdx, userVal);
        resetBtn.hidden = false;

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

        const score = this.getClozeScore(item);
        const allCorrect = score.total > 0 && score.correct === score.total;
        if (allCorrect && !this.completedPassages.has(item.id)) {
          this.completedPassages.add(item.id);
          AudioSynthesizer.play('level-up');
          AudioSynthesizer.play('streak-chime');
        }
        bannerEl.textContent = allCorrect ? t('listening.all_gaps_correct') : '';
      });
    });

    // Hint button: fills in the first letter of the first incomplete gap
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

    // Reset button: clears inputs for current passage
    resetBtn.addEventListener('click', () => {
      this.userGapInputs.clear();
      inputs.forEach(input => {
        input.value = '';
        input.classList.remove('is-correct', 'is-incorrect');
      });
      AudioSynthesizer.play('click');
      bannerEl.textContent = '';
      resetBtn.hidden = true;
    });
  }

  private renderBackContent(item: ListeningPassage): HTMLElement {
    const backEl = document.createElement('div');
    backEl.className = 'listening-back';

    const transcriptHtml = this.shownMode === 'cloze'
      ? this.renderByTurn(item, this.getClozeTokens(item).tokens, part => this.renderHighlighted(part))
      : item.turns?.length
        ? item.turns.map((turn, i, all) => this.turnHTML(turn, all[i - 1], this.escapeHTML(turn.text))).join('')
        : this.escapeHTML(item.audioText);

    const yours = this.dictations.get(item.id)?.trim() ?? '';
    backEl.innerHTML = `
      <div class="listening-transcript">${transcriptHtml}</div>
      <div class="listening-yours" ${this.shownMode === 'passive' && yours ? '' : 'hidden'}>
        <strong>${t('listening.your_input')}</strong>
        <p>${this.escapeHTML(yours)}</p>
      </div>
      <details class="listening-sounds">
        <summary>${t('listening.connected_speech_label')}</summary>
        <p>${this.escapeHTML(item.traps)}</p>
        <p>${this.escapeHTML(item.ipa)}</p>
      </details>
    `;
    // Opening the notes must not turn the card back
    backEl.querySelector('.listening-sounds')?.addEventListener('click', e => e.stopPropagation());

    return backEl;
  }

  private renderHighlighted(tokens: ClozeToken[]): string {
    return tokens.map(token => token.type === 'blank'
      ? `<strong class="cloze-target-chip">${this.escapeHTML(token.text)}</strong>`
      : this.escapeHTML(token.text)).join(' ');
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
    this.stopAudio();
    this.currentCardHandle = null;
    this.userGapInputs.clear();
    this.isStale = true;
  }
}
