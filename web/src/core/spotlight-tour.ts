import { AudioSynthesizer } from './audio-synthesizer';
import { ParticleCanvas } from './particle-canvas';
import { t } from './i18n';
import { backStack } from './back-stack';
import { openBottomSheet } from './mobile-ui-kit';

export interface TourStep {
  /** Text comes from tour.<id>_title and tour.<id>_desc */
  id: string;
  target: string;
  title: string;
  desc: string;
}

/**
 * One step per main tab. Skills and Words open as the learner practises, so start() keeps
 * only the tabs on screen; while some are still closed, Today uses the "locked" text.
 */
export const TOUR_STEPS: TourStep[] = [
  {
    id: 'today',
    target: '.bnav-tree, .hud-nav-tab[data-route="tree"]',
    title: 'Today: start here',
    desc: 'Your short tasks for the day are here. Do the first one, then the next.'
  },
  {
    id: 'skills',
    target: '.bnav-skills, .hud-nav-tab[data-route="skills"]',
    title: 'Skills: pick what to practise',
    desc: 'Reading, listening, writing and speaking, whenever you want extra practice.'
  },
  {
    id: 'tutor',
    target: '.bnav-tutor, .hud-nav-tab[data-route="tutor"]',
    title: 'Miss Owl: ask and practise',
    desc: 'Show her a sentence, ask about English, or try a short conversation.'
  },
  {
    id: 'words',
    target: '.bnav-words, .hud-nav-tab[data-route="words"]',
    title: 'Words: review what you learn',
    desc: 'Your flashcards, phrases and grammar. Words come back just before you forget them.'
  },
  {
    id: 'me',
    target: '.bnav-me, .hud-nav-tab[data-route="me"]',
    title: 'Me: progress and settings',
    desc: 'See how you are doing, change your level or language, and save a backup. You can replay this tour from Settings.'
  }
];

export class SpotlightTour {
  private static overlay: HTMLElement | null = null;
  private static spotlight: HTMLElement | null = null;
  private static arrow: HTMLElement | null = null;
  private static card: HTMLElement | null = null;
  private static currentTargetEl: HTMLElement | null = null;
  private static currentStepIndex = 0;
  private static active = false;
  private static steps: TourStep[] = TOUR_STEPS;
  private static boundKeyHandler: ((e: KeyboardEvent) => void) | null = null;
  private static boundResizeHandler: (() => void) | null = null;
  private static boundScrollHandler: (() => void) | null = null;
  private static scrollDebounceTimer: any = null;

  public static readonly STORAGE_KEY = 'eng_onboarding_completed';
  private static readonly OFFERED_KEY = 'eng_tour_offered';

