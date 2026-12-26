import { t } from '../core/i18n';
import { choosePhoneModel, onPhoneModelChange, phoneModel, removePhoneModel } from '../core/model-link';
import { escapeHtml } from '../utils/html';

const PROBLEMS = ['space', 'not_model', 'failed'];

/** Where the learner gives Cô Cú an AI model file. Null when this device cannot run one. */
export function renderOwlModelRow(onChange: () => void): HTMLElement | null {
  if (!phoneModel()) return null;
  const row = document.createElement('div');
  row.className = 'owl-model';
  let problem = '';
  let sure = false;

  const draw = (): void => {
    const model = phoneModel();
    if (!model) return;
    const size = (model.bytes / 1e9).toFixed(1);
    const text = model.importing >= 0 ? t('model.importing', { pct: model.importing })
      : problem ? t(`model.${problem}`)
      : model.name ? `<span class="owl-model-name">${escapeHtml(model.name)}</span> · ${size} GB` : t('model.none');
    row.innerHTML = `
      <p role="status">${text}</p>
      ${model.importing >= 0 ? `<progress max="100" value="${model.importing}" aria-label="${t('model.progress')}"></progress>` : `
      <div class="owl-model-actions">
        <button type="button" data-do="choose">${t(model.name ? 'model.change' : 'model.add')}</button>
        ${model.name ? `<button type="button" data-do="remove">${t(sure ? 'model.remove_sure' : 'model.remove')}</button>` : ''}
      </div>`}`;
  };
  row.addEventListener('click', e => {
    const what = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset.do;
    if (what === 'choose') { problem = ''; sure = false; draw(); choosePhoneModel(); }
    if (what === 'remove') {
      if (sure) return removePhoneModel();
      sure = true;
      draw();
      row.querySelector<HTMLElement>('[data-do="remove"]')?.focus();
    }
  });
  const off = onPhoneModelChange((type, text) => {
    if (!row.isConnected) return off();
    problem = type === 'error' ? (PROBLEMS.includes(text) ? text : 'failed') : '';
    if (type === 'done') { off(); onChange(); }
    else draw();
  });
  draw();
  return row;
}
