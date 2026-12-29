import { t } from '../core/i18n';
import { onPhoneModelChange, onSpeechPackChange, phoneModel, speechPack } from '../core/model-link';
import { NotificationEngine } from '../core/notification-engine';

const PILL_ID = 'owl-download-pill';

/** The row with the progress bar already tells the learner, and the pill would lie over it. */
const isRowInView = (): boolean => [...document.querySelectorAll<HTMLElement>('.owl-model progress')]
  .some(bar => bar.offsetParent !== null && bar.closest('details')?.open !== false);

/**
 * Non-blocking floating status pill shown across all tabs while Miss Owl's voice
 * or AI model downloads in the background, so learners can roam the app without waiting.
 */
export function initOwlDownloadPill(): void {
  if (!phoneModel() && !speechPack()) return;
  let pill: HTMLButtonElement | null = null;

  const ensurePill = (): HTMLButtonElement => {
    if (pill && pill.isConnected) return pill;
    const btn = document.createElement('button');
    btn.id = PILL_ID;
    btn.type = 'button';
    btn.setAttribute('role', 'status');
    btn.setAttribute('aria-live', 'polite');
    btn.style.cssText = [
      'position:fixed',
      'left:12px',
      'bottom:calc(var(--safe-bottom-dock, 84px) + env(safe-area-inset-bottom, 0px) + 12px)',
      'z-index:var(--z-toast, 2500)',
      'min-height:44px',
      'max-width:calc(100vw - 24px)',
      'display:inline-flex',
      'align-items:center',
      'gap:8px',
      'padding:8px 14px',
      'border-radius:9999px',
      'border:1px solid var(--border-hairline, rgba(255,255,255,0.16))',
      'background:var(--surface-card, rgba(17,22,34,0.95))',
      'color:var(--ink-primary, #f1f5f9)',
      'font-size:13px',
      'font-weight:600',
      'box-shadow:var(--shadow-ambient, 0 8px 24px rgba(0,0,0,0.35))',
      'cursor:pointer',
      'white-space:nowrap',
      'overflow:hidden',
      'text-overflow:ellipsis',
    ].join(';');
    btn.addEventListener('click', () => {
      if (window.location.hash !== '#settings') window.location.hash = '#settings';
    });
    document.body.appendChild(btn);
    pill = btn;
    return btn;
  };

  const removePill = (): void => {
    if (pill) {
      pill.remove();
      pill = null;
    }
  };

  /** One pill, also when both are on their way: the smaller one first. */
  const sync = (): void => {
    const pack = speechPack()?.downloading ?? -1;
    const pct = pack >= 0 ? pack : phoneModel()?.downloading ?? -1;
    if (pct < 0 || isRowInView()) {
      removePill();
      return;
    }
    const el = ensurePill();
    el.textContent = t(pack >= 0 ? 'pack.pill' : 'model.pill_downloading', { pct });
    el.setAttribute('aria-label', t(pack >= 0 ? 'pack.pill_aria' : 'model.pill_open_aria', { pct }));
  };
  const say = (key: string): void => { NotificationEngine.showToast(t(key), '', null); };

  sync();

  onPhoneModelChange((type, text) => {
    if (type === 'error' && isRowInView()) return removePill();
    sync();
    if (type === 'done') say('model.download_ready');
    else if (type === 'error') say(`model.${text === 'space' || text === 'not_model' || text === 'download_failed' ? text : 'failed'}`);
  });
  onSpeechPackChange((type, text) => {
    if (type === 'error' && isRowInView()) return removePill();
    sync();
    if (type === 'done') say('pack.done');
    else if (type === 'error') say(text === 'space' ? 'pack.space' : 'pack.download_failed');
  });
}
