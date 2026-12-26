import { Cefr } from '../core/cefr';
import { I18n, t } from '../core/i18n';
import { backStack } from '../core/back-stack';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { icon } from '../utils/icons';
import { LearnerGoal, StorageManager } from '../utils/storage';

const LEVELS: ReadonlyArray<{ level: Cefr; suggestedGoal: LearnerGoal; key: string; title: string; desc: string }> = [
  { level: 'A1', suggestedGoal: 'vocab', key: 'feel_a1', title: 'Starting from scratch', desc: 'I know a few words or greetings, not full sentences yet.' },
  { level: 'A2', suggestedGoal: 'vocab', key: 'feel_a2', title: 'Know basic words, struggle to connect them', desc: 'I follow very simple sentences, but making my own is slow.' },
  { level: 'B1', suggestedGoal: 'speaking', key: 'feel_b1', title: 'I read & listen okay, but freeze when speaking', desc: 'I get the main idea of videos or articles, yet words vanish when I talk.' },
  { level: 'B2', suggestedGoal: 'speaking', key: 'feel_b2', title: 'Can hold conversations, want to sound natural', desc: 'I get my point across, but I pause and search for words.' },
  { level: 'C1', suggestedGoal: 'reading_writing', key: 'feel_c1', title: 'Comfortable in most situations', desc: 'I want more exact words and the right tone.' },
];

const GOALS: ReadonlyArray<{ id: LearnerGoal; key: string; title: string; desc: string }> = [
  { id: 'speaking', key: 'goal_speaking', title: 'Speaking & pronunciation', desc: 'Short speaking tasks and sound practice.' },
  { id: 'listening', key: 'goal_listening', title: 'Listening', desc: 'Normal-speed conversations with questions.' },
  { id: 'vocab', key: 'goal_vocab', title: 'Useful words & phrases', desc: 'Words and phrases for every day.' },
  { id: 'reading_writing', key: 'goal_rw', title: 'Reading & work writing', desc: 'Articles, clear paragraphs and emails.' },
];

/**
 * First-run check-in: how much English the learner has, then what to practise first.
 * Nothing is chosen in advance on a first run. The name, language and daily pace live in Settings.
 */
export class OnboardingCheckin {
  private static activeInstance: OnboardingCheckin | null = null;

  private readonly page = document.createElement('div');
  private readonly opener = document.activeElement as HTMLElement | null;
  private step: 1 | 2 = 1;
  private shownAt = 0;
  private level: Cefr | null;
  private goals: LearnerGoal[];

  public static open(onDone: () => void = () => {}): void {
    this.close();
    this.activeInstance = new OnboardingCheckin(onDone);
  }

  public static close(): void {
    const active = this.activeInstance;
    if (!active) return;
    active.detach();
    active.opener?.focus();
  }

