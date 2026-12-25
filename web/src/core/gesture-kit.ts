import { AudioSynthesizer } from './audio-synthesizer';
import { HapticEngine } from './haptic-engine';

const EDGE_GUARD_PX = 20;

function prefersReducedMotion(): boolean {
  if (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'reduce') return true;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return true;
  return false;
}

function maybeNudgeOnce(el: HTMLElement, key: string): void {
  try {
    const storageKey = `eng_gesture_nudge_${key}`;
    if (localStorage.getItem(storageKey)) return;
    localStorage.setItem(storageKey, '1');
    if (prefersReducedMotion()) return;
    el.animate(
      [
        { transform: 'translateX(0) rotate(0deg)' },
        { transform: 'translateX(12px) rotate(1.2deg)' },
        { transform: 'translateX(-6px) rotate(-0.6deg)' },
        { transform: 'translateX(0) rotate(0deg)' },
      ],
      { duration: 480, easing: 'ease-out' }
    );
    HapticEngine.trigger('selection');
  } catch {
    // Ignore storage errors
  }
}

export interface SwipeCardOptions {
  nudgeKey?: string;
  thresholdPx?: number;
  ariaLabel?: string;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
}

/**
 * Horizontal swipe card gesture with edge-guard (avoids OS back-swipe),
 * subtle tilt feedback, first-visit nudge, and reduced-motion support.
 */
export function attachSwipeCard(el: HTMLElement, opts: SwipeCardOptions): void {
  const threshold = opts.thresholdPx ?? 72;
  if (opts.ariaLabel && !el.getAttribute('aria-label')) {
    el.setAttribute('aria-label', opts.ariaLabel);
  }
  if (opts.nudgeKey) {
    maybeNudgeOnce(el, opts.nudgeKey);
  }

  let startX = 0;
  let startY = 0;
  let active = false;
  let lockedAxis: 'x' | 'y' | null = null;

  el.addEventListener('touchstart', (e: TouchEvent) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX <= EDGE_GUARD_PX || t.clientX >= window.innerWidth - EDGE_GUARD_PX) return;
    if ((e.target as HTMLElement)?.closest('button, input, textarea, select, a')) return;
    startX = t.clientX;
    startY = t.clientY;
    active = true;
    lockedAxis = null;
  }, { passive: true });

  el.addEventListener('touchmove', (e: TouchEvent) => {
    if (!active || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - startX;
    const dy = e.touches[0].clientY - startY;
    if (!lockedAxis && (Math.abs(dx) > 10 || Math.abs(dy) > 10)) {
      lockedAxis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }
    if (lockedAxis !== 'x') return;
    if (!prefersReducedMotion()) {
      const clamped = Math.max(-96, Math.min(96, dx * 0.6));
      el.style.transform = `translateX(${clamped}px) rotate(${(clamped * 0.04).toFixed(2)}deg)`;
      el.style.transition = 'none';
    }
  }, { passive: true });

  const finish = (endX: number) => {
    if (!active) return;
    active = false;
    const dx = endX - startX;
    el.style.transition = prefersReducedMotion() ? 'none' : 'transform 0.2s ease-out';
    el.style.transform = '';
    if (lockedAxis === 'x' && Math.abs(dx) >= threshold) {
      HapticEngine.trigger('selection');
      AudioSynthesizer.play('click');
      if (dx > 0) opts.onSwipeRight?.();
      else opts.onSwipeLeft?.();
    }
    lockedAxis = null;
  };

  el.addEventListener('touchend', (e: TouchEvent) => {
    const t = e.changedTouches[0];
    if (t) finish(t.clientX);
  }, { passive: true });

  el.addEventListener('touchcancel', () => {
    active = false;
    lockedAxis = null;
    el.style.transform = '';
  }, { passive: true });
}

export interface HorizontalSwipeOptions {
  thresholdPx?: number;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
}

/**
 * Horizontal pane/day swipe with edge-guard for multi-step views (e.g. Read passes, Habits days).
 */
