/** New content replaced the old in place: show it from its start, not from where the learner had scrolled to. */
export function showFromTop(from: Element): void {
  for (let el: Element | null = from; el; el = el.parentElement) {
    if (el.scrollTop > 0) el.scrollTop = 0;
  }
  window.scrollTo(0, 0);
}
