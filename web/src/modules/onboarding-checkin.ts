import { Cefr, CEFR_ORDER } from '../core/cefr';
import { I18n, Locale, t } from '../core/i18n';
import { backStack } from '../core/back-stack';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { icon } from '../utils/icons';
import { illustration } from '../utils/illustrations';
import {
  LearnerGoal,
  LearnerJourney,
  LearnerPace,
  OnboardingProfile,
  StorageManager,
} from '../utils/storage';

interface JourneyOption {
  id: LearnerJourney;
  pace: LearnerPace;
  titleKey: string;
  titleFallback: string;
  descKey: string;
  descFallback: string;
}

interface LevelFeelOption {
  level: Cefr;
  suggestedGoal: LearnerGoal;
  titleKey: string;
  titleFallback: string;
  descKey: string;
  descFallback: string;
}

interface GoalOption {
  id: LearnerGoal;
  titleKey: string;
  titleFallback: string;
  descKey: string;
  descFallback: string;
}

const JOURNEY_OPTIONS: readonly JourneyOption[] = [
  {
    id: 'fresh',
    pace: 'light',
    titleKey: 'onboard.journey_fresh_title',
    titleFallback: 'Just starting out',
    descKey: 'onboard.journey_fresh_desc',
    descFallback: 'Gentle 5–10 min/day pace with easy wins first.',
  },
  {
    id: 'restarting',
    pace: 'light',
    titleKey: 'onboard.journey_restart_title',
    titleFallback: 'Started & stopped a few times',
    descKey: 'onboard.journey_restart_desc',
    descFallback: 'No guilt. Short daily sessions to rebuild momentum.',
  },
  {
    id: 'stuck',
    pace: 'steady',
    titleKey: 'onboard.journey_stuck_title',
    titleFallback: 'Studied for years, still feel stuck',
    descKey: 'onboard.journey_stuck_desc',
    descFallback: 'Skip tedious basics and target real-world gaps.',
  },
  {
    id: 'steady',
    pace: 'focused',
    titleKey: 'onboard.journey_steady_title',
    titleFallback: 'Learning steadily, ready to level up',
    descKey: 'onboard.journey_steady_desc',
    descFallback: 'Richer practice sets to sharpen fluency and precision.',
  },
];

const LEVEL_FEEL_OPTIONS: readonly LevelFeelOption[] = [
  {
    level: 'A1',
    suggestedGoal: 'vocab',
    titleKey: 'onboard.feel_a1_title',
    titleFallback: 'Starting from scratch',
    descKey: 'onboard.feel_a1_desc',
    descFallback: 'I know a few single words or greetings, not full sentences yet.',
  },
  {
    level: 'A2',
    suggestedGoal: 'vocab',
    titleKey: 'onboard.feel_a2_title',
    titleFallback: 'Know basic words, struggle to connect them',
    descKey: 'onboard.feel_a2_desc',
    descFallback: 'I can follow very simple phrases, but building sentences feels slow.',
  },
  {
    level: 'B1',
    suggestedGoal: 'speaking',
    titleKey: 'onboard.feel_b1_title',
    titleFallback: 'I read & listen okay, but freeze when speaking',
    descKey: 'onboard.feel_b1_desc',
    descFallback: 'I understand the gist of videos or articles, yet words vanish when I talk.',
  },
  {
    level: 'B2',
    suggestedGoal: 'speaking',
    titleKey: 'onboard.feel_b2_title',
    titleFallback: 'Can hold conversations, want to sound natural',
    descKey: 'onboard.feel_b2_desc',
    descFallback: 'I get my point across, but want smoother phrasing and fewer pauses.',
  },
  {
    level: 'C1',
    suggestedGoal: 'reading_writing',
    titleKey: 'onboard.feel_c1_title',
    titleFallback: 'Comfortable in most situations, refining nuance',
    descKey: 'onboard.feel_c1_desc',
    descFallback: 'I want sharper collocations, tone control, and native-like expression.',
  },
];

