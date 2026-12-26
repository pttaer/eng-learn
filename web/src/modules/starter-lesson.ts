import { AudioSynthesizer } from '../core/audio-synthesizer';
import { backStack } from '../core/back-stack';
import type { Cefr } from '../core/cefr';
import { ChoiceItem, isItemCorrect, speakText } from '../core/exercise-engine';
import { renderGuideScreen } from '../core/guide-screen';
import { getLocale, t } from '../core/i18n';
import { ProgressionEngine } from '../core/progression-engine';
import { recordCompletedSession } from '../core/progressive-guide';
import { PROMPT_VI, sentenceFrom, starterItems } from '../core/starter-set';
import { escapeHtml } from '../utils/html';
import { icon } from '../utils/icons';
import { scoreMood } from '../utils/owl';
import type { LearnerGoal } from '../utils/storage';

export interface StarterOptions {
  level: Cefr;
  goal: LearnerGoal;
  /** Leaving early or finishing: the learner is back on Today. */
  onClose: () => void;
  /** The learner finished and wants a look around the app. */
  onTour: () => void;
}

/** The first lesson: five tap-to-choose questions right after the check-in. No timer, typing or microphone. */
const PENDING_KEY = 'eng_starter_pending';

export class StarterLesson {
  private static active: StarterLesson | null = null;

  private readonly page = document.createElement('div');
  private readonly items: ChoiceItem[];
  private index = 0;
  private picked: number | null = null;
  /** The learner asked to read a listening question, on a muted phone for example. */
  private textShown = false;
  private shownAt = 0;
  private correct = 0;
  /** The longest whole sentence among the right answers; shown at the end. */
  private sentence: string | null = null;

  public static open(options: StarterOptions): void {
    this.close();
    const lesson = new StarterLesson(options);
    if (!lesson.items.length) return options.onClose();
    this.active = lesson;
    lesson.show();
  }

  /** True when the app was closed in the middle of the lesson, so it can start again next time. */
  public static isPending(): boolean {
    return localStorage.getItem(PENDING_KEY) === 'true';
  }

  public static close(): void {
    this.active?.detach();
  }

  private constructor(private readonly options: StarterOptions) {
    this.items = starterItems(options.level, options.goal);
    this.page.className = 'first-run starter-lesson';
    this.page.setAttribute('role', 'dialog');
    this.page.setAttribute('aria-modal', 'true');
  }

  private show(): void {
    this.page.setAttribute('aria-label', t('starter.aria', undefined, 'Your first lesson'));
    this.page.addEventListener('click', this.onClick);
    document.addEventListener('keydown', this.onKey, true);
    document.body.appendChild(this.page);
    localStorage.setItem(PENDING_KEY, 'true');
    backStack.push('starter-lesson', () => {
      this.leave();
      return true;
    });
    this.nextQuestion();
  }

  private detach(): void {
    AudioSynthesizer.stopSpeech();
    localStorage.removeItem(PENDING_KEY);
    backStack.remove('starter-lesson');
    document.removeEventListener('keydown', this.onKey, true);
    this.page.remove();
    StarterLesson.active = null;
  }

