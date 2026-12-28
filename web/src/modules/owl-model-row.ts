import { t } from '../core/i18n';
import {
  canDownloadPhoneModel,
  cancelPhoneModelDownload,
  choosePhoneModel,
  type DownloadableModel,
  downloadPhoneModel,
  onPhoneModelChange,
  phoneModel,
  removePhoneModel,
} from '../core/model-link';
import { escapeHtml } from '../utils/html';

const PROBLEMS = ['space', 'not_model', 'download_failed', 'failed'];

const DOWNLOADS: readonly DownloadableModel[] = ['e2b', 'e4b'];

const formatGb = (bytes = 0): string => (bytes / 1e9).toFixed(1);

/** Where the learner downloads or imports Cô Cú's AI model file. Null when this device cannot run one. */
export function renderOwlModelRow(onChange: () => void): HTMLElement | null {
  if (!phoneModel()) return null;
  const row = document.createElement('div');
  row.className = 'owl-model';
  let problem = '';
  let sure = false;

  const draw = (): void => {
    const model = phoneModel();
    if (!model) return;
    const isDownloading = typeof model.downloading === 'number' && model.downloading >= 0;
    const isImporting = model.importing >= 0;
    const dlPct = isDownloading ? model.downloading! : 0;
    const dlDone = formatGb(model.downloadDone);
    const dlTotal = formatGb(model.downloadTotal);
    const size = formatGb(model.bytes);

    const text = isDownloading
      ? t('model.downloading', { pct: dlPct, done: dlDone, total: dlTotal })
      : isImporting
        ? t('model.importing', { pct: model.importing })
        : problem
          ? t(`model.${problem}`)
          : model.name
            ? `<span class="owl-model-name">${escapeHtml(model.name)}</span> · ${size} GB`
            : t('model.none');

    if (isDownloading) {
      row.innerHTML = `
        <p role="status">${text}</p>
        <progress max="100" value="${dlPct}" aria-label="${t('model.download_progress')}"></progress>
        <div class="owl-model-actions">
          <button type="button" data-do="cancel">${t('model.cancel')}</button>
        </div>`;
      return;
    }

    if (isImporting) {
      row.innerHTML = `
        <p role="status">${text}</p>
        <progress max="100" value="${model.importing}" aria-label="${t('model.progress')}"></progress>`;
      return;
    }

    const canDl = canDownloadPhoneModel();
    const isInstalled = (which: DownloadableModel): boolean => model.name.toLowerCase().startsWith(`gemma-4-${which}-it-qat`);
    const downloads = canDl
      ? DOWNLOADS.map(w => `<button type="button" data-do="download" data-model="${w}">${t(isInstalled(w) ? 'model.redownload' : `model.download_${w}`)}</button>`).join('')
      : '';
    row.innerHTML = `
      <p role="status">${text}</p>
      <div class="owl-model-actions">
        ${downloads}
        <button type="button" data-do="choose">${t(model.name ? 'model.change' : 'model.add')}</button>
        ${model.name ? `<button type="button" data-do="remove">${t(sure ? 'model.remove_sure' : 'model.remove')}</button>` : ''}
      </div>
      ${canDl && !isInstalled('e4b') ? `<p>${t('model.e4b_note')}</p>` : ''}`;
  };

  row.addEventListener('click', e => {
    const button = (e.target as HTMLElement).closest<HTMLElement>('button');
    const what = button?.dataset.do;
    if (what === 'download') {
      problem = '';
      sure = false;
      downloadPhoneModel(button!.dataset.model as DownloadableModel);
      draw();
    }
    if (what === 'cancel') {
      cancelPhoneModelDownload();
    }
    if (what === 'choose') {
      problem = '';
      sure = false;
      draw();
      choosePhoneModel();
    }
    if (what === 'remove') {
      if (sure) return removePhoneModel();
      sure = true;
      draw();
      row.querySelector<HTMLElement>('[data-do="remove"]')?.focus();
    }
  });

  const off = onPhoneModelChange((type, text) => {
    if (!row.isConnected) return off();
    if (type === 'cancelled') {
      problem = '';
      draw();
      return;
    }
    problem = type === 'error' ? (PROBLEMS.includes(text) ? text : 'failed') : '';
    if (type === 'done') {
      off();
      onChange();
    } else {
      draw();
    }
  });

  draw();
  return row;
}