const GOAL_OPTIONS: readonly GoalOption[] = [
  {
    id: 'speaking',
    titleKey: 'onboard.goal_speaking_title',
    titleFallback: 'Speaking reflexes & pronunciation',
    descKey: 'onboard.goal_speaking_desc',
    descFallback: 'Guided speaking takes, sound drills & quick response.',
  },
  {
    id: 'listening',
    titleKey: 'onboard.goal_listening_title',
    titleFallback: 'Natural listening comprehension',
    descKey: 'onboard.goal_listening_desc',
    descFallback: 'Real-speed listening & active comprehension.',
  },
  {
    id: 'vocab',
    titleKey: 'onboard.goal_vocab_title',
    titleFallback: 'Useful words & natural phrasing',
    descKey: 'onboard.goal_vocab_desc',
    descFallback: 'High-value vocabulary & collocations you actually use.',
  },
  {
    id: 'reading_writing',
    titleKey: 'onboard.goal_rw_title',
    titleFallback: 'Reading & work writing',
    descKey: 'onboard.goal_rw_desc',
    descFallback: 'Clear paragraphs, emails & intensive reading.',
  },
];

const SKIP_LEVEL_HINTS: Record<Cefr, { key: string; fallback: string }> = {
  A1: { key: 'onboard.skip_hint_a1', fallback: 'Complete beginner' },
  A2: { key: 'onboard.skip_hint_a2', fallback: 'Elementary phrases' },
  B1: { key: 'onboard.skip_hint_b1', fallback: 'Understand gist, building fluency' },
  B2: { key: 'onboard.skip_hint_b2', fallback: 'Conversational & independent' },
  C1: { key: 'onboard.skip_hint_c1', fallback: 'Advanced & nuanced' },
  C2: { key: 'onboard.skip_hint_c2', fallback: 'Near-native mastery' },
};

/**
 * Empathetic 5-step onboarding check-in:
 * 1) Interface language (English / Tiếng Việt)
 * 2) Learner name
 * 3) Learning journey & pace
 * 4) Plain-language self-assessed level (silently mapped to CEFR)
 * 5) 1-2 focus goals (personalizes Today while leaving all other resources open)
 * Skipping any step opens an immediate level-picker popup so the user still chooses a starting level.
 */
export class OnboardingCheckin {
  private overlay: HTMLElement;
  private cardEl: HTMLElement;
  private step: 1 | 2 | 3 | 4 | 5 | 'skip-level' = 1;
  private stepBeforeSkip: 1 | 2 | 3 | 4 | 5 = 1;
  private learnerName: string;
  private journey: LearnerJourney;
  private pace: LearnerPace;
  private level: Cefr;
  private goals: LearnerGoal[];
  private opener: HTMLElement | null;
  private onDone: () => void;
  private keyHandler: (e: KeyboardEvent) => void;
  private static activeInstance: OnboardingCheckin | null = null;

  public static open(onDone: () => void = () => {}): void {
    this.close();
    this.activeInstance = new OnboardingCheckin(onDone);
  }

  public static close(): void {
    backStack.remove('onboarding-checkin');
    if (this.activeInstance) {
      const opener = this.activeInstance.opener;
      document.removeEventListener('keydown', this.activeInstance.keyHandler, true);
      this.activeInstance.overlay.remove();
      this.activeInstance = null;
      opener?.focus();
    }
  }