  private leave(): void {
    this.detach();
    this.options.onClose();
  }

  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.preventDefault();
      this.leave();
    } else if (e.key === 'Tab') {
      const buttons = Array.from(this.page.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
      e.preventDefault();
      buttons[e.shiftKey ? (at <= 0 ? buttons.length - 1 : at - 1) : (at + 1) % buttons.length]?.focus();
    }
    e.stopPropagation();
  };

  private readonly onClick = (e: Event): void => {
    const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-do]');
    if (!button || button.disabled) return;
    const item = this.items[this.index];
    switch (button.dataset.do) {
      case 'leave':
        AudioSynthesizer.play('click');
        this.leave();
        break;
      case 'play':
        this.play(item);
        break;
      case 'text':
        this.textShown = true;
        this.render();
        this.page.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
        break;
      case 'pick':
        // The second half of a double tap on Next must not answer the new question
        if (Date.now() - this.shownAt < 250) break;
        this.pick(item, Number(button.dataset.value));
        break;
      case 'next':
        AudioSynthesizer.play('click');
        this.index++;
        if (this.index < this.items.length) this.nextQuestion();
        else this.finish();
        break;
    }
  };

  private play(item: ChoiceItem): void {
    AudioSynthesizer.stopSpeech();
    if (item.speak) speakText(item.speak, item.accent);
  }

  private nextQuestion(): void {
    this.picked = null;
    this.textShown = false;
    this.shownAt = Date.now();
    this.render();
    this.page.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    this.play(this.items[this.index]);
  }

  private pick(item: ChoiceItem, value: number): void {
    if (this.picked !== null) return;
    AudioSynthesizer.stopSpeech();
    this.picked = value;
    const right = isItemCorrect(item, value);
    AudioSynthesizer.play(right ? 'chime' : 'alarm');
    if (right) {
      this.correct++;
      const said = sentenceFrom(item);
      if (said && said.length > (this.sentence?.length ?? 0)) this.sentence = said;
    }
    this.render();
    this.page.querySelector<HTMLElement>('[data-do="next"]')?.focus({ preventScroll: true });
    this.page.querySelector('.starter-feedback')?.scrollIntoView({ block: 'nearest' });
  }

  private render(): void {
    const item = this.items[this.index];
    const vi = getLocale() === 'vi';
    const answered = this.picked !== null;
    const right = answered && isItemCorrect(item, this.picked);
    const task = item.speak ? t('starter.task_listen', undefined, 'Listen, then choose')
      : item.prompt.includes('___') ? t('starter.task_gap', undefined, 'Choose the missing word')
      : t('starter.task_choose', undefined, 'Choose the right answer');
    const help = vi ? PROMPT_VI[item.id] : undefined;
    const why = vi && item.whyVi ? item.whyVi : item.why;

    this.page.innerHTML = `
      <div class="first-run-top">
        <div class="starter-steps" role="img" aria-label="${t('starter.progress', { n: this.index + 1, total: this.items.length }, `Question ${this.index + 1} of ${this.items.length}`)}">
          ${this.items.map((_, i) => `<i class="${i < this.index || (i === this.index && answered) ? 'is-done' : i === this.index ? 'is-now' : ''}"></i>`).join('')}
        </div>
        <button type="button" class="first-run-icon" data-do="leave" aria-label="${t('starter.leave', undefined, 'Leave this lesson')}">${icon('x', 20)}</button>
      </div>
      <div class="first-run-body">
        <p class="starter-task">${task}</p>
        ${item.speak ? `<button type="button" class="starter-play" data-do="play">${icon('volume', 24)}<span>${t('starter.play', undefined, 'Listen again')}</span></button>
        ${answered ? '' : this.textShown ? `<p class="starter-heard" lang="en">“${escapeHtml(item.speak)}”</p>` : `<button type="button" class="starter-text-btn" data-do="text">${t('starter.show_text', undefined, 'Can’t hear it? Read it')}</button>`}` : ''}
        <h1 tabindex="-1" lang="en">${escapeHtml(item.prompt).replace('___', '<span class="starter-gap" aria-label="…"></span>')}</h1>
        ${help ? `<p class="first-run-lead">${escapeHtml(help)}</p>` : ''}
        <div class="first-run-options" lang="en">
          ${item.options.map((option, i) => {
            const state = !answered ? '' : i === item.answer ? 'is-right' : i === this.picked ? 'is-wrong' : 'is-rest';
            return `
          <button type="button" class="first-run-option ${state}" data-do="pick" data-value="${i}" ${answered ? 'disabled' : ''}>
            <span class="first-run-option-text"><strong>${escapeHtml(option)}</strong></span>
            ${state === 'is-right' ? icon('check', 20) : state === 'is-wrong' ? icon('x', 20) : ''}
          </button>`;
          }).join('')}
        </div>
        <div class="starter-feedback" aria-live="polite">
          ${answered ? `
          <strong class="${right ? 'is-right' : 'is-wrong'}">${right ? t('starter.right', undefined, 'That is right') : t('starter.wrong', undefined, 'Not this one')}</strong>
          ${item.speak ? `<p lang="en">“${escapeHtml(item.speak)}”</p>` : ''}
          <p>${escapeHtml(why)}</p>` : ''}
        </div>
      </div>
      ${answered ? `
      <div class="first-run-actions">
        <button type="button" class="ui-primary-cta" data-do="next">${this.index < this.items.length - 1 ? t('common.next', undefined, 'Next') : t('starter.see_result', undefined, 'See my result')}</button>
      </div>` : ''}`;
  }

  private finish(): void {
    const total = this.items.length;
    ProgressionEngine.recordActivity('drill', 1);
    if (this.correct > 0) ProgressionEngine.addXP(this.correct * 5);
    recordCompletedSession();
    this.detach();
    AudioSynthesizer.play('celebration');

    const score = t('starter.done_body', { n: this.correct, total }, `${this.correct} of ${total} correct.`);
    const hard = this.options.level === 'A1'
      ? t('starter.done_first_steps', undefined, 'Mistakes are normal when you are starting.')
      : t('starter.done_too_hard', undefined, 'If it felt hard, you can pick an easier level in Settings.');
    let tour = false;
    document.body.appendChild(renderGuideScreen({
      title: t('starter.done_title', undefined, 'First lesson done'),
      body: this.correct * 2 < total ? `${score} ${hard}` : score,
      extraHtml: this.sentence ? `
        <div class="starter-sentence">
          <span>${t('starter.sentence_label', undefined, 'A sentence you can use today')}</span>
          <strong lang="en">${escapeHtml(this.sentence)}</strong>
        </div>` : '',
      mood: scoreMood(Math.max(60, (this.correct / total) * 100)),
      okLabel: t('starter.keep_going', undefined, 'Keep learning'),
      laterLabel: t('starter.look_around', undefined, 'Look around the app'),
      onLater: () => { tour = true; },
      onClose: () => {
        // onLater runs after onClose, so wait for it before choosing where to go
        setTimeout(() => (tour ? this.options.onTour() : this.options.onClose()), 0);
      },
    }));
  }
}
