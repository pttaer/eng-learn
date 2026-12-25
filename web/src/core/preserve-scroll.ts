/** After an answer, bring the explanation above the main button. */
export function revealAnswer(el: Element | null | undefined): void {
  const calm = document.documentElement.dataset.motion === 'reduce' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  requestAnimationFrame(() => el?.scrollIntoView({ block: 'nearest', behavior: calm ? 'instant' : 'smooth' }));
}

/** A new question, step or card always starts at its top. */
export function scrollPageTop(): void {
  document.getElementById('workspace-mount')?.scrollTo({ top: 0, behavior: 'instant' });
}

/**
 * Preserve scroll offsets on a component and its scrollable ancestors across synchronous
 * innerHTML re-renders so in-place taps (arrows, toggles, dots, options) never jump to top.
 */
export function withPreservedScroll(hostEl: HTMLElement | null, fn: () => void): void {
  const saved: Array<{ el: Element; top: number; left: number }> = [];
  if (typeof document !== 'undefined' && hostEl) {
    let cur: Element | null = hostEl;
    while (cur) {
      if (cur.scrollTop > 0 || cur.scrollLeft > 0) {
        saved.push({ el: cur, top: cur.scrollTop, left: cur.scrollLeft });
      }
      cur = cur.parentElement;
    }
    const se = document.scrollingElement;
    if (se && (se.scrollTop > 0 || se.scrollLeft > 0) && !saved.some(s => s.el === se)) {
      saved.push({ el: se, top: se.scrollTop, left: se.scrollLeft });
    }
  }

  fn();

  if (saved.length === 0) return;
  const restore = () => {
    for (const s of saved) {
      if (!s.el.isConnected) continue;
      if (s.el.scrollTop !== s.top) s.el.scrollTop = s.top;
      if (s.el.scrollLeft !== s.left) s.el.scrollLeft = s.left;
    }
  };
  restore();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(restore);
  }
}