  private constructor(onDone: () => void) {
    this.onDone = onDone;
    this.opener = document.activeElement as HTMLElement | null;

    const existing = StorageManager.getOnboardingProfile();
    this.learnerName = StorageManager.getUserName();
    this.journey = existing?.journey ?? 'restarting';
    this.pace = existing?.pace ?? 'light';
    this.level = StorageManager.getLearnerLevel() || 'B1';
    this.goals = existing?.goals?.length ? [...existing.goals] : ['speaking'];

    this.overlay = document.createElement('div');
    this.overlay.className = 'completion-modal-overlay interactive';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');
    this.overlay.setAttribute('aria-label', t('onboard.aria_label', undefined, 'Personalize your learning'));

    this.cardEl = document.createElement('div');
    this.cardEl.className = 'completion-receipt-card placement-quiz-card squircle-md';
    this.cardEl.style.cssText = 'max-width: 520px; width: 100%; max-height: calc(100dvh - 32px); text-align: left; align-items: stretch; box-sizing: border-box; border-radius: var(--radius-squircle-md, 16px); box-shadow: var(--shadow-ambient); padding: 20px;';
    this.overlay.appendChild(this.cardEl);

    document.body.appendChild(this.overlay);

    this.keyHandler = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        const focusables = Array.from(
          this.overlay.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || !this.overlay.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !this.overlay.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (this.step === 'skip-level') {
          this.finishWithLevel(this.level);
        } else {
          this.openSkipLevelPicker();
        }
      }
    };
    document.addEventListener('keydown', this.keyHandler, true);
    const onBack = () => {
      if (typeof this.step === 'number' && this.step > 1) {
        this.step = (this.step - 1) as 1 | 2 | 3 | 4;
        this.render(true);
        backStack.push('onboarding-checkin', onBack);
        return true;
      }
      if (this.step === 'skip-level') {
        this.finishWithLevel(this.level);
        return true;
      }
      this.openSkipLevelPicker();
      backStack.push('onboarding-checkin', onBack);
      return true;
    };
    backStack.push('onboarding-checkin', onBack);
    this.render(false);
  }

  private card(inner: string, animateStep = false): void {
    this.overlay.setAttribute('aria-label', t('onboard.aria_label', undefined, 'Personalize your learning'));
    // Choosing an option redraws the same step: keep the place and the focus
    const scrollTop = animateStep ? 0 : this.cardEl.querySelector('.modal-scroll-body')?.scrollTop ?? 0;
    const active = document.activeElement as HTMLElement | null;
    const focusKey = !animateStep && active && this.cardEl.contains(active)
      ? ['locale', 'journey', 'level', 'goal'].filter(k => active.dataset[k]).map(k => `[data-${k}="${active.dataset[k]}"]`)[0]
      : undefined;
    // The scroll area must stay a direct child of the card: a wrapper stops it scrolling and hides the buttons below
    this.cardEl.innerHTML = inner;
    if (animateStep) this.cardEl.querySelector('.modal-scroll-body')?.classList.add('motion-rise');
    this.cardEl.querySelector('.onboard-lang-toggle-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      I18n.toggleLocale();
      this.render(false);
    });
    const scroller = this.cardEl.querySelector('.modal-scroll-body');
    if (scroller) scroller.scrollTop = scrollTop;
    if (focusKey) this.cardEl.querySelector<HTMLElement>(focusKey)?.focus({ preventScroll: true });
    if (!this.overlay.contains(document.activeElement)) {
      const firstFocusable = this.overlay.querySelector<HTMLElement>('button:not([disabled]), [tabindex]:not([tabindex="-1"])');
      firstFocusable?.focus();
    }
  }

  private renderLangToggle(): string {
    const isEn = I18n.getLocale() === 'en';
    return `
      <button
        type="button"
        class="hud-btn onboard-lang-toggle-btn"
        aria-label="${t('onboard.lang_toggle_aria', undefined, 'Switch interface language')}"
        title="${isEn ? 'Tiếng Việt' : 'English'}"
        style="min-height: 44px; min-width: 44px; padding: 0 10px; gap: 6px; border: 1px solid var(--border-hairline); border-radius: var(--radius-btn, 10px); background: var(--bg-surface-sunk, rgba(255, 255, 255, 0.04)); color: var(--ink-primary); font-size: 12px; font-weight: 700; flex-shrink: 0;"
      >
        ${icon('globe', 14)}<span>${isEn ? 'VI' : 'EN'}</span>
      </button>
    `;
  }

  private renderProgressHeader(stepNum: 1 | 2 | 3 | 4 | 5): string {
    const showSkip = stepNum > 2 || (stepNum === 2 && this.learnerName.trim().length > 0);
    return `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 14px;">
        <span class="telemetry-label" style="color: var(--accent-gold); font-weight: 700;">
          ${t('onboard.step_indicator', { current: stepNum, total: 5 }, `STEP ${stepNum} OF 5`)}
        </span>
        <div style="display: flex; align-items: center; gap: 6px;">
          ${showSkip ? `
            <button type="button" class="hud-btn onboard-skip-btn" style="min-height: 44px; padding: 0 10px; border: none; background: transparent; color: var(--ink-muted); font-size: var(--font-body-compact);">
              ${t('onboard.skip', undefined, 'Skip')}
            </button>
          ` : ''}
          ${this.renderLangToggle()}
        </div>
      </div>
    `;
  }

  private render(animateStep = false): void {
    const renderer: Record<typeof this.step, (animate: boolean) => void> = {
      1: (a) => this.renderLanguageStep(a),
      2: (a) => this.renderNameStep(a),
      3: (a) => this.renderStep1(a),
      4: (a) => this.renderStep2(a),
      5: (a) => this.renderStep3(a),
      'skip-level': (a) => this.renderSkipLevelPicker(a),
    };
    renderer[this.step](animateStep);
  }

  private renderLanguageStep(animateStep = false): void {
    const currentLocale = I18n.getLocale();
    const langOptions: Array<{ id: Locale; badge: string; titleKey: string; titleFallback: string; descKey: string; descFallback: string }> = [
      {
        id: 'en',
        badge: 'EN',
        titleKey: 'onboard.lang_en_title',
        titleFallback: 'English',
        descKey: 'onboard.lang_en_desc',
        descFallback: 'Full English interface for an immersive experience.',
      },
      {
        id: 'vi',
        badge: 'VI',
        titleKey: 'onboard.lang_vi_title',
        titleFallback: 'Tiếng Việt (Vietnamese)',
        descKey: 'onboard.lang_vi_desc',
        descFallback: 'Explanations, menus, and tips in Vietnamese.',
      },
    ];

    this.card(`
      ${this.renderProgressHeader(1)}
      <div class="modal-scroll-body">
        <div class="app-illustration-wrap" style="display: flex; justify-content: center; margin: 4px 0 14px;">
          ${illustration('welcome', { size: 'empty', ariaLabel: t('onboard.name_illustration_aria', undefined, 'Welcome') })}
        </div>
        <h2 style="margin: 0 0 8px 0; font-size: var(--font-h3); font-weight: 700; line-height: 1.35; color: var(--ink-primary);">
          ${t('onboard.lang_title', undefined, 'Choose your app language')}
        </h2>
        <p style="margin: 0 0 16px 0; font-size: var(--font-body-compact); line-height: 1.5; color: var(--ink-secondary);">
          ${t('onboard.lang_subtitle', undefined, 'Pick the language you want for buttons, tips, and guidance. You can switch anytime at the top corner.')}
        </p>
        <div style="display: flex; flex-direction: column; gap: 10px;">
          ${langOptions.map(opt => {
            const active = currentLocale === opt.id;
            return `
              <button type="button" class="hud-btn onboard-lang-opt" data-locale="${opt.id}" aria-pressed="${active ? 'true' : 'false'}" style="width: 100%; box-sizing: border-box; flex-direction: column; align-items: flex-start; text-align: left; gap: 4px; padding: 12px 14px; min-height: 44px; white-space: normal; text-transform: none; border-radius: var(--radius-btn, 10px); border: 1px solid ${active ? 'var(--accent-gold)' : 'var(--border-hairline)'}; background: ${active ? 'color-mix(in srgb, var(--accent-gold) 12%, transparent)' : 'var(--bg-surface-sunk, rgba(255, 255, 255, 0.04))'};">
                <span style="display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: var(--font-body-compact); color: var(--ink-primary);">
                  <span style="display: inline-flex; align-items: center; justify-content: center; min-width: 28px; height: 22px; padding: 0 6px; border-radius: 6px; font-size: 11px; font-weight: 800; background: ${active ? 'var(--accent-gold)' : 'rgba(255,255,255,0.08)'}; color: ${active ? 'var(--ink-inverted, #080a0f)' : 'var(--ink-secondary)'};">${opt.badge}</span>
                  <span>${active ? '✓ ' : ''}${t(opt.titleKey, undefined, opt.titleFallback)}</span>
                </span>
                <span style="font-size: 13px; line-height: 1.4; color: var(--ink-secondary); font-weight: 400;">${t(opt.descKey, undefined, opt.descFallback)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
      <div style="display: flex; justify-content: flex-end; margin-top: 14px;">
        <button type="button" class="hud-btn onboard-next-btn" style="width: 100%; justify-content: center; min-height: 44px; padding: 12px 16px; font-weight: 700; border: none; background: var(--accent-gold, #a5b4fc); color: var(--ink-inverted, #080a0f); border-radius: var(--radius-btn, 10px);">
          ${t('common.next', undefined, 'Next')}
        </button>
      </div>
    `, animateStep);

    this.overlay.querySelectorAll<HTMLElement>('.onboard-lang-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        const nextLocale = (btn.dataset.locale as Locale) || 'en';
        I18n.setLocale(nextLocale);
        this.renderLanguageStep(false);
      });
    });

    this.overlay.querySelector('.onboard-next-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.step = 2;
      this.render(true);
    });
  }

  private renderNameStep(animateStep = false): void {
    const escapedName = this.learnerName.replace(/"/g, '&quot;');
    this.card(`
      ${this.renderProgressHeader(2)}
      <div class="modal-scroll-body">
        <h2 style="margin: 0 0 8px 0; font-size: var(--font-h3); font-weight: 700; line-height: 1.35; color: var(--ink-primary);">
          ${t('onboard.name_title', undefined, 'What should I call you?')}
        </h2>
        <p style="margin: 0 0 16px 0; font-size: var(--font-body-compact); line-height: 1.5; color: var(--ink-secondary);">
          ${t('onboard.name_subtitle', undefined, 'So I can greet you and cheer you on along the way. You can change it anytime.')}
        </p>
        <div style="display: flex; flex-direction: column; gap: 6px;">
          <label for="onboard-name-input" class="telemetry-label" style="font-size: var(--font-kicker); color: var(--ink-muted);">
            ${t('onboard.name_label', undefined, 'YOUR NAME')}
          </label>
          <input
            type="text"
            id="onboard-name-input"
            class="onboard-name-input"
            required
            maxlength="30"
            autocomplete="given-name"
            value="${escapedName}"
            placeholder="${t('onboard.name_placeholder', undefined, 'e.g. Minh, Linh, Alex...')}"
            style="width: 100%; box-sizing: border-box; min-height: 46px; padding: 10px 14px; font-size: 16px; font-family: inherit; border-radius: var(--radius-btn, 10px); border: 1px solid var(--border-subtle, rgba(255,255,255,0.14)); background: var(--bg-surface-sunk, rgba(255, 255, 255, 0.05)); color: var(--ink-primary);"
          />
          <div class="onboard-name-error" role="alert" style="display: none; font-size: 13px; color: var(--status-warning, #fbbf24); margin-top: 2px;">
            ${t('onboard.name_required', undefined, 'Please enter your name so I know what to call you.')}
          </div>
        </div>
      </div>
      <div style="display: flex; gap: 10px; margin-top: 14px;">
        <button type="button" class="hud-btn onboard-back-btn" style="min-height: 44px; padding: 0 16px; border: 1px solid var(--border-hairline); border-radius: var(--radius-btn, 10px); color: var(--ink-secondary);">
          ${t('onboard.back', undefined, 'Back')}
        </button>
        <button type="button" class="hud-btn onboard-next-btn" style="flex: 1; justify-content: center; min-height: 44px; padding: 12px 16px; font-weight: 700; border: none; background: var(--accent-gold, #a5b4fc); color: var(--ink-inverted, #080a0f); border-radius: var(--radius-btn, 10px);">
          ${t('common.next', undefined, 'Next')}
        </button>
      </div>
    `, animateStep);

    const inputEl = this.overlay.querySelector<HTMLInputElement>('#onboard-name-input');
    const errorEl = this.overlay.querySelector<HTMLElement>('.onboard-name-error');
    const proceedNameStep = () => {
      const trimmed = this.learnerName.trim();
      if (!trimmed) {
        if (errorEl) errorEl.style.display = 'block';
        AudioSynthesizer.play('alarm');
        inputEl?.focus();
        return;
      }
      StorageManager.setUserName(trimmed);
      AudioSynthesizer.play('click');
      this.step = 3;
      this.render(true);
    };

    inputEl?.addEventListener('input', () => {
      this.learnerName = inputEl.value;
      if (errorEl && this.learnerName.trim()) errorEl.style.display = 'none';
    });
    inputEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        proceedNameStep();
      }
    });

    this.overlay.querySelector('.onboard-back-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.step = 1;
      this.render(true);
    });

    this.overlay.querySelector('.onboard-skip-btn')?.addEventListener('click', () => {
      const trimmed = this.learnerName.trim();
      if (!trimmed) {
        if (errorEl) errorEl.style.display = 'block';
        inputEl?.focus();
        return;
      }
      StorageManager.setUserName(trimmed);
      AudioSynthesizer.play('click');
      this.openSkipLevelPicker();
    });

    this.overlay.querySelector('.onboard-next-btn')?.addEventListener('click', proceedNameStep);
  }

  private renderStep1(animateStep = false): void {
    const titleText = this.learnerName.trim()
      ? t('onboard.step1_title_named', { name: this.learnerName.trim() }, `How has your English journey been, ${this.learnerName.trim()}?`)
      : t('onboard.step1_title', undefined, 'How has your English journey been so far?');
    this.card(`
      ${this.renderProgressHeader(3)}
      <div class="modal-scroll-body">
        <h2 style="margin: 0 0 8px 0; font-size: var(--font-h3); font-weight: 700; line-height: 1.35; color: var(--ink-primary);">
          ${titleText}
        </h2>
        <p style="margin: 0 0 16px 0; font-size: var(--font-body-compact); line-height: 1.5; color: var(--ink-secondary);">
          ${t('onboard.step1_subtitle', undefined, 'Everyone learns at a different rhythm. This helps us set a comfortable daily pace.')}
        </p>
        <div style="display: flex; flex-direction: column; gap: 10px;">
          ${JOURNEY_OPTIONS.map(opt => {
            const active = this.journey === opt.id;
            return `
              <button type="button" class="hud-btn onboard-journey-opt" data-journey="${opt.id}" data-pace="${opt.pace}" aria-pressed="${active ? 'true' : 'false'}" style="width: 100%; box-sizing: border-box; flex-direction: column; align-items: flex-start; text-align: left; gap: 4px; padding: 12px 14px; min-height: 44px; white-space: normal; text-transform: none; border-radius: var(--radius-btn, 10px); border: 1px solid ${active ? 'var(--accent-gold)' : 'var(--border-hairline)'}; background: ${active ? 'color-mix(in srgb, var(--accent-gold) 12%, transparent)' : 'var(--bg-surface-sunk, rgba(255, 255, 255, 0.04))'};">
                <span style="width: 100%; text-align: left; font-weight: 700; font-size: var(--font-body-compact); color: var(--ink-primary);">${active ? '✓ ' : ''}${t(opt.titleKey, undefined, opt.titleFallback)}</span>
                <span style="font-size: 13px; line-height: 1.4; color: var(--ink-secondary); font-weight: 400;">${t(opt.descKey, undefined, opt.descFallback)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
      <div style="display: flex; gap: 10px; margin-top: 14px;">
        <button type="button" class="hud-btn onboard-back-btn" style="min-height: 44px; padding: 0 16px; border: 1px solid var(--border-hairline); border-radius: var(--radius-btn, 10px); color: var(--ink-secondary);">
          ${t('onboard.back', undefined, 'Back')}
        </button>
        <button type="button" class="hud-btn onboard-next-btn" style="flex: 1; justify-content: center; min-height: 44px; padding: 12px 16px; font-weight: 700; border: none; background: var(--accent-gold, #a5b4fc); color: var(--ink-inverted, #080a0f); border-radius: var(--radius-btn, 10px);">
          ${t('common.next', undefined, 'Next')}
        </button>
      </div>
    `, animateStep);

    this.overlay.querySelector('.onboard-skip-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.openSkipLevelPicker();
    });

    this.overlay.querySelector('.onboard-back-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.step = 2;
      this.render(true);
    });

    this.overlay.querySelectorAll<HTMLElement>('.onboard-journey-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        this.journey = (btn.dataset.journey as LearnerJourney) || 'restarting';
        this.pace = (btn.dataset.pace as LearnerPace) || 'light';
        this.renderStep1(false);
      });
    });

    this.overlay.querySelector('.onboard-next-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.step = 4;
      this.render(true);
    });
  }

  private renderStep2(animateStep = false): void {
    this.card(`
      ${this.renderProgressHeader(4)}
      <div class="modal-scroll-body">
        <h2 style="margin: 0 0 8px 0; font-size: var(--font-h3); font-weight: 700; line-height: 1.35; color: var(--ink-primary);">
          ${t('onboard.step2_title', undefined, 'Which description feels closest to you right now?')}
        </h2>
        <p style="margin: 0 0 16px 0; font-size: var(--font-body-compact); line-height: 1.5; color: var(--ink-secondary);">
          ${t('onboard.step2_subtitle', undefined, 'No test needed. Just pick what sounds like you; you can adjust anytime.')}
        </p>
        <div style="display: flex; flex-direction: column; gap: 10px;">
          ${LEVEL_FEEL_OPTIONS.map(opt => {
            const active = this.level === opt.level;
            return `
              <button type="button" class="hud-btn onboard-level-opt" data-level="${opt.level}" data-goal="${opt.suggestedGoal}" aria-pressed="${active ? 'true' : 'false'}" style="width: 100%; box-sizing: border-box; flex-direction: column; align-items: flex-start; text-align: left; gap: 4px; padding: 12px 14px; min-height: 44px; white-space: normal; text-transform: none; border-radius: var(--radius-btn, 10px); border: 1px solid ${active ? 'var(--accent-gold)' : 'var(--border-hairline)'}; background: ${active ? 'color-mix(in srgb, var(--accent-gold) 12%, transparent)' : 'var(--bg-surface-sunk, rgba(255, 255, 255, 0.04))'};">
                <span style="width: 100%; text-align: left; font-weight: 700; font-size: var(--font-body-compact); color: var(--ink-primary);">${active ? '✓ ' : ''}${t(opt.titleKey, undefined, opt.titleFallback)}</span>
                <span style="font-size: 13px; line-height: 1.4; color: var(--ink-secondary); font-weight: 400;">${t(opt.descKey, undefined, opt.descFallback)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
      <div style="display: flex; gap: 10px; margin-top: 14px;">
        <button type="button" class="hud-btn onboard-back-btn" style="min-height: 44px; padding: 0 16px; border: 1px solid var(--border-hairline); border-radius: var(--radius-btn, 10px); color: var(--ink-secondary);">
          ${t('onboard.back', undefined, 'Back')}
        </button>
        <button type="button" class="hud-btn onboard-next-btn" style="flex: 1; justify-content: center; min-height: 44px; padding: 12px 16px; font-weight: 700; border: none; background: var(--accent-gold, #a5b4fc); color: var(--bg-canvas); border-radius: var(--radius-btn, 10px);">
          ${t('common.next', undefined, 'Next')}
        </button>
      </div>
    `, animateStep);

    this.overlay.querySelector('.onboard-skip-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.openSkipLevelPicker();
    });

    this.overlay.querySelector('.onboard-back-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.step = 3;
      this.render(true);
    });

    this.overlay.querySelectorAll<HTMLElement>('.onboard-level-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        this.level = (btn.dataset.level as Cefr) || 'B1';
        const suggested = btn.dataset.goal as LearnerGoal | undefined;
        if (suggested && !StorageManager.getOnboardingProfile()) {
          this.goals = [suggested];
        }
        this.renderStep2(false);
      });
    });

    this.overlay.querySelector('.onboard-next-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.step = 5;
      this.render(true);
    });
  }

  private renderStep3(animateStep = false): void {
    this.card(`
      ${this.renderProgressHeader(5)}
      <div class="modal-scroll-body">
        <h2 style="margin: 0 0 8px 0; font-size: var(--font-h3); font-weight: 700; line-height: 1.35; color: var(--ink-primary);">
          ${t('onboard.step3_title', undefined, 'What do you want to focus on first?')}
        </h2>
        <p style="margin: 0 0 16px 0; font-size: var(--font-body-compact); line-height: 1.5; color: var(--ink-secondary);">
          ${t('onboard.step3_subtitle', undefined, 'Pick 1–2 priorities for Today. Every other mode in the app stays unlocked whenever you want to explore.')}
        </p>
        <div style="display: flex; flex-direction: column; gap: 10px;">
          ${GOAL_OPTIONS.map(opt => {
            const active = this.goals.includes(opt.id);
            return `
              <button type="button" class="hud-btn onboard-goal-opt" data-goal="${opt.id}" aria-pressed="${active ? 'true' : 'false'}" style="width: 100%; box-sizing: border-box; flex-direction: column; align-items: flex-start; text-align: left; gap: 4px; padding: 12px 14px; min-height: 44px; white-space: normal; text-transform: none; border-radius: var(--radius-btn, 10px); border: 1px solid ${active ? 'var(--accent-gold)' : 'var(--border-hairline)'}; background: ${active ? 'color-mix(in srgb, var(--accent-gold) 12%, transparent)' : 'var(--bg-surface-sunk, rgba(255, 255, 255, 0.04))'};">
                <span style="width: 100%; text-align: left; font-weight: 700; font-size: var(--font-body-compact); color: var(--ink-primary);">${active ? '✓ ' : ''}${t(opt.titleKey, undefined, opt.titleFallback)}</span>
                <span style="font-size: 13px; line-height: 1.4; color: var(--ink-secondary); font-weight: 400;">${t(opt.descKey, undefined, opt.descFallback)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
      <div style="display: flex; gap: 10px; margin-top: 14px;">
        <button type="button" class="hud-btn onboard-back-btn" style="min-height: 44px; padding: 0 16px; border: 1px solid var(--border-hairline); border-radius: var(--radius-btn, 10px); color: var(--ink-secondary);">
          ${t('onboard.back', undefined, 'Back')}
        </button>
        <button type="button" class="hud-btn onboard-finish-btn" style="flex: 1; justify-content: center; min-height: 44px; padding: 12px 16px; font-weight: 700; border: none; background: var(--accent-gold, #a5b4fc); color: var(--ink-inverted, #080a0f); border-radius: var(--radius-btn, 10px);">
          ${t('onboard.finish_btn', undefined, 'Start my personalized plan')}
        </button>
      </div>
    `, animateStep);

    this.overlay.querySelector('.onboard-skip-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.openSkipLevelPicker();
    });

    this.overlay.querySelector('.onboard-back-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.step = 4;
      this.render(true);
    });

    this.overlay.querySelectorAll<HTMLElement>('.onboard-goal-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        const g = btn.dataset.goal as LearnerGoal;
        if (!g) return;
        if (this.goals.includes(g)) {
          if (this.goals.length > 1) {
            this.goals = this.goals.filter(item => item !== g);
          }
        } else if (this.goals.length < 2) {
          this.goals = [...this.goals, g];
        } else {
          this.goals = [this.goals[1], g];
        }
        this.renderStep3(false);
      });
    });

    this.overlay.querySelector('.onboard-finish-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      const profile: OnboardingProfile = {
        journey: this.journey,
        pace: this.pace,
        goals: this.goals.length > 0 ? this.goals : ['speaking'],
        completedAt: Date.now(),
      };
      StorageManager.setLearnerLevel(this.level);
      StorageManager.setOnboardingProfile(profile);
      this.closeAndNotify();
    });
  }

  private openSkipLevelPicker(): void {
    if (this.step !== 'skip-level') this.stepBeforeSkip = this.step;
    this.step = 'skip-level';
    this.renderSkipLevelPicker(true);
  }

  private renderSkipLevelPicker(animateStep = false): void {
    this.card(`
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px;">
        <div class="telemetry-label" style="color: var(--accent-gold); font-weight: 700;">
          ${t('onboard.skip_title', undefined, 'CHOOSE YOUR STARTING LEVEL')}
        </div>
        ${this.renderLangToggle()}
      </div>
      <div class="modal-scroll-body">
        <p style="margin: 0 0 16px 0; font-size: var(--font-body-compact); line-height: 1.5; color: var(--ink-secondary);">
          ${t('onboard.skip_subtitle', undefined, 'Pick the level you want to start with right now. You can change it anytime in Settings.')}
        </p>
        <div style="display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px;">
          ${CEFR_ORDER.map(lvl => {
            const hint = SKIP_LEVEL_HINTS[lvl];
            const active = this.level === lvl;
            return `
              <button type="button" class="hud-btn onboard-skip-pick" data-level="${lvl}" aria-pressed="${active ? 'true' : 'false'}" style="width: 100%; box-sizing: border-box; flex-direction: column; align-items: flex-start; text-align: left; gap: 2px; padding: 10px 12px; min-height: 44px; white-space: normal; text-transform: none; border-radius: var(--radius-btn, 10px); border: 1px solid ${active ? 'var(--accent-gold)' : 'var(--border-hairline)'}; background: ${active ? 'color-mix(in srgb, var(--accent-gold) 12%, transparent)' : 'var(--bg-surface-sunk, rgba(255, 255, 255, 0.04))'};">
                <span style="font-weight: 700; font-size: var(--font-h4); color: var(--ink-primary);">${active ? '✓ ' : ''}${lvl}</span>
                <span style="font-size: 12px; line-height: 1.3; color: var(--ink-secondary); font-weight: 400;">${t(hint.key, undefined, hint.fallback)}</span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
      <div style="display: flex; gap: 10px; margin-top: 14px;">
        <button type="button" class="hud-btn onboard-skip-back-btn" style="min-height: 44px; padding: 0 16px; border: 1px solid var(--border-hairline); border-radius: var(--radius-btn, 10px); color: var(--ink-secondary);">
          ${t('onboard.back', undefined, 'Back')}
        </button>
        <button type="button" class="hud-btn onboard-skip-done-btn" style="flex: 1; justify-content: center; min-height: 44px; padding: 12px 16px; font-weight: 700; border: none; background: var(--accent-gold, #a5b4fc); color: var(--ink-inverted, #080a0f); border-radius: var(--radius-btn, 10px);">
          ${t('common.done', undefined, 'Done')} (${this.level})
        </button>
      </div>
    `, animateStep);

    this.overlay.querySelectorAll<HTMLElement>('.onboard-skip-pick').forEach(btn => {
      btn.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        this.level = (btn.dataset.level as Cefr) || 'B1';
        this.renderSkipLevelPicker(false);
      });
    });

    this.overlay.querySelector('.onboard-skip-back-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.step = this.stepBeforeSkip;
      this.render(true);
    });

    this.overlay.querySelector('.onboard-skip-done-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.finishWithLevel(this.level);
    });
  }

  private finishWithLevel(level: Cefr): void {
    StorageManager.setLearnerLevel(level);
    StorageManager.setPlacementDone();
    this.closeAndNotify();
  }

  private closeAndNotify(): void {
    backStack.remove('onboarding-checkin');
    window.dispatchEvent(new CustomEvent('learner-level-change'));
    document.removeEventListener('keydown', this.keyHandler, true);
    this.overlay.remove();
    OnboardingCheckin.activeInstance = null;
    this.opener?.focus();
    this.onDone();
  }
}