  private constructor(private readonly onDone: () => void) {
    const existing = StorageManager.getOnboardingProfile();
    this.level = existing ? StorageManager.getLearnerLevel() || null : null;
    this.goals = existing ? [...existing.goals] : [];

    this.page.className = 'first-run';
    this.page.setAttribute('role', 'dialog');
    this.page.setAttribute('aria-modal', 'true');
    document.addEventListener('keydown', this.onKey, true);
    document.body.appendChild(this.page);
    this.render(true);
  }

  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' && this.step === 2) {
      e.preventDefault();
      e.stopPropagation();
      this.back();
    } else if (e.key === 'Tab') {
      const buttons = Array.from(this.page.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      const at = document.activeElement;
      if (e.shiftKey ? at === first || !this.page.contains(at) : at === last || !this.page.contains(at)) {
        e.preventDefault();
        (e.shiftKey ? last : first)?.focus();
      }
    }
  };

  private detach(): void {
    backStack.remove('onboarding-checkin');
    document.removeEventListener('keydown', this.onKey, true);
    this.page.remove();
    OnboardingCheckin.activeInstance = null;
  }

  private back(): void {
    backStack.remove('onboarding-checkin');
    this.step = 1;
    this.render(true);
  }

  private option(attr: string, active: boolean, key: string, title: string, desc: string): string {
    return `
      <button type="button" class="first-run-option" ${attr} aria-pressed="${active}">
        <span class="first-run-option-text">
          <strong>${t(`onboard.${key}_title`, undefined, title)}</strong>
          <span>${t(`onboard.${key}_desc`, undefined, desc)}</span>
        </span>
        <span class="first-run-check" aria-hidden="true">${icon('check', 18)}</span>
      </button>`;
  }

  private render(newStep = false): void {
    if (newStep) this.shownAt = Date.now();
    const isLevel = this.step === 1;
    const scrollTop = newStep ? 0 : this.page.querySelector('.first-run-body')?.scrollTop ?? 0;
    const focusKey = !newStep && this.page.contains(document.activeElement)
      ? (document.activeElement as HTMLElement).dataset.goal
      : undefined;
    const isEn = I18n.getLocale() === 'en';

    this.page.setAttribute('aria-label', t('onboard.aria_label', undefined, 'Set up your practice'));
    this.page.innerHTML = `
      <div class="first-run-top">
        ${isLevel ? '<span></span>' : `<button type="button" class="first-run-icon onboard-back-btn" aria-label="${t('onboard.back', undefined, 'Back')}">${icon('chevronLeft', 22)}</button>`}
        <button type="button" class="first-run-lang onboard-lang-toggle-btn" aria-label="${t('onboard.lang_toggle_aria', undefined, 'Switch interface language')}">
          ${icon('globe', 16)}<span>${isEn ? 'Tiếng Việt' : 'English'}</span>
        </button>
      </div>
      <div class="first-run-body">
        <h1 tabindex="-1">${isLevel
          ? t('onboard.step2_title', undefined, 'Which one sounds like you?')
          : t('onboard.step3_title', undefined, 'What do you want to practise first?')}</h1>
        <p class="first-run-lead">${isLevel
          ? t('onboard.step2_subtitle', undefined, 'This is not a test. You can change it later.')
          : t('onboard.step3_subtitle', undefined, 'Choose 1 or 2. You can change them later.')}</p>
        <div class="first-run-options">
          ${isLevel
            ? LEVELS.map(o => this.option(`data-level="${o.level}"`, this.level === o.level, o.key, o.title, o.desc)).join('')
            : GOALS.map(o => this.option(`data-goal="${o.id}"`, this.goals.includes(o.id), o.key, o.title, o.desc)).join('')}
        </div>
      </div>
      ${isLevel ? '' : `
      <div class="first-run-actions">
        <button type="button" class="ui-primary-cta onboard-finish-btn" ${this.goals.length ? '' : 'disabled'}>${t('onboard.finish_btn', undefined, 'Start learning')}</button>
      </div>`}`;

    this.page.querySelector('.onboard-lang-toggle-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      I18n.toggleLocale();
      this.render();
    });
    this.page.querySelector('.onboard-back-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.back();
    });
    this.page.querySelectorAll<HTMLElement>('[data-level]').forEach(btn => btn.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.level = btn.dataset.level as Cefr;
      this.step = 2;
      backStack.push('onboarding-checkin', () => {
        this.back();
        return true;
      });
      this.render(true);
    }));
    this.page.querySelectorAll<HTMLElement>('[data-goal]').forEach(btn => btn.addEventListener('click', () => {
      // The second half of a double tap on a level must not choose a goal
      if (Date.now() - this.shownAt < 250) return;
      AudioSynthesizer.play('click');
      const goal = btn.dataset.goal as LearnerGoal;
      // A third choice replaces the older of the two
      this.goals = this.goals.includes(goal) ? this.goals.filter(g => g !== goal) : [...this.goals, goal].slice(-2);
      this.render();
    }));
    this.page.querySelector('.onboard-finish-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.finish();
    });

    const body = this.page.querySelector('.first-run-body');
    if (body) body.scrollTop = scrollTop;
    if (newStep) this.page.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
    else if (focusKey) this.page.querySelector<HTMLElement>(`[data-goal="${focusKey}"]`)?.focus({ preventScroll: true });
  }

  private finish(): void {
    const level = this.level ?? 'A1';
    const existing = StorageManager.getOnboardingProfile();
    StorageManager.setLearnerLevel(level);
    StorageManager.setOnboardingProfile({
      journey: existing?.journey ?? 'fresh',
      pace: existing?.pace ?? 'light',
      goals: this.goals.length ? this.goals : [LEVELS.find(o => o.level === level)?.suggestedGoal ?? 'vocab'],
      completedAt: Date.now(),
    });
    this.detach();
    window.dispatchEvent(new CustomEvent('learner-level-change'));
    this.opener?.focus();
    this.onDone();
  }
}