export function attachHorizontalSwipe(el: HTMLElement, opts: HorizontalSwipeOptions): void {
  const threshold = opts.thresholdPx ?? 64;
  let startX = 0;
  let startY = 0;
  let active = false;

  el.addEventListener('touchstart', (e: TouchEvent) => {
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX <= EDGE_GUARD_PX || t.clientX >= window.innerWidth - EDGE_GUARD_PX) return;
    if ((e.target as HTMLElement)?.closest('input, textarea, select')) return;
    startX = t.clientX;
    startY = t.clientY;
    active = true;
  }, { passive: true });

  el.addEventListener('touchend', (e: TouchEvent) => {
    if (!active) return;
    active = false;
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.3) {
      HapticEngine.trigger('selection');
      AudioSynthesizer.play('click');
      if (dx < 0) opts.onSwipeLeft?.();
      else opts.onSwipeRight?.();
    }
  }, { passive: true });
}

export interface HoldButtonOptions {
  holdMs?: number;
  onHoldStart?: () => void;
  onHoldEnd?: () => void;
  onTap?: () => void;
}

/**
 * Hold-to-speak / morphing CTA gesture: short tap triggers onTap;
 * press-and-hold >= holdMs triggers onHoldStart and release triggers onHoldEnd.
 */
export function attachHoldButton(btn: HTMLElement, opts: HoldButtonOptions): void {
  const holdMs = opts.holdMs ?? 280;
  let timer: number | null = null;
  let held = false;

  btn.classList.add('ui-hold-target');
  btn.addEventListener('contextmenu', (e) => e.preventDefault());

  const clear = () => {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
  };

  btn.addEventListener('pointerdown', (e: PointerEvent) => {
    if (e.button !== 0) return;
    held = false;
    clear();
    timer = window.setTimeout(() => {
      held = true;
      btn.classList.add('is-holding');
      HapticEngine.trigger('selection');
      opts.onHoldStart?.();
    }, holdMs);
  });

  const end = () => {
    clear();
    if (held) {
      held = false;
      btn.classList.remove('is-holding');
      HapticEngine.trigger('selection');
      opts.onHoldEnd?.();
    }
  };

  btn.addEventListener('pointerup', end);
  btn.addEventListener('pointercancel', end);
  btn.addEventListener('click', (e) => {
    if (held) {
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    opts.onTap?.();
  });
}

export interface WheelScrubOptions {
  stepPx?: number;
  onStep: (delta: -1 | 1) => void;
}

/**
 * Vertical scrub/wheel gesture on a picker pill: dragging vertically steps values
 * with haptic ticks while preserving normal tap-to-open-sheet behavior.
 */
export function attachWheelScrub(el: HTMLElement, opts: WheelScrubOptions): void {
  const stepPx = opts.stepPx ?? 24;
  const deadzonePx = 12;
  let startY = 0;
  let accumY = 0;
  let scrubbed = false;
  let active = false;

  el.style.touchAction = 'none';

  el.addEventListener('touchstart', (e: TouchEvent) => {
    if (e.touches.length !== 1) return;
    startY = e.touches[0].clientY;
    accumY = 0;
    scrubbed = false;
    active = true;
  }, { passive: true });

  el.addEventListener('touchmove', (e: TouchEvent) => {
    if (!active || e.touches.length !== 1) return;
    const curY = e.touches[0].clientY;
    const dy = curY - startY;
    if (!scrubbed && Math.abs(dy) < deadzonePx) return;
    if (Math.abs(dy - accumY) >= stepPx) {
      const dir: -1 | 1 = dy > accumY ? 1 : -1;
      accumY = dy;
      scrubbed = true;
      HapticEngine.trigger('selection');
      opts.onStep(dir);
    }
  }, { passive: true });

  el.addEventListener('touchend', () => {
    active = false;
  }, { passive: true });

  el.addEventListener('click', (e) => {
    if (scrubbed) {
      scrubbed = false;
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
}

export interface AutoEvaluateOptions {
  delayMs?: number;
  minChars?: number;
  barHost: HTMLElement;
  cancelLabel: string;
  onTrigger: () => void;
}

/**
 * Auto-evaluate after typing pauses for delayMs, showing a thin countdown bar
 * that cancels in 1 tap.
 */
export function attachAutoEvaluate(input: HTMLTextAreaElement | HTMLInputElement, opts: AutoEvaluateOptions): () => void {
  const delay = opts.delayMs ?? 1500;
  const minChars = opts.minChars ?? 8;
  let timer: number | null = null;
  let lastEvaluatedText = '';
  let isEvaluating = false;

  const bar = document.createElement('button');
  bar.type = 'button';
  bar.className = 'ui-auto-eval-bar';
  bar.hidden = true;
  bar.setAttribute('aria-label', opts.cancelLabel);
  bar.innerHTML = `<span class="ui-auto-eval-fill"></span><span class="ui-auto-eval-text">${opts.cancelLabel}</span>`;
  opts.barHost.appendChild(bar);

  const cancel = () => {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
    bar.hidden = true;
    bar.classList.remove('is-counting');
  };

  bar.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    cancel();
  });

  const onInput = () => {
    cancel();
    const trimmed = input.value.trim();
    if (trimmed.length < minChars) return;
    if (trimmed === lastEvaluatedText || isEvaluating) return;
    bar.hidden = false;
    // Restart CSS countdown animation
    void bar.offsetWidth;
    bar.classList.add('is-counting');
    timer = window.setTimeout(() => {
      const seen = bar.getClientRects().length > 0;
      cancel();
      if (!seen) return; // Hidden behind the keyboard: never submit without a visible countdown
      isEvaluating = true;
      lastEvaluatedText = input.value.trim();
      try {
        opts.onTrigger();
      } finally {
        isEvaluating = false;
      }
    }, delay);
  };

  input.addEventListener('input', onInput);
  return cancel;
}

export interface TapContentOptions {
  longPressMs?: number;
  onTap: (target: HTMLElement) => void;
  onLongPress?: (target: HTMLElement) => void;
}

/**
 * Tap content to hear/act; long-press for secondary action (save/lookup).
 */
export function attachTapContent(container: HTMLElement, selector: string, opts: TapContentOptions): void {
  const longMs = opts.longPressMs ?? 450;
  let timer: number | null = null;
  let longTriggered = false;

  const clear = () => {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
  };

  container.addEventListener('pointerdown', (e: PointerEvent) => {
    const target = (e.target as HTMLElement)?.closest(selector) as HTMLElement | null;
    if (!target) return;
    longTriggered = false;
    clear();
    if (opts.onLongPress) {
      timer = window.setTimeout(() => {
        longTriggered = true;
        HapticEngine.trigger('selection');
        opts.onLongPress?.(target);
      }, longMs);
    }
  });

  container.addEventListener('pointerup', clear);
  container.addEventListener('pointercancel', clear);
  container.addEventListener('click', (e) => {
    const target = (e.target as HTMLElement)?.closest(selector) as HTMLElement | null;
    if (!target) return;
    if (longTriggered) {
      longTriggered = false;
      e.preventDefault();
      e.stopImmediatePropagation();
      return;
    }
    opts.onTap(target);
  });
}

/**
 * Render thin dot indicator for swipeable multi-pane views (<= 6 dots).
 */
export function renderDotIndicator(total: number, activeIndex: number): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'ui-dot-indicator';
  wrap.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < total; i++) {
    const dot = document.createElement('span');
    dot.className = `ui-dot${i === activeIndex ? ' is-active' : ''}`;
    wrap.appendChild(dot);
  }
  return wrap;
}

