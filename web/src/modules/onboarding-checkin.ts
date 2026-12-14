import { Cefr, CEFR_ORDER } from '../core/cefr';
import { t } from '../core/i18n';
import { AudioSynthesizer } from '../core/audio-synthesizer';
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
 * Empathetic 3-step onboarding check-in:
 * 1) Learning journey & pace
 * 2) Plain-language self-assessed level (silently mapped to CEFR)
 * 3) 1-2 focus goals (personalizes Today while leaving all other resources open)
 * Skipping any step opens an immediate level-picker popup so the user still chooses a starting level.
 */
export class OnboardingCheckin {
  private overlay: HTMLElement;
  private step: 1 | 2 | 3 | 'skip-level' = 1;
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
    this.journey = existing?.journey ?? 'restarting';
    this.pace = existing?.pace ?? 'light';
    this.level = StorageManager.getLearnerLevel() || 'B1';
    this.goals = existing?.goals?.length ? [...existing.goals] : ['speaking'];

    this.overlay = document.createElement('div');
    this.overlay.className = 'completion-modal-overlay interactive';
    this.overlay.setAttribute('role', 'dialog');
    this.overlay.setAttribute('aria-modal', 'true');
    this.overlay.setAttribute('aria-label', t('onboard.aria_label', undefined, 'Personalize your learning'));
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
    this.render();
  }

  private card(inner: string): void {
    this.overlay.innerHTML = `
      <div class="completion-receipt-card placement-quiz-card squircle-md" style="max-width: 520px; width: 100%; max-height: calc(100dvh - 32px); overflow-y: auto; text-align: left; align-items: stretch; box-sizing: border-box; border-radius: var(--radius-squircle-md, 16px); box-shadow: var(--shadow-ambient); padding: 20px;">
        ${inner}
      </div>
    `;
    if (!this.overlay.contains(document.activeElement)) {
      const firstFocusable = this.overlay.querySelector<HTMLElement>('button:not([disabled]), [tabindex]:not([tabindex="-1"])');
      firstFocusable?.focus();
    }
  }

  private renderProgressHeader(stepNum: 1 | 2 | 3): string {
    return `
      <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px;">
        <span class="telemetry-label" style="color: var(--accent-gold); font-weight: 700;">
          ${t('onboard.step_indicator', { current: stepNum, total: 3 }, `STEP ${stepNum} OF 3`)}
        </span>
        <button type="button" class="hud-btn onboard-skip-btn" style="min-height: 44px; padding: 0 12px; border: none; background: transparent; color: var(--ink-muted); font-size: var(--font-body-compact);">
          ${t('onboard.skip', undefined, 'Skip')}
        </button>
      </div>
    `;
  }

  private render(): void {
    if (this.step === 1) {
      this.renderStep1();
    } else if (this.step === 2) {
      this.renderStep2();
    } else if (this.step === 3) {
      this.renderStep3();
    } else {
      this.renderSkipLevelPicker();
    }
  }

  private renderStep1(): void {
    this.card(`
      ${this.renderProgressHeader(1)}
      <h2 style="margin: 0 0 8px 0; font-size: var(--font-h3); font-weight: 700; line-height: 1.35; color: var(--ink-primary);">
        ${t('onboard.step1_title', undefined, 'How has your English journey been so far?')}
      </h2>
      <p style="margin: 0 0 16px 0; font-size: var(--font-body-compact); line-height: 1.5; color: var(--ink-secondary);">
        ${t('onboard.step1_subtitle', undefined, 'Everyone learns at a different rhythm. This helps us set a comfortable daily pace.')}
      </p>
      <div style="display: flex; flex-direction: column; gap: 10px;">
        ${JOURNEY_OPTIONS.map(opt => {
          const active = this.journey === opt.id;
          return `
            <button type="button" class="hud-btn onboard-journey-opt" data-journey="${opt.id}" data-pace="${opt.pace}" aria-pressed="${active ? 'true' : 'false'}" style="width: 100%; box-sizing: border-box; flex-direction: column; align-items: flex-start; text-align: left; gap: 4px; padding: 12px 14px; min-height: 44px; white-space: normal; text-transform: none; border-radius: var(--radius-btn, 10px); border: 1px solid ${active ? 'var(--accent-gold)' : 'var(--border-hairline)'}; background: ${active ? 'color-mix(in srgb, var(--accent-gold) 12%, transparent)' : 'var(--bg-surface-sunk, rgba(255, 255, 255, 0.04))'};">
              <span style="font-weight: 700; font-size: var(--font-body-compact); color: var(--ink-primary);">${active ? '✓ ' : ''}${t(opt.titleKey, undefined, opt.titleFallback)}</span>
              <span style="font-size: 13px; line-height: 1.4; color: var(--ink-secondary); font-weight: 400;">${t(opt.descKey, undefined, opt.descFallback)}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div style="display: flex; justify-content: flex-end; margin-top: 18px;">
        <button type="button" class="hud-btn onboard-next-btn" style="width: 100%; justify-content: center; min-height: 44px; padding: 12px 16px; font-weight: 700; border: none; background: var(--accent-gold, #a5b4fc); color: var(--ink-inverted, #080a0f); border-radius: var(--radius-btn, 10px);">
          ${t('common.next', undefined, 'Next')}
        </button>
      </div>
    `);

    this.overlay.querySelector('.onboard-skip-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.openSkipLevelPicker();
    });

    this.overlay.querySelectorAll<HTMLElement>('.onboard-journey-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        this.journey = (btn.dataset.journey as LearnerJourney) || 'restarting';
        this.pace = (btn.dataset.pace as LearnerPace) || 'light';
        this.renderStep1();
      });
    });

    this.overlay.querySelector('.onboard-next-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.step = 2;
      this.render();
    });
  }

  private renderStep2(): void {
    this.card(`
      ${this.renderProgressHeader(2)}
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
              <span style="font-weight: 700; font-size: var(--font-body-compact); color: var(--ink-primary);">${active ? '✓ ' : ''}${t(opt.titleKey, undefined, opt.titleFallback)}</span>
              <span style="font-size: 13px; line-height: 1.4; color: var(--ink-secondary); font-weight: 400;">${t(opt.descKey, undefined, opt.descFallback)}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div style="display: flex; gap: 10px; margin-top: 18px;">
        <button type="button" class="hud-btn onboard-back-btn" style="min-height: 44px; padding: 0 16px; border: 1px solid var(--border-hairline); border-radius: var(--radius-btn, 10px); color: var(--ink-secondary);">
          ${t('onboard.back', undefined, 'Back')}
        </button>
        <button type="button" class="hud-btn onboard-next-btn" style="flex: 1; justify-content: center; min-height: 44px; padding: 12px 16px; font-weight: 700; border: none; background: var(--accent-gold, #a5b4fc); color: #080a0f; border-radius: var(--radius-btn, 10px);">
          ${t('common.next', undefined, 'Next')}
        </button>
      </div>
    `);

    this.overlay.querySelector('.onboard-skip-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.openSkipLevelPicker();
    });

    this.overlay.querySelector('.onboard-back-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.step = 1;
      this.render();
    });

    this.overlay.querySelectorAll<HTMLElement>('.onboard-level-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        this.level = (btn.dataset.level as Cefr) || 'B1';
        const suggested = btn.dataset.goal as LearnerGoal | undefined;
        if (suggested && !StorageManager.getOnboardingProfile()) {
          this.goals = [suggested];
        }
        this.renderStep2();
      });
    });

    this.overlay.querySelector('.onboard-next-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.step = 3;
      this.render();
    });
  }

  private renderStep3(): void {
    this.card(`
      ${this.renderProgressHeader(3)}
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
              <span style="font-weight: 700; font-size: var(--font-body-compact); color: var(--ink-primary);">${active ? '✓ ' : ''}${t(opt.titleKey, undefined, opt.titleFallback)}</span>
              <span style="font-size: 13px; line-height: 1.4; color: var(--ink-secondary); font-weight: 400;">${t(opt.descKey, undefined, opt.descFallback)}</span>
            </button>
          `;
        }).join('')}
      </div>
      <div style="display: flex; gap: 10px; margin-top: 18px;">
        <button type="button" class="hud-btn onboard-back-btn" style="min-height: 44px; padding: 0 16px; border: 1px solid var(--border-hairline); border-radius: var(--radius-btn, 10px); color: var(--ink-secondary);">
          ${t('onboard.back', undefined, 'Back')}
        </button>
        <button type="button" class="hud-btn onboard-finish-btn" style="flex: 1; justify-content: center; min-height: 44px; padding: 12px 16px; font-weight: 700; border: none; background: var(--accent-gold, #a5b4fc); color: var(--ink-inverted, #080a0f); border-radius: var(--radius-btn, 10px);">
          ${t('onboard.finish_btn', undefined, 'Start my personalized plan')}
        </button>
      </div>
    `);

    this.overlay.querySelector('.onboard-skip-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.openSkipLevelPicker();
    });

    this.overlay.querySelector('.onboard-back-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.step = 2;
      this.render();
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
        this.renderStep3();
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
    this.step = 'skip-level';
    this.renderSkipLevelPicker();
  }

  private renderSkipLevelPicker(): void {
    this.card(`
      <div class="telemetry-label" style="margin-bottom: 8px; color: var(--accent-gold); font-weight: 700;">
        ${t('onboard.skip_title', undefined, 'CHOOSE YOUR STARTING LEVEL')}
      </div>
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
      <div style="display: flex; gap: 10px; margin-top: 18px;">
        <button type="button" class="hud-btn onboard-skip-back-btn" style="min-height: 44px; padding: 0 16px; border: 1px solid var(--border-hairline); border-radius: var(--radius-btn, 10px); color: var(--ink-secondary);">
          ${t('onboard.back', undefined, 'Back')}
        </button>
        <button type="button" class="hud-btn onboard-skip-done-btn" style="flex: 1; justify-content: center; min-height: 44px; padding: 12px 16px; font-weight: 700; border: none; background: var(--accent-gold, #a5b4fc); color: var(--ink-inverted, #080a0f); border-radius: var(--radius-btn, 10px);">
          ${t('common.done', undefined, 'Done')} (${this.level})
        </button>
      </div>
    `);

    this.overlay.querySelectorAll<HTMLElement>('.onboard-skip-pick').forEach(btn => {
      btn.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        this.level = (btn.dataset.level as Cefr) || 'B1';
        this.renderSkipLevelPicker();
      });
    });

    this.overlay.querySelector('.onboard-skip-back-btn')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.step = 1;
      this.render();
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
    window.dispatchEvent(new CustomEvent('learner-level-change'));
    document.removeEventListener('keydown', this.keyHandler, true);
    this.overlay.remove();
    OnboardingCheckin.activeInstance = null;
    this.opener?.focus();
    this.onDone();
  }
}
