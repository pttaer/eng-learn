import { t } from '../core/i18n';
import { cancelSpeechPackDownload, downloadSpeechPack, onSpeechPackChange, removeSpeechPack, speechPack } from '../core/model-link';

/** Where the learner downloads or removes what Cô Cú hears and speaks with. Null when this device cannot run it. */
export function renderOwlPackRow(onChange: () => void): HTMLElement | null {
  if (!speechPack()) return null;
  const row = document.createElement('div');
  row.className = 'owl-model';
  let problem = '';
  let sure = false;

  const draw = (): void => {
    const pack = speechPack();
    if (!pack) return;
    if (pack.downloading >= 0) {
      row.innerHTML = `
        <p role="status">${t('pack.downloading', { pct: pack.downloading })}</p>
        <progress max="100" value="${pack.downloading}" aria-label="${t('pack.progress')}"></progress>
        <div class="owl-model-actions"><button type="button" data-do="cancel">${t('model.cancel')}</button></div>`;
      return;
    }
    row.innerHTML = `
      <p role="status">${t(problem || (pack.ready ? 'pack.ready' : 'pack.missing'))}</p>
      <div class="owl-model-actions">
        ${pack.ready
          ? `<button type="button" data-do="remove">${t(sure ? 'model.remove_sure' : 'pack.remove')}</button>`
          : `<button type="button" data-do="download">${t('pack.download', { size: Math.round(pack.bytes / 1e6) })}</button>`}
      </div>`;
  };

  row.addEventListener('click', e => {
    const what = (e.target as HTMLElement).closest<HTMLElement>('button')?.dataset.do;
    if (what === 'cancel') return cancelSpeechPackDownload();
    if (what === 'download') {
      problem = '';
      downloadSpeechPack();
      draw();
    }
    if (what === 'remove') {
      if (sure) return removeSpeechPack();
      sure = true;
      draw();
      row.querySelector<HTMLElement>('[data-do="remove"]')?.focus();
    }
  });

  const off = onSpeechPackChange((type, text) => {
    if (!row.isConnected) return off();
    if (type === 'done' || type === 'removed') {
      off();
      onChange();
      return;
    }
    problem = type === 'error' ? `pack.${text === 'space' ? 'space' : 'download_failed'}` : '';
    draw();
  });

  draw();
  return row;
}