/**
 * iOS-style elastic rubber-band overscroll for vertical scroll containers on Android/WebView.
 * Pulls only when already at top (scrollTop <= 0) or bottom (scrollTop + clientHeight >= scrollHeight - 1),
 * springs back smoothly on release, and clears transform/transition at rest.
 */
export function attachElasticScroll(container: HTMLElement): void {
  let startX = 0;
  let startY = 0;
  let pulling = false;
  let pullOffset = 0;
  let directionLocked: 'x' | 'y' | null = null;
  let innerScroller: HTMLElement | null = null;

  const isReducedMotion = (): boolean =>
    document.documentElement.dataset.motion === 'reduce' ||
    (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const findInnerVerticalScroller = (target: EventTarget | null): HTMLElement | null => {
    let el = target as HTMLElement | null;
    while (el && el !== container) {
      if (el.scrollHeight > el.clientHeight + 2) {
        const oy = getComputedStyle(el).overflowY;
        if (oy === 'auto' || oy === 'scroll') return el;
      }
      el = el.parentElement;
    }
    return null;
  };

  const resetTransform = (animate: boolean): void => {
    if (!pulling && pullOffset === 0) return;
    pulling = false;
    pullOffset = 0;
    if (animate) {
      container.style.transition = 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1)';
      container.style.transform = 'translate3d(0, 0, 0)';
      const cleanup = () => {
        if (!pulling && pullOffset === 0) {
          container.style.transition = '';
          container.style.transform = '';
        }
        container.removeEventListener('transitionend', cleanup);
      };
      container.addEventListener('transitionend', cleanup);
      window.setTimeout(cleanup, 400);
    } else {
      container.style.transition = '';
      container.style.transform = '';
    }
  };

  container.addEventListener('touchstart', (e: TouchEvent) => {
    if (e.touches.length !== 1 || isReducedMotion()) return;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    directionLocked = null;
    pullOffset = 0;
    innerScroller = findInnerVerticalScroller(e.target);
    if (pulling) {
      container.style.transition = '';
    }
  }, { passive: true });

  container.addEventListener('touchmove', (e: TouchEvent) => {
    if (e.touches.length !== 1 || isReducedMotion()) return;
    if (innerScroller) return;

    const dx = e.touches[0].clientX - startX;
    const dy = e.touches[0].clientY - startY;

    if (!directionLocked) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      directionLocked = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }
    if (directionLocked === 'x') return;

    const atTop = container.scrollTop <= 0;
    const atBottom = container.scrollTop + container.clientHeight >= container.scrollHeight - 1;

    if ((atTop && dy > 0) || (atBottom && dy < 0)) {
      pulling = true;
      const maxPull = 64;
      const damped = (Math.abs(dy) / (1 + Math.abs(dy) / 140)) * 0.55;
      pullOffset = (dy > 0 ? 1 : -1) * Math.min(maxPull, damped);
      container.style.transition = 'none';
      container.style.transform = `translate3d(0, ${pullOffset.toFixed(1)}px, 0)`;
    } else if (pulling) {
      resetTransform(false);
    }
  }, { passive: true });

  container.addEventListener('touchend', () => resetTransform(true), { passive: true });
  container.addEventListener('touchcancel', () => resetTransform(true), { passive: true });
}

