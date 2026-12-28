import { AudioSynthesizer } from '../core/audio-synthesizer';
import { backStack } from '../core/back-stack';
import { HapticEngine } from '../core/haptic-engine';
import { t } from '../core/i18n';
import { SavedWordEntry, listSavedWords, unsaveWord } from '../core/saved-words';
import { UndoManager } from '../core/undo-manager';
import { dayGroupsHtml, filterBarHtml, formatDate, rememberDayToggle } from '../utils/day-groups';
import { escapeHtml } from '../utils/html';
import { icon } from '../utils/icons';
import { owl } from '../utils/owl';

type Filter = 'all' | 'due' | 'known';

const isDue = (w: SavedWordEntry): boolean => !w.card || w.card.dueDate <= Date.now();
const isKnown = (w: SavedWordEntry): boolean => !isDue(w) && w.card!.repetitions > 0;

/** Lower case without tone marks, so "nghia" finds "nghĩa". */
const plain = (text: string): string =>
  text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');

/** Every word the learner saved from the dictionary or the reader: look one up, hear it, or take it out. */
export function openSavedWords(onClose: () => void): void {
  if (document.querySelector('.saved-words')) return;
  const previousFocus = document.activeElement as HTMLElement | null;
  const opened = new Map<string, boolean>();
  let filter: Filter = 'all';

  const page = document.createElement('div');
  page.className = 'ios-hub-help-overlay ios-advisor-popup tip-screen owl-history saved-words';
  page.setAttribute('role', 'dialog');
  page.setAttribute('aria-modal', 'true');
  page.setAttribute('aria-label', t('saved.title'));
  page.tabIndex = -1;
  page.innerHTML = `
    <div class="owl-history-bar">
      <button type="button" class="owl-history-icon" data-do="back" aria-label="${t('common.back')}">${icon('chevronLeft', 22)}</button>
      <h2 class="owl-history-title">${t('saved.title')}</h2>
    </div>
    <div class="tip-scroll owl-history-scroll">
      <div class="owl-history-list">
        <input type="search" class="saved-words-search" placeholder="${t('saved.search')}" aria-label="${t('saved.search')}"
          autocomplete="off" autocapitalize="off" spellcheck="false">
        <div class="owl-history-list saved-words-list"></div>
      </div>
    </div>`;
  const search = page.querySelector<HTMLInputElement>('.saved-words-search')!;
  const list = page.querySelector<HTMLElement>('.saved-words-list')!;

  const rowHtml = (w: SavedWordEntry): string => `
    <div class="owl-history-item" role="listitem">
      <div class="saved-words-text">
        <p class="saved-words-word" lang="en">${escapeHtml(w.word)}</p>
        <p class="saved-words-meaning">${escapeHtml(w.vietnamese || w.definition)}</p>
        <p class="saved-words-when">${escapeHtml(isDue(w) ? t('saved.due_now') : t('saved.next', { date: formatDate(w.card!.dueDate) }))}</p>
      </div>
      <button type="button" class="owl-history-del" data-say="${escapeHtml(w.word)}" aria-label="${escapeHtml(t('saved.listen', { word: w.word }))}">${icon('volume', 20)}</button>
      <button type="button" class="owl-history-del" data-remove="${escapeHtml(w.id)}" aria-label="${escapeHtml(t('saved.remove', { word: w.word }))}">${icon('trash', 18)}</button>
    </div>`;

  const render = (): void => {
    const words = listSavedWords();
    search.hidden = words.length === 0;
    if (!words.length) {
      list.innerHTML = `
        <div class="owl-history-empty" data-mood="curious">
          ${owl()}
          <p class="owl-history-empty-title">${t('saved.empty_title')}</p>
          <p class="owl-history-empty-desc">${t('saved.empty_desc')}</p>
        </div>`;
      return;
    }
    // A filter is there only when it would leave something out and something in
    const some = (test: (w: SavedWordEntry) => boolean) => words.some(test) && !words.every(test);
    const options: Array<{ id: Filter; label: string }> = [{ id: 'all', label: t('history.filter_all') }];
    if (some(isDue)) options.push({ id: 'due', label: t('saved.filter_due') });
    if (some(isKnown)) options.push({ id: 'known', label: t('saved.filter_known') });
    if (!options.some(o => o.id === filter)) filter = 'all';

    const query = plain(search.value.trim());
    const shown = words.filter(w =>
      (filter === 'all' || (filter === 'due' ? isDue(w) : isKnown(w)))
      && (!query || plain(`${w.word} ${w.vietnamese} ${w.definition}`).includes(query)));
    // While searching, no match stays hidden in a folded day
    const days = query ? new Map(shown.map(w => [new Date(w.savedAt).toDateString(), true])) : opened;
    list.innerHTML = `
      ${options.length > 1 ? filterBarHtml(options, filter) : ''}
      ${shown.length ? dayGroupsHtml(shown, w => w.savedAt, rowHtml, days) : `<p class="saved-words-none" role="status">${t('saved.no_match')}</p>`}`;
  };

  const close = (): void => {
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('hashchange', close);
    backStack.remove('saved-words');
    page.remove();
    onClose();
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  };

  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === 'Tab') {
      const stops = Array.from(page.querySelectorAll<HTMLElement>('button, summary, input')).filter(x => x.offsetParent !== null);
      const at = stops.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      stops[e.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : (at + 1) % stops.length]?.focus();
    }
  };

  search.addEventListener('input', render);
  page.addEventListener('click', e => {
    const target = e.target as HTMLElement;
    if (target.closest('summary')) {
      if (!search.value.trim()) rememberDayToggle(target, opened);
      return;
    }
    const btn = target.closest<HTMLElement>('button');
    if (!btn) return;
    if (btn.dataset.do === 'back') close();
    else if (btn.dataset.say) AudioSynthesizer.speak(btn.dataset.say, { lang: 'en-US', rate: 0.9 });
    else if (btn.dataset.filter) {
      filter = btn.dataset.filter as Filter;
      render();
      list.querySelector<HTMLElement>('.day-filter .is-active')?.focus({ preventScroll: true });
    } else if (btn.dataset.remove) {
      const word = listSavedWords().find(w => w.id === btn.dataset.remove)?.word ?? '';
      const putBack = unsaveWord(btn.dataset.remove);
      HapticEngine.trigger('light');
      render();
      page.focus({ preventScroll: true });
      UndoManager.register(t('saved.removed', { word }), () => {
        putBack();
        if (page.isConnected) render();
        else onClose();
      });
    }
  });

  document.addEventListener('keydown', onKey, true);
  window.addEventListener('hashchange', close);
  backStack.push('saved-words', () => { close(); return true; });
  document.body.appendChild(page);
  render();
  page.focus({ preventScroll: true });
}
