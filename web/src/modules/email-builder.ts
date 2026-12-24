/**
 * Email tab: business email builder. Pick a scenario, slide between informal, neutral and
 * formal versions of the same email, and build a draft by tapping phrase tiles.
 */

import emailData from '../assets/data/email-builder.json';
import { t } from '../core/i18n';
import { icon } from '../utils/icons';
import { AcousticHaptics } from '../core/acoustic-haptics';
import { openBottomSheet } from '../core/mobile-ui-kit';
import { UndoManager } from '../core/undo-manager';

type Register = 'informal' | 'neutral' | 'formal';

interface Tile { category: string; phrase: string; register: Register }
interface Scenario { id: string; title: string; recipient: string; goal: string; registers: Record<Register, string> }

const REGISTERS: Register[] = ['informal', 'neutral', 'formal'];
const getRegisterLabel = (r: Register): string => {
  if (r === 'informal') return t('email.reg_informal', undefined, 'Informal');
  if (r === 'formal') return t('email.reg_formal', undefined, 'Formal');
  return t('email.reg_neutral', undefined, 'Neutral');
};
const CATEGORIES = [
  { id: 'Opening', key: 'email.cat_opening' },
  { id: 'Context', key: 'email.cat_context' },
  { id: 'The ask', key: 'email.cat_ask' },
  { id: 'Softening', key: 'email.cat_softening' },
  { id: 'Sign-off', key: 'email.cat_signoff' },
];

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

const data = emailData as { tiles: Tile[]; scenarios: Scenario[] };

// Kept at module level so the draft and selections survive tab switches within the session.
let scenarioIndex = 0;
let registerIndex = 1;
let draft = '';

function fallbackCopy(text: string): void {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.top = '-9999px';
  ta.style.left = '-9999px';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
  } catch {
    // ignore
  }
  document.body.removeChild(ta);
}