export interface TabSwipeOptions {
  canSwipe: () => boolean;
  onNextTab: () => void;
  onPrevTab: () => void;
  thresholdPx?: number;
}

/**
 * ViewPager-style horizontal swipe between root hub tabs.
 * Guards against OS edge-back, open modals/drawers, Star Map rotation, and horizontal rails.
 */
export function attachTabSwipe(container: HTMLElement, opts: TabSwipeOptions): void {
  const threshold = opts.thresholdPx ?? 72;
  let startX = 0;
  let startY = 0;
  let active = false;

  const hasOpenOverlay = (): boolean =>
    Boolean(
      document.querySelector(
        '.completion-modal-overlay, .hud-modal-overlay, .mobile-action-sheet-overlay, .fb-menu-drawer-overlay, .ios-hub-help-overlay'
      )
    );

  const hasHorizontalScrollerAncestor = (target: EventTarget | null): boolean => {
    let el = target as HTMLElement | null;
    while (el && el !== container) {
      if (
        el.classList.contains('skyrim-constellation-svg-wrap') ||
        el.classList.contains('atomic-card-perspective-wrapper') ||
        el.classList.contains('day-picker-track') ||
        el.classList.contains('ios-quick-rail')
      ) {
        return true;
      }
      if (el.scrollWidth > el.clientWidth + 2) {
        const ox = getComputedStyle(el).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
      el = el.parentElement;
    }
    return false;
  };

  container.addEventListener('touchstart', (e: TouchEvent) => {
    if (e.touches.length !== 1 || !opts.canSwipe() || hasOpenOverlay()) return;
    const touch = e.touches[0];
    if (touch.clientX <= EDGE_GUARD_PX || touch.clientX >= window.innerWidth - EDGE_GUARD_PX) return;
    if ((e.target as HTMLElement)?.closest('input, textarea, select, [role="slider"]')) return;
    if (hasHorizontalScrollerAncestor(e.target)) return;
    startX = touch.clientX;
    startY = touch.clientY;
    active = true;
  }, { passive: true });

  container.addEventListener('touchend', (e: TouchEvent) => {
    if (!active) return;
    active = false;
    if (hasOpenOverlay()) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.45) {
      HapticEngine.trigger('selection');
      AudioSynthesizer.play('click');
      if (dx < 0) opts.onNextTab();
      else opts.onPrevTab();
    }
  }, { passive: true });

  container.addEventListener('touchcancel', () => {
    active = false;
  }, { passive: true });
}
