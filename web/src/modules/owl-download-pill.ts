import { t } from '../core/i18n';
import { onPhoneModelChange, phoneModel } from '../core/model-link';
import { NotificationEngine } from '../core/notification-engine';

const PILL_ID = 'owl-download-pill';

/**
 * Non-blocking floating status pill shown across all tabs while Miss Owl's AI model
 * downloads in the background, so learners can roam the app without waiting.
 */
export function initOwlDownloadPill(): void {
  if (!phoneModel()) return;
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

  const sync = (pctOverride?: number): void => {
    const model = phoneModel();
    const pct = typeof pctOverride === 'number'
      ? pctOverride
      : (typeof model?.downloading === 'number' ? model.downloading : -1);
    if (pct < 0) {
      removePill();
      return;
    }
    const el = ensurePill();
    el.textContent = t('model.pill_downloading', { pct });
    el.setAttribute('aria-label', t('model.pill_open_aria', { pct }));
  };

  sync();

  onPhoneModelChange((type, text) => {
    if (type === 'progress') {
      const model = phoneModel();
      if (typeof model?.downloading === 'number' && model.downloading >= 0) {
        const parsed = Number(text);
        sync(Number.isFinite(parsed) ? parsed : model.downloading);
      } else {
        removePill();
      }
      return;
    }
    removePill();
    if (type === 'done') {
      NotificationEngine.showToast(t('model.download_ready'), '', null);
    } else if (type === 'error') {
      const key = text === 'space' || text === 'not_model' || text === 'download_failed' ? text : 'failed';
      NotificationEngine.showToast(t(`model.${key}`), '', null);
    }
  });
}