export function renderEmailBuilder(): HTMLElement {
  const root = document.createElement('div');
  root.className = 'email-builder';
  const scenario = data.scenarios[scenarioIndex];
  const register = REGISTERS[registerIndex];

  root.innerHTML = `
    <p class="drill-note">${t('email.goal_label', undefined, 'Goal')}: ${esc(scenario.goal)} • ${t('email.to_label', undefined, 'To')}: ${esc(scenario.recipient)}</p>
    <div style="display: flex; gap: 8px; flex-wrap: wrap;">
      <button type="button" class="ui-filter-pill btn-email-scenario-pill" style="flex: 1; min-width: 180px; justify-content: space-between;">
        <span>${esc(scenario.title)}</span>
        <span>▾</span>
      </button>
      <button type="button" class="ui-filter-pill btn-email-phrases-pill">
        <span>${t('email.phrase_tiles', undefined, 'Phrases')} (${data.tiles.length}) ▾</span>
      </button>
    </div>
    <div class="email-register">
      <label class="drill-kicker" for="email-register-slider">${t('email.tone_label', undefined, 'Tone')}: <span class="drill-mono" data-register-label>${getRegisterLabel(register)}</span></label>
      <input type="range" id="email-register-slider" class="email-slider" min="0" max="2" step="1" value="${registerIndex}" aria-valuetext="${getRegisterLabel(register)}">
      <div class="email-register-scale drill-mono"><span>${t('email.reg_informal', undefined, 'Informal')}</span><span>${t('email.reg_neutral', undefined, 'Neutral')}</span><span>${t('email.reg_formal', undefined, 'Formal')}</span></div>
    </div>
    <pre class="email-sample" data-sample>${esc(scenario.registers[register])}</pre>
    <label class="drill-kicker" for="email-draft">${t('email.your_draft', undefined, 'Your draft')}</label>
    <textarea id="email-draft" class="email-draft" rows="6" placeholder="${t('email.placeholder', undefined, 'Tap Phrases to build your email')}">${esc(draft)}</textarea>
    <div class="drill-actions" style="display: flex; flex-direction: row; gap: 8px; align-items: center; flex-wrap: wrap;">
      <button type="button" class="ui-primary-cta" data-copy style="flex: 1; min-height: 44px;">
        <span class="copy-icon" aria-hidden="true" style="display: inline-flex;">${icon('copy', 16)}</span>
        <span class="copy-label">${t('email.copy_draft', undefined, 'Copy draft')}</span>
      </button>
      <button type="button" class="drill-btn drill-btn-ghost" data-clear style="min-height: 44px;">${t('email.clear_draft', undefined, 'Clear draft')}</button>
      <span class="email-copy-feedback" aria-live="polite" style="font-size: var(--font-kicker); font-family: var(--font-mono); color: var(--accent-gold); opacity: 0; transition: opacity 0.2s ease;"></span>
    </div>`;

  root.querySelector('.btn-email-scenario-pill')?.addEventListener('click', () => {
    AcousticHaptics.tap();
    openBottomSheet({
      title: t('email.scenario_chips_aria', undefined, 'Select scenario'),
      items: data.scenarios.map((s, i) => ({
        id: s.id,
        label: s.title,
        subtitle: `${s.recipient} · ${s.goal}`,
        active: i === scenarioIndex,
        onSelect: () => {
          scenarioIndex = i;
          rerender(root);
        },
      })),
    });
  });

  root.querySelector('.btn-email-phrases-pill')?.addEventListener('click', () => {
    AcousticHaptics.tap();
    openBottomSheet({
      title: t('email.phrase_tiles', undefined, 'Phrase tiles'),
      items: data.tiles.map((tile, idx) => ({
        id: `tile-${idx}`,
        label: tile.phrase,
        subtitle: `${t(CATEGORIES.find(c => c.id === tile.category)?.key || '', undefined, tile.category)} · ${tile.register}`,
        onSelect: () => {
          const area = root.querySelector('#email-draft') as HTMLTextAreaElement;
          draft = (draft ? draft.replace(/\s*$/, ' ') : '') + tile.phrase;
          if (area) {
            area.value = draft;
            area.focus();
          }
        },
      })),
    });
  });

  root.addEventListener('click', e => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-scenario], [data-phrase], [data-clear], [data-copy]');
    if (!target) return;
    if (target.dataset.scenario !== undefined) {
      AcousticHaptics.tap();
      scenarioIndex = Number(target.dataset.scenario);
      rerender(root);
      return;
    }
    if (target.dataset.phrase !== undefined) {
      AcousticHaptics.tap();
      const area = root.querySelector('#email-draft') as HTMLTextAreaElement;
      draft = (draft ? draft.replace(/\s*$/, ' ') : '') + target.dataset.phrase;
      area.value = draft;
      area.focus();
      return;
    }
    if (target.dataset.copy !== undefined) {
      const area = root.querySelector('#email-draft') as HTMLTextAreaElement;
      const textToCopy = (area ? area.value : draft) || draft;
      if (!textToCopy.trim()) {
        AcousticHaptics.nudge();
        return;
      }
      const copyBtn = root.querySelector('[data-copy]') as HTMLElement | null;
      const copyIcon = copyBtn?.querySelector('.copy-icon') as HTMLElement | null;
      const copyLabel = copyBtn?.querySelector('.copy-label') as HTMLElement | null;
      const feedback = root.querySelector('.email-copy-feedback') as HTMLElement | null;

      const onSuccess = () => {
        AcousticHaptics.chime();
        if (copyIcon) copyIcon.innerHTML = icon('check', 16);
        if (copyLabel) copyLabel.textContent = t('email.copied', undefined, 'Copied!');
        if (feedback) {
          feedback.textContent = `✓ ${t('email.copied', undefined, 'Copied!')}`;
          feedback.style.opacity = '1';
        }
        setTimeout(() => {
          if (copyIcon) copyIcon.innerHTML = icon('copy', 16);
          if (copyLabel) copyLabel.textContent = t('email.copy_draft', undefined, 'Copy draft');
          if (feedback) feedback.style.opacity = '0';
        }, 2000);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textToCopy).then(onSuccess).catch(() => {
          fallbackCopy(textToCopy);
          onSuccess();
        });
      } else {
        fallbackCopy(textToCopy);
        onSuccess();
      }
      return;
    }
    if (target.dataset.clear !== undefined) {
      AcousticHaptics.tap();
      if (!draft.trim()) return;
      const cleared = draft;
      const setDraft = (text: string) => {
        draft = text;
        const area = document.querySelector<HTMLTextAreaElement>('#email-draft');
        if (area) area.value = text;
      };
      setDraft('');
      UndoManager.register(t('mediation.draft_cleared', undefined, 'Draft cleared'), () => setDraft(cleared));
      return;
    }
  });

  root.addEventListener('input', e => {
    const target = e.target as HTMLElement;
    if (target.id === 'email-draft') {
      draft = (target as HTMLTextAreaElement).value;
    } else if (target.id === 'email-register-slider') {
      // Update in place so the slider keeps focus while dragging.
      registerIndex = Number((target as HTMLInputElement).value);
      const register = REGISTERS[registerIndex];
      (target as HTMLInputElement).setAttribute('aria-valuetext', getRegisterLabel(register));
      (root.querySelector('[data-register-label]') as HTMLElement).textContent = getRegisterLabel(register);
      (root.querySelector('[data-sample]') as HTMLElement).textContent = data.scenarios[scenarioIndex].registers[register];
    }
  });

  return root;
}

function rerender(root: HTMLElement): void {
  const parent = root.parentElement;
  const fresh = renderEmailBuilder();
  if (parent) parent.replaceChild(fresh, root);
}