  public static isCompleted(): boolean {
    if (typeof localStorage === 'undefined') return false;
    try {
      return localStorage.getItem(this.STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  public static setCompleted(completed = true): void {
    if (typeof localStorage === 'undefined') return;
    try {
      if (completed) {
        localStorage.setItem(this.STORAGE_KEY, 'true');
      } else {
        localStorage.removeItem(this.STORAGE_KEY);
      }
    } catch {}
  }

  /** Ask a new learner once, right after onboarding, if they want the tour. */
  public static offerOnce(): void {
    try {
      if (this.active || this.isCompleted() || localStorage.getItem(this.OFFERED_KEY) === 'true') return;
      localStorage.setItem(this.OFFERED_KEY, 'true');
    } catch {
      return;
    }
    openBottomSheet({
      title: t('tour.offer_title', undefined, 'Want a quick look around?'),
      subtitle: t('tour.offer_desc', undefined, 'It takes about 20 seconds.'),
      items: [
        { id: 'tour-start', label: t('tour.offer_yes', undefined, 'Show me around'), onSelect: () => this.start(true) },
        { id: 'tour-later', label: t('tour.offer_no', undefined, 'Not now'), subtitle: t('tour.offer_no_hint', undefined, 'You can find it later in Settings.'), onSelect: () => {} }
      ]
    });
  }

  public static isOpen(): boolean {
    return this.active;
  }

  public static getCurrentStepIndex(): number {
    return this.currentStepIndex;
  }

  public static getSteps(): TourStep[] {
    return this.steps;
  }

  public static initDOM(): void {
    if (typeof document === 'undefined') return;
    if (this.overlay) return;

    let overlay = document.getElementById('tourOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'tourOverlay';
      overlay.className = 'tour-overlay';
      overlay.innerHTML = `
        <div class="tour-spotlight" id="tourSpotlight"></div>
        <div class="tour-arrow" id="tourArrow">←</div>
        <div class="tour-card" id="tourCard">
          <div class="tour-card-header">
            <div class="tour-step-badge" id="tourStepBadge">
            <span class="tour-step-pill" id="tourStepPill">${t('tour.step_badge', { step: 1, total: 4 }, 'Step 1 of 4')}</span>
          </div>
            <button class="tour-card-close" id="tourCloseBtn" aria-label="${t('tour.close_title', undefined, 'Close Spotlight Tour (Esc)')}" title="${t('tour.close_title', undefined, 'Close (Esc)')}">✕</button>
          </div>
          <div class="tour-card-title" id="tourTitle">${t('tour.default_title', undefined, 'Feature Tour')}</div>
          <p class="tour-card-desc" id="tourDesc">${t('tour.default_desc', undefined, 'Discover key study tools and workflows.')}</p>
          <div class="tour-card-footer">
            <div class="tour-progress-hud">
              <div class="tour-mini-track">
                <div class="tour-mini-bar" id="tourMiniBar" style="width: 25%;"></div>
              </div>
              <span class="tour-step-count" id="tourStepCount">1 / 4</span>
            </div>
            <div class="tour-card-actions">
              <button class="ctrl" id="tourPrevBtn" hidden>${t('tour.btn_prev', undefined, '← Previous')}</button>
              <button class="ctrl" id="tourSkipBtn">${t('tour.btn_skip', undefined, 'Skip')}</button>
              <button class="ctrl ctrl-primary" id="tourNextBtn">${t('tour.btn_next', undefined, 'Next →')}</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);
    }

    this.overlay = overlay;
    this.spotlight = overlay.querySelector('#tourSpotlight');
    this.arrow = overlay.querySelector('#tourArrow');
    this.card = overlay.querySelector('#tourCard');

    // Event listeners on UI buttons
    const closeBtn = overlay.querySelector('#tourCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', () => this.close());

    const skipBtn = overlay.querySelector('#tourSkipBtn') as HTMLElement | null;
    if (skipBtn) skipBtn.textContent = t('tour.btn_skip', undefined, 'Skip');
    const closeBtnEl = overlay.querySelector('#tourCloseBtn');
    if (closeBtnEl) closeBtnEl.setAttribute('title', t('tour.close_title', undefined, 'Close (Esc)'));
    if (skipBtn) skipBtn.addEventListener('click', () => this.close());

    const prevBtn = overlay.querySelector('#tourPrevBtn');
    if (prevBtn) prevBtn.addEventListener('click', () => this.prev());

    const nextBtn = overlay.querySelector('#tourNextBtn');
    if (nextBtn) nextBtn.addEventListener('click', () => this.next());

    // Advance on spotlight or arrow click
    if (this.spotlight) this.spotlight.addEventListener('click', () => this.next());
    if (this.arrow) this.arrow.addEventListener('click', () => this.next());
  }

  public static start(force = false): void {
    if (typeof window === 'undefined') return;
    if (this.active) return;
    if (!force && this.isCompleted()) return;

    this.initDOM();
    if (!this.overlay) return;

    if (window.location.hash !== '#tree' && window.location.hash !== '') {
      window.location.hash = '#tree';
    }

    this.currentStepIndex = 0;
    this.active = true;
    this.overlay.classList.add('open');
    backStack.push('spotlight-tour', () => {
      this.close();
      return true;
    });

    // Attach keyboard listener
    this.boundKeyHandler = (e: KeyboardEvent) => this.handleKeyDown(e);
    window.addEventListener('keydown', this.boundKeyHandler, true); // capture: runs before app shortcuts

    // Attach resize & scroll listeners
    this.boundResizeHandler = () => this.updateLayout();
    this.boundScrollHandler = () => {
      if (!this.active) return;
      document.body.classList.add('tour-scrolling');
      this.updateLayout();
      if (this.scrollDebounceTimer) clearTimeout(this.scrollDebounceTimer);
      this.scrollDebounceTimer = setTimeout(() => {
        document.body.classList.remove('tour-scrolling');
      }, 150);
    };
    window.addEventListener('resize', this.boundResizeHandler, { passive: true });
    window.addEventListener('scroll', this.boundScrollHandler, { passive: true, capture: true });

    AudioSynthesizer.play('tour-step');
    this.showFirstStep();
  }

  /** Opening from another screen: wait for the tabs to be drawn before pointing at them. */
  private static showFirstStep(triesLeft = 20): void {
    if (!this.active) return;
    const visible = TOUR_STEPS.filter(step => this.getTargetElement(step));
    if (visible.length === 0 && triesLeft > 0) {
      window.setTimeout(() => this.showFirstStep(triesLeft - 1), 50);
      return;
    }
    this.steps = visible.length > 0 ? visible : TOUR_STEPS;
    this.renderCurrentStep();
  }

  public static next(): void {
    if (!this.active) return;
    if (this.currentStepIndex < this.steps.length - 1) {
      this.currentStepIndex++;
      AudioSynthesizer.play('tour-step');
      this.renderCurrentStep();
    } else {
      this.finish();
    }
  }

  public static prev(): void {
    if (!this.active) return;
    if (this.currentStepIndex > 0) {
      this.currentStepIndex--;
      AudioSynthesizer.play('click');
      this.renderCurrentStep();
    }
  }

  public static finish(): void {
    this.setCompleted(true);
    AudioSynthesizer.play('tour-fanfare');

    // Trigger celebratory particle burst
    const cardRect = this.card?.getBoundingClientRect();
    const burstX = cardRect ? cardRect.left + cardRect.width / 2 : window.innerWidth / 2;
    const burstY = cardRect ? cardRect.top + cardRect.height / 2 : window.innerHeight / 2;
    ParticleCanvas.burst(burstX, burstY, 80);

    // Also burst from screen center for extra grandeur
    setTimeout(() => {
      ParticleCanvas.burst(window.innerWidth / 2, window.innerHeight / 2, 60);
    }, 180);

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('eng:tour-complete'));
    }

    this.close();
  }

  public static close(): void {
    backStack.remove('spotlight-tour');
    if (!this.active) return;
    this.active = false;

    if (this.currentTargetEl) {
      this.currentTargetEl.classList.remove('tour-highlighted-target');
      this.currentTargetEl = null;
    }

    if (this.overlay) {
      this.overlay.classList.remove('open');
    }
    document.body.classList.remove('tour-scrolling');

    if (this.boundKeyHandler) {
      window.removeEventListener('keydown', this.boundKeyHandler, true);
      this.boundKeyHandler = null;
    }
    if (this.boundResizeHandler) {
      window.removeEventListener('resize', this.boundResizeHandler);
      this.boundResizeHandler = null;
    }
    if (this.boundScrollHandler) {
      window.removeEventListener('scroll', this.boundScrollHandler, true);
      this.boundScrollHandler = null;
    }
  }

  private static handleKeyDown(e: KeyboardEvent): void {
    if (!this.active) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      this.close();
    } else if (e.key === 'ArrowRight' || e.key === 'Enter') {
      e.preventDefault();
      this.next();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      this.prev();
    }
  }

  private static getTargetElement(step: TourStep): HTMLElement | null {
    // The same tab exists in the phone bar and the wide-screen bar; only one is shown
    return Array.from(document.querySelectorAll<HTMLElement>(step.target))
      .find(el => el.getClientRects().length > 0) ?? null;
  }

  private static renderCurrentStep(): void {
    const step = this.steps[this.currentStepIndex];
    if (!step || !this.overlay) return;

    const totalSteps = this.steps.length;
    const stepNumber = this.currentStepIndex + 1;

    const pillEl = this.overlay.querySelector('#tourStepPill');
    if (pillEl) pillEl.textContent = t('tour.step_of', { current: stepNumber, total: totalSteps }, `Step ${stepNumber} of ${totalSteps}`);

    const titleEl = this.overlay.querySelector('#tourTitle');
    if (titleEl) titleEl.textContent = t(`tour.${step.id}_title`, undefined, step.title);

    const descEl = this.overlay.querySelector('#tourDesc');
    if (descEl) {
      const tabsLocked = step.id === 'today' && totalSteps < TOUR_STEPS.length;
      descEl.textContent = tabsLocked
        ? t('tour.today_desc_locked', undefined, 'Your short tasks for the day are here. More tabs, such as Skills and Words, open as you practise.')
        : t(`tour.${step.id}_desc`, undefined, step.desc);
    }

    // Update Mini Progress Bar HUD
    const miniBar = this.overlay.querySelector('#tourMiniBar') as HTMLElement | null;
    if (miniBar) {
      const pct = (stepNumber / totalSteps) * 100;
      miniBar.style.width = `${pct}%`;
    }

    const stepCountEl = this.overlay.querySelector('#tourStepCount');
    if (stepCountEl) {
      stepCountEl.textContent = `${stepNumber} / ${totalSteps}`;
    }

    // Navigation buttons state
    const prevBtn = this.overlay.querySelector('#tourPrevBtn') as HTMLElement | null;
    if (prevBtn) {
      prevBtn.hidden = this.currentStepIndex === 0;
      prevBtn.textContent = t('tour.btn_prev', undefined, '← Previous');
    }

    const nextBtn = this.overlay.querySelector('#tourNextBtn') as HTMLElement | null;
    if (nextBtn) {
      const isLast = this.currentStepIndex === totalSteps - 1;
      nextBtn.textContent = isLast ? t('tour.btn_finish', undefined, 'Finish') : t('tour.btn_next', undefined, 'Next →');
    }

    // Position spotlight and arrow with animation frame
    requestAnimationFrame(() => {
      this.updateLayout();
    });
  }

  public static updateLayout(): void {
    if (!this.active || !this.overlay) return;
    const step = this.steps[this.currentStepIndex];
    if (!step) return;

    const targetEl = this.getTargetElement(step);
    this.updateSpotlightPosition(targetEl);
  }

  private static updateSpotlightPosition(targetEl: HTMLElement | null): void {
    const spotlight = this.spotlight;
    const arrow = this.arrow;
    const card = this.card;
    if (!spotlight || !arrow || !card) return;

    const pad = 6;
    const cardWidth = Math.min(390, window.innerWidth - 28);
    const cardRect = card.getBoundingClientRect();
    const cardHeight = cardRect.height > 60 ? cardRect.height : (card.offsetHeight || 220);
    const minTop = 14;
    const maxTop = Math.max(14, window.innerHeight - cardHeight - 16);

    if (this.currentTargetEl && this.currentTargetEl !== targetEl) {
      this.currentTargetEl.classList.remove('tour-highlighted-target');
      this.currentTargetEl = null;
    }

    let rect = targetEl ? targetEl.getBoundingClientRect() : null;

    // If target element is hidden, detached, or zero-sized: center card and hide spotlight
    if (!rect || rect.width === 0 || rect.height === 0) {
      this.overlay?.classList.add('no-target');
      spotlight.style.display = 'none';
      arrow.style.display = 'none';
      card.style.top = `${Math.min(maxTop, Math.max(minTop, (window.innerHeight - cardHeight) / 2))}px`;
      card.style.left = `${Math.max(14, Math.min(window.innerWidth - cardWidth - 14, (window.innerWidth - cardWidth) / 2))}px`;
      return;
    }

    this.overlay?.classList.remove('no-target');
    spotlight.style.display = 'block';
    arrow.style.display = 'block';
    if (targetEl) {
      targetEl.classList.add('tour-highlighted-target');
      this.currentTargetEl = targetEl;
    }

    // Clamp spotlight dimensions so massive containers don't cover whole viewport
    const maxSpotlightH = Math.min(rect.height + pad * 2, Math.max(120, window.innerHeight - 80));
    const sTop = Math.max(2, Math.min(window.innerHeight - 60, rect.top - pad));
    const sLeft = Math.max(2, rect.left - pad);
    const sWidth = Math.min(window.innerWidth - sLeft - 4, rect.width + pad * 2);
    const sHeight = Math.min(window.innerHeight - sTop - 4, maxSpotlightH);

    spotlight.style.top = `${sTop}px`;
    spotlight.style.left = `${sLeft}px`;
    spotlight.style.width = `${sWidth}px`;
    spotlight.style.height = `${sHeight}px`;

    const placement = SpotlightTour.calculatePlacement(rect, cardWidth, cardHeight, window.innerWidth, window.innerHeight);

    arrow.className = `tour-arrow ${placement.arrowClass}`;
    arrow.innerHTML = placement.arrowGlyph;
    arrow.style.left = `${placement.arrowLeft}px`;
    arrow.style.top = `${placement.arrowTop}px`;

    card.style.left = `${placement.cardLeft}px`;
    card.style.top = `${placement.cardTop}px`;
  }

  public static calculatePlacement(
    rect: DOMRect | { left: number; top: number; right: number; bottom: number; width: number; height: number },
    cardWidth: number,
    cardHeight: number,
    viewportWidth: number,
    viewportHeight: number
  ): {
    cardLeft: number;
    cardTop: number;
    arrowLeft: number;
    arrowTop: number;
    arrowClass: 'arrow-left' | 'arrow-right' | 'arrow-top' | 'arrow-bottom';
    arrowGlyph: '←' | '→' | '↑' | '↓';
  } {
    const minTop = 14;
    const maxTop = Math.max(minTop, viewportHeight - cardHeight - 16);

    const spaceRight = viewportWidth - (rect.right + 24);
    const spaceLeft = rect.left - 24;
    const spaceBottom = viewportHeight - (rect.bottom + 24);
    const spaceTop = rect.top - 24;
    const targetMidY = rect.top + rect.height / 2;
    const targetMidX = Math.min(viewportWidth - 60, Math.max(60, rect.left + rect.width / 2));

    let cardLeft: number;
    let cardTop: number;
    let arrowLeft: number;
    let arrowTop: number;
    let arrowClass: 'arrow-left' | 'arrow-right' | 'arrow-top' | 'arrow-bottom';
    let arrowGlyph: '←' | '→' | '↑' | '↓';

    if (spaceRight >= cardWidth + 48) {
      cardLeft = rect.right + 48;
      cardTop = Math.min(maxTop, Math.max(minTop, targetMidY - cardHeight / 2));
      arrowClass = 'arrow-left';
      arrowGlyph = '←';
      arrowLeft = Math.max(rect.right + 4, cardLeft - 32);
      arrowTop = Math.min(cardTop + cardHeight - 32, Math.max(cardTop + 14, targetMidY - 13));
    } else if (spaceLeft >= cardWidth + 48) {
      cardLeft = rect.left - cardWidth - 48;
      cardTop = Math.min(maxTop, Math.max(minTop, targetMidY - cardHeight / 2));
      arrowClass = 'arrow-right';
      arrowGlyph = '→';
      arrowLeft = Math.min(rect.left - 28, cardLeft + cardWidth + 4);
      arrowTop = Math.min(cardTop + cardHeight - 32, Math.max(cardTop + 14, targetMidY - 13));
    } else if (spaceBottom >= cardHeight + 48) {
      cardLeft = Math.min(viewportWidth - cardWidth - 14, Math.max(14, targetMidX - cardWidth / 2));
      cardTop = Math.min(maxTop, rect.bottom + 48);
      arrowClass = 'arrow-top';
      arrowGlyph = '↑';
      arrowLeft = Math.min(cardLeft + cardWidth - 28, Math.max(cardLeft + 16, targetMidX - 13));
      arrowTop = Math.max(rect.bottom + 4, cardTop - 28);
    } else if (spaceTop >= cardHeight + 48) {
      cardLeft = Math.min(viewportWidth - cardWidth - 14, Math.max(14, targetMidX - cardWidth / 2));
      cardTop = Math.max(minTop, rect.top - cardHeight - 48);
      arrowClass = 'arrow-bottom';
      arrowGlyph = '↓';
      arrowLeft = Math.min(cardLeft + cardWidth - 28, Math.max(cardLeft + 16, targetMidX - 13));
      arrowTop = Math.min(rect.top - 28, cardTop + cardHeight + 4);
    } else {
      cardLeft = Math.min(viewportWidth - cardWidth - 20, Math.max(20, viewportWidth - cardWidth - 30));
      cardTop = Math.min(maxTop, viewportHeight - cardHeight - 20);
      arrowClass = 'arrow-top';
      arrowGlyph = '↑';
      arrowLeft = Math.min(cardLeft + cardWidth - 30, Math.max(cardLeft + 20, targetMidX - 13));
      arrowTop = Math.max(minTop, cardTop - 28);
    }

    cardLeft = Math.max(14, Math.min(viewportWidth - cardWidth - 14, cardLeft));
    cardTop = Math.max(minTop, Math.min(maxTop, cardTop));

    return { cardLeft, cardTop, arrowLeft, arrowTop, arrowClass, arrowGlyph };
  }
}

if (typeof window !== 'undefined') {
  (window as any).SpotlightTour = SpotlightTour;
}
