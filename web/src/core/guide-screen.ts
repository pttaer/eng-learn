import { AudioSynthesizer } from './audio-synthesizer';
import { backStack } from './back-stack';
import { escapeHtml } from '../utils/html';
import { owl, OwlMood } from '../utils/owl';

export interface GuideScreenOptions {
  title: string;
  body: string;
  /** Trusted markup shown under the text, such as a before/after example. */
  extraHtml?: string;
  mood?: OwlMood;
  okLabel: string;
  onOk?: () => void;
  /** A second, quieter choice. */
  laterLabel?: string;
  /** Runs when the learner takes the second choice, after onClose. */
  onLater?: () => void;
  /** Runs however the page is closed by the learner, but not when the app moves to another screen. */
  onClose?: () => void;
}

/**
 * One full-screen page in which Cô Cú explains something. The caller adds it to the document.
 * It covers the app until the learner answers, so keep the text to a few lines.
 */
export function renderGuideScreen(opts: GuideScreenOptions): HTMLElement {
  const page = document.createElement('div');
  page.className = 'ios-hub-help-overlay ios-advisor-popup tip-screen';
  page.setAttribute('role', 'dialog');
  page.setAttribute('aria-modal', 'true');
  page.setAttribute('aria-label', opts.title);
  page.tabIndex = -1;
  page.innerHTML = `
    <div class="tip-scroll">
      <div class="tip-art">${owl({ mood: opts.mood ?? 'reading' })}</div>
      <div class="tip-text">
        <h2 class="ios-hub-help-title">${escapeHtml(opts.title).replace(/(\d)-(?=\d)/g, '$1\u2060-\u2060')}</h2>
        <p class="ios-hub-help-intro">${escapeHtml(opts.body)}</p>
        ${opts.extraHtml ?? ''}
      </div>
    </div>
    <div class="tip-actions">
      <button type="button" class="ios-hub-help-ok">${escapeHtml(opts.okLabel)}</button>
      ${opts.laterLabel ? `<button type="button" class="tip-later">${escapeHtml(opts.laterLabel)}</button>` : ''}
    </div>
  `;

  const previousFocus = document.activeElement as HTMLElement | null;
  const detach = (): void => {
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('hashchange', onRouteChange);
    backStack.remove('guide-screen');
    page.remove();
  };
  const close = (): void => {
    detach();
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    opts.onClose?.();
  };
  const onRouteChange = (): void => detach();
  const onKey = (e: KeyboardEvent): void => {
    if (!page.isConnected) return detach();
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') {
      // Keep focus on this page while it covers the app
      const buttons = Array.from(page.querySelectorAll('button'));
      const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
      e.preventDefault();
      buttons[e.shiftKey ? (at <= 0 ? buttons.length - 1 : at - 1) : (at + 1) % buttons.length].focus();
    }
    // Practice screens have their own keys; they must not react behind this page
    e.stopPropagation();
  };

  document.addEventListener('keydown', onKey, true);
  window.addEventListener('hashchange', onRouteChange);
  backStack.push('guide-screen', () => {
    close();
    return true;
  });

  const ok = page.querySelector<HTMLButtonElement>('.ios-hub-help-ok')!;
  ok.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    close();
    opts.onOk?.();
  });
  page.querySelector('.tip-later')?.addEventListener('click', () => {
    AudioSynthesizer.play('click');
    close();
    opts.onLater?.();
  });
  requestAnimationFrame(() => page.focus({ preventScroll: true }));
  return page;
}
