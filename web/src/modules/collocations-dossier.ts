import { Cefr } from '../core/cefr';
import { orderForLearner } from '../core/level-filter';
import { icon } from '../utils/icons';
import { AtomicCard } from '../core/atomic-card';
import { SRSEngine } from '../core/srs-engine';
import { ProgressionEngine } from '../core/progression-engine';
import { UndoManager } from '../core/undo-manager';
import { StorageManager } from '../utils/storage';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { MotionEngine } from '../core/motion-engine';
import { SkillTreeEngine } from '../core/skill-tree-engine';
import { ScrollAffordance } from '../core/scroll-affordance';
import { HeaderHUD } from './header-hud';
import collocationsData from '../assets/data/collocations.json';
import { getLocale, t } from '../core/i18n';
import { openBottomSheet } from '../core/mobile-ui-kit';
import { attachTapContent } from '../core/gesture-kit';
import { illustration } from '../utils/illustrations';
import { beginnerCard, BeginnerWord, isBeginner, meaningOptions } from '../core/beginner-help';
import { scrollPageTop } from '../core/preserve-scroll';

const BEGINNER_SESSION_SIZE = 8;

const toBeginnerWord = (item: CollocationItem): BeginnerWord => ({
  id: item.id,
  text: item.phrase,
  vietnamese: item.vietnamese,
  example: item.example,
  partOfSpeech: item.category
});

export interface CollocationItem {
  id: string;
  index: number;
  phrase: string;
  vietnamese: string;
  category: 'CONVERSATION' | 'EVERYDAY' | 'BUSINESS' | 'ACADEMIC' | 'IDIOMS';
  example?: string;
  cefrLevel: Cefr;
}

export type CollocationViewMode = 'drill' | 'dictionary';

export class CollocationsDossier {
  private container: HTMLElement;
  private currentList: CollocationItem[] = [];
  private currentIndex: number = 0;
  private activeCategory: string = 'DUE';
  private activeLevel: Cefr | 'ALL';
  private searchQuery: string = '';
  private currentCardHandle: any = null;
  private viewMode: CollocationViewMode = 'drill';
  private currentPage: number = 1;
  private pageSize: number = 50;
  /** Due cards change while the learner is elsewhere, so each visit builds the due list again. */
  private isStale: boolean = false;
  /** New phrases already shown to a beginner; they come back as a question. */
  private taught = new Set<string>();
  public onBatchComplete?: () => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'dossier-workspace dossier-collocations interactive';
    this.activeLevel = 'ALL';
    const dueCount = SRSEngine.getDueCards(collocationsData as CollocationItem[], StorageManager.loadState().cardStates, 1).length;
    this.activeCategory = dueCount > 0 ? 'DUE' : 'ALL';
    this.filterCards();
    window.addEventListener('learner-level-change', () => {
      // Collocations are frequency & topic-based: never hide baseline collocations when learner level changes
      if (this.container.isConnected) this.render();
    });
    window.addEventListener('eng:locale-changed', () => {
      if (this.container.isConnected) this.render();
    });
  }

  public playAudio(text: string): void {
    AudioSynthesizer.speak(text);
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  /** The due queue only applies while not searching: a search looks through every phrase. */
  private isDueQueue(): boolean {
    return this.viewMode === 'drill' && this.activeCategory === 'DUE' && this.searchQuery.trim() === '';
  }

  private isBeginnerDrill(): boolean {
    return this.viewMode === 'drill' && isBeginner('vocab');
  }

  private filterCards(): void {
    this.isStale = false;
    // Practice follows the learner's level; the dictionary keeps its fixed order
    const rawDeck = this.viewMode === 'drill'
      ? orderForLearner(collocationsData as CollocationItem[], StorageManager.getSkillLevel('vocab'), item => item.category)
      : collocationsData as CollocationItem[];
    let list: CollocationItem[] = [];

    if (this.isDueQueue()) {
      // Due reviews span every level: raising or lowering the level never hides a scheduled card
      const states = StorageManager.loadState().cardStates;
      list = SRSEngine.getDueCards(rawDeck, states, 20);
    } else {
      list = rawDeck.filter(item =>
        (this.activeLevel === 'ALL' || item.cefrLevel === this.activeLevel) &&
        (this.activeCategory === 'ALL' || this.activeCategory === 'DUE' || item.category === this.activeCategory)
      );
    }

    if (this.searchQuery.trim().length > 0) {
      const q = this.searchQuery.trim().toLowerCase();
      list = list.filter(item =>
        item.phrase.toLowerCase().includes(q) ||
        item.vietnamese.toLowerCase().includes(q)
      );
    }

    if (this.isBeginnerDrill()) {
      const states = StorageManager.loadState().cardStates;
      const pool = this.isDueQueue() ? rawDeck : list;
      // Short example sentences first: they are the easiest to read. Phrases met at another level stay in review.
      const beginnerPool = pool.filter(i => i.cefrLevel === 'A1' || states[i.id])
        .sort((a, b) => (a.example?.length ?? 0) - (b.example?.length ?? 0));
      list = SRSEngine.studyOrder(beginnerPool, states).slice(0, BEGINNER_SESSION_SIZE);
    }

    this.currentList = list;
    this.currentIndex = 0;
    this.currentPage = 1;
  }

  public render(): HTMLElement {
    if (this.isStale && this.isDueQueue()) this.filterCards();
    const total = (collocationsData as CollocationItem[]).length;
    
    const isMobile = typeof window !== 'undefined' && (window.innerWidth <= 768 || (typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 768px)').matches));
    const placeholderText = isMobile
      ? (t('placeholder.search_collocations_mobile', undefined, 'Tìm kiếm cụm từ...') || t('placeholder.search_collocations').replace(/\s*\(Ctrl\+K\)/i, ''))
      : t('placeholder.search_collocations');

    this.container.innerHTML = `
      <div class="collocations-mode-header">
        <div class="view-mode-toggle">
          <button class="hud-btn view-toggle-btn ${this.viewMode === 'drill' ? 'active' : ''}" data-view="drill">${icon('zap')} ${t('colloc.active_srs')}</button>
          <button class="hud-btn view-toggle-btn ${this.viewMode === 'dictionary' ? 'active' : ''}" data-view="dictionary">${icon('book')} ${t('colloc.full_lexicon', { total: total.toLocaleString(getLocale()) })}</button>
        </div>
        ${this.viewMode === 'dictionary' ? `
          <div class="lexicon-badge-summary" style="text-align: left; margin: 4px 0 0 0;">
            <span class="telemetry-value" style="text-align: left;">${
              this.currentList.length !== total
                ? t('colloc.filtered_count', { shown: this.currentList.length.toLocaleString(), total: total.toLocaleString(getLocale()) }, `${this.currentList.length.toLocaleString()} / ${total.toLocaleString()} matches`)
                : t('colloc.total_count', { total: total.toLocaleString(getLocale()) })
            }</span>
          </div>
        ` : ''}
      </div>

      <div class="dossier-control-bar">
        <div class="collocations-category-tabs">
          <button type="button" class="ui-filter-pill btn-colloc-filter-pill">
            <span>${t('common.filter', undefined, 'Filter')}: ${this.activeCategory === 'DUE' ? t('colloc.srs_due') : this.activeCategory === 'ALL' ? t('category.all_categories') : t(`category.${this.activeCategory.toLowerCase()}`)} ▾</span>
          </button>
        </div>
        <div class="control-row">
        <div class="dossier-search-wrapper">
          <input type="search" aria-label="${t('colloc.search_aria', undefined, 'Search collocations')}" class="dossier-search-input" placeholder="${this.escapeHtml(placeholderText)}" value="${this.escapeHtml(this.searchQuery)}" />
        </div>
        </div>
      </div>

      ${this.viewMode === 'drill' ? this.getDrillHtml() : this.getDictionaryHtml()}
    `;

    this.bindEvents();
    if (this.viewMode === 'drill') {
      this.renderCurrentCard();
      attachTapContent(this.container, '.card-main-text', {
        onTap: (el) => {
          const txt = el.textContent?.trim();
          if (txt) AudioSynthesizer.speak(txt);
        },
      });
    } else {
      this.bindDictionaryTableEvents();
    }
    ScrollAffordance.scan(this.container);
    return this.container;
  }

  private getDrillHtml(): string {
    return `
      <div class="dossier-card-slot"></div>
    `;
  }

  private getDictionaryHtml(): string {
    const totalItems = this.currentList.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / this.pageSize));
    if (this.currentPage > totalPages) this.currentPage = totalPages;
    const startIndex = (this.currentPage - 1) * this.pageSize;
    const pageItems = this.currentList.slice(startIndex, startIndex + this.pageSize);
    const endIndex = Math.min(startIndex + pageItems.length, totalItems);

    return `
      <div class="lexicon-table-container">
        <div class="lexicon-table-header-info">
          <span class="telemetry-label" style="white-space: nowrap;">${t('colloc.archive_entries', { total: totalItems })}</span>
          <span class="telemetry-label" style="white-space: nowrap;">· ${totalItems > 0 ? startIndex + 1 : 0}–${endIndex} / ${totalItems}</span>
        </div>
        <div class="lexicon-table-scroll-wrapper">
          <table class="lexicon-table">
            <thead>
              <tr>
                <th style="width: 60px; text-align: center;">#</th>
                <th>${t('colloc.collocation_phrase')}</th>
                <th style="width: 110px;">${t('colloc.th_category', undefined, 'CATEGORY')}</th>
                <th>${t('colloc.vietnamese_header')}</th>
                <th style="width: 80px; text-align: center;">${t('colloc.th_audio', undefined, 'AUDIO')}</th>
                <th style="width: 110px; text-align: center;">${t('colloc.th_srs_status', undefined, 'SRS STATUS')}</th>
                <th style="width: 80px; text-align: center;">${t('colloc.th_practice', undefined, 'PRACTICE')}</th>
              </tr>
            </thead>
            <tbody>
              ${pageItems.length === 0 ? `
                <tr>
                  <td colspan="7" class="lexicon-empty-cell">
                    <div class="app-illustration-wrap" style="margin-bottom: var(--space-8, 8px);">
                      ${illustration('no-data', { size: 'empty', ariaLabel: t('colloc.empty_records', undefined, 'Zero records match query') })}
                    </div>
                    <div class="telemetry-label">${t('colloc.empty_records', undefined, 'Zero records match query')}</div>
                    <p>${t('colloc.empty_desc', undefined, 'No collocation entries found matching the filter criteria.')}</p>
                  </td>
                </tr>
              ` : pageItems.map(item => {
                const srsState = StorageManager.getCardState(item.id);
                let statusBadge: 'NEW' | 'REVIEW' | 'MASTERED' = 'NEW';
                if (srsState) {
                  statusBadge = srsState.repetitions >= 3 ? 'MASTERED' : 'REVIEW';
                }
                return `
                  <tr class="lexicon-row" data-id="${item.id}">
                    <td class="lexicon-col-index">${String(item.index).padStart(4, '0')}</td>
                    <td class="lexicon-col-phrase"><strong>${this.escapeHtml(item.phrase)}</strong></td>
                    <td class="lexicon-col-cat"><span class="colloc-cat-badge cat-${item.category.toLowerCase()}">${t(`category.${item.category.toLowerCase()}`)}</span></td>
                    <td class="lexicon-col-vn">${this.escapeHtml(item.vietnamese)}${item.example ? `<div class="colloc-example">${this.escapeHtml(item.example)}</div>` : ''}</td>
                    <td class="lexicon-col-audio">
                      <button class="hud-btn btn-speak-colloc" data-phrase="${this.escapeHtml(item.phrase)}" title="${t('colloc.listen_title', { phrase: item.phrase }, `Listen to pronunciation [${item.phrase}]`)}" aria-label="${t('action.pronounce', undefined, 'Listen to pronunciation')}">${icon('volume')}</button>
                    </td>
                    <td class="lexicon-col-status">
                      <span class="colloc-status-badge status-${statusBadge.toLowerCase()}">${t('card.status_' + statusBadge.toLowerCase(), undefined, statusBadge)}</span>
                    </td>
                    <td class="lexicon-col-drill">
                      <button class="hud-btn btn-drill-row" data-id="${item.id}" title="${t('action.practice')}">${t('colloc.drill_btn')}</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
        <div class="lexicon-pagination-bar">
          <button class="hud-btn page-btn-prev" ${this.currentPage <= 1 ? 'disabled' : ''}>${icon('arrowLeft')} ${t('colloc.prev_50')}</button>
          <span class="telemetry-value page-indicator">${t('colloc.page_info', { current: this.currentPage, total: totalPages })} (${totalItems > 0 ? startIndex + 1 : 0}–${endIndex} / ${totalItems})</span>
          <button class="hud-btn page-btn-next" ${this.currentPage >= totalPages ? 'disabled' : ''}>${t('colloc.next_50')} ${icon('arrowRight')}</button>
        </div>
      </div>
    `;
  }

  private bindEvents(): void {
    // View mode toggle buttons
    const viewButtons = this.container.querySelectorAll('.view-toggle-btn');
    viewButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = (btn as HTMLElement).dataset.view as CollocationViewMode;
        if (mode && mode !== this.viewMode) {
          this.viewMode = mode;
          if (this.viewMode === 'dictionary' && this.activeCategory === 'DUE') {
            this.activeCategory = 'ALL';
          }
          this.filterCards();
          this.render();
        }
      });
    });

    // Category tabs
    this.container.querySelector('.btn-colloc-filter-pill')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      const cats = [
        ...(this.viewMode === 'drill' ? [{ id: 'DUE', label: t('colloc.srs_due') }] : []),
        { id: 'ALL', label: t('category.all_categories') },
        { id: 'CONVERSATION', label: t('category.conversation') },
        { id: 'EVERYDAY', label: t('category.everyday') },
        { id: 'BUSINESS', label: t('category.business') },
        { id: 'ACADEMIC', label: t('category.academic') },
        { id: 'IDIOMS', label: t('category.idioms') },
      ];
      openBottomSheet({
        title: t('common.filter', undefined, 'Filter'),
        items: cats.map(c => ({
          id: c.id,
          label: c.label,
          active: this.activeCategory === c.id,
          onSelect: () => {
            this.activeCategory = c.id;
            this.filterCards();
            this.render();
          },
        })),
      });
    });

    // Search input
    const searchInput = this.container.querySelector('.dossier-search-input') as HTMLInputElement;
    searchInput?.addEventListener('input', (e) => {
      this.searchQuery = (e.target as HTMLInputElement).value;
      this.filterCards();
      if (this.viewMode === 'drill') {
        this.renderCurrentCard();
      } else {
        this.updateDictionaryView();
      }
    });
  }

  private updateDictionaryView(): void {
    const total = (collocationsData as CollocationItem[]).length;
    const summaryVal = this.container.querySelector('.lexicon-badge-summary .telemetry-value');
    if (summaryVal) {
      summaryVal.textContent = this.currentList.length !== total
        ? t('colloc.filtered_count', { shown: this.currentList.length.toLocaleString(), total: total.toLocaleString(getLocale()) }, `${this.currentList.length.toLocaleString()} / ${total.toLocaleString()} matches`)
        : t('colloc.total_count', { total: total.toLocaleString(getLocale()) });
    }
    const tableContainer = this.container.querySelector('.lexicon-table-container');
    if (!tableContainer) return;

    const temp = document.createElement('div');
    temp.innerHTML = this.getDictionaryHtml();
    const newContainer = temp.firstElementChild as HTMLElement;
    if (newContainer) {
      tableContainer.replaceWith(newContainer);
      this.bindDictionaryTableEvents();
    }
  }

  private bindDictionaryTableEvents(): void {
    MotionEngine.riseIn(this.container.querySelectorAll('.lexicon-row'), 12);
    const prevBtn = this.container.querySelector('.page-btn-prev');
    const nextBtn = this.container.querySelector('.page-btn-next');

    prevBtn?.addEventListener('click', () => {
      if (this.currentPage > 1) {
        this.currentPage--;
        this.updateDictionaryView();
      }
    });

    nextBtn?.addEventListener('click', () => {
      const totalPages = Math.max(1, Math.ceil(this.currentList.length / this.pageSize));
      if (this.currentPage < totalPages) {
        this.currentPage++;
        this.updateDictionaryView();
      }
    });

    // Audio speak buttons
    const speakBtns = this.container.querySelectorAll('.btn-speak-colloc');
    speakBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const phrase = (btn as HTMLElement).dataset.phrase;
        if (phrase) {
          this.playAudio(phrase);
        }
      });
    });

    // Drill row buttons
    const drillBtns = this.container.querySelectorAll('.btn-drill-row');
    drillBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const cardId = (btn as HTMLElement).dataset.id;
        if (cardId) {
          this.jumpToDrill(cardId);
        }
      });
    });
  }

  private jumpToDrill(cardId: string): void {
    this.viewMode = 'drill';
    const foundIndex = this.currentList.findIndex(item => item.id === cardId);
    if (foundIndex >= 0) {
      this.currentIndex = foundIndex;
    } else {
      this.activeCategory = 'ALL';
      this.searchQuery = '';
      this.filterCards();
      const idx = this.currentList.findIndex(item => item.id === cardId);
      this.currentIndex = idx >= 0 ? idx : 0;
    }
    this.render();
  }

  private navigateCard(delta: number): void {
    if (this.currentList.length === 0) {
      this.renderCurrentCard();
      return;
    }
    this.currentIndex = (this.currentIndex + delta + this.currentList.length) % this.currentList.length;
    this.renderCurrentCard();
    const counter = this.container.querySelector('.card-counter');
    if (counter) {
      counter.textContent = t('colloc.counter', { current: this.currentIndex + 1, total: Math.max(1, this.currentList.length) }, `VAULT ${this.currentIndex + 1} / ${Math.max(1, this.currentList.length)}`);
    }
  }

  private renderCurrentCard(): void {
    const slot = this.container.querySelector('.dossier-card-slot');
    if (!slot) return;
    slot.innerHTML = '';

    if (this.currentList.length === 0) {
      slot.innerHTML = `
        <div class="empty-state-notice">
          <div class="app-illustration-wrap" style="margin-bottom: var(--space-8, 8px);">
            ${illustration('no-data', { size: 'empty', ariaLabel: t('colloc.empty_records', undefined, 'Zero records match query') })}
          </div>
          <div class="telemetry-label">${t('colloc.empty_records', undefined, 'Zero records match query')}</div>
          <p>${t('colloc.empty_desc', undefined, 'No collocation entries found matching the filter criteria.')}</p>
        </div>
      `;
      return;
    }

    const item = this.currentList[this.currentIndex];
    const srsState = StorageManager.getCardState(item.id);
    if (this.isBeginnerDrill()) {
      this.renderBeginnerCard(slot, item, Boolean(srsState) || this.taught.has(item.id));
      return;
    }
    let statusBadge: 'NEW' | 'REVIEW' | 'MASTERED' = 'NEW';
    if (srsState) {
      statusBadge = srsState.repetitions >= 3 ? 'MASTERED' : 'REVIEW';
    }

    this.currentCardHandle = AtomicCard.create({
      id: item.id,
      pillar: 'COLLOC',
      category: `${t(`category.${item.category.toLowerCase()}`)} · ${item.cefrLevel}`,
      indexStr: `${this.currentIndex + 1} / ${this.currentList.length}`,
      statusBadge,
      hideFrontRating: true,
      front: {
        promptLabel: t('colloc.prompt_label', undefined, 'COLLOCATION // RECALL MEANING'),
        mainText: item.phrase
      },
      back: {
        promptLabel: t('colloc.meaning_label', undefined, 'TARGET MEANING & USAGE'),
        vietnamese: item.vietnamese,
        example: item.example ? `“${this.escapeHtml(item.example)}”` : undefined,
        subText: t(`category.${item.category.toLowerCase()}`)
      },
      audioText: item.phrase,
      onRate: (rating: 'again' | 'good') => {
        this.handleRate(item.id, rating);
      }
    });

    slot.appendChild(this.currentCardHandle.element);

    // Keep global mobile bottom dock cleanly visible instead of overriding with duplicate actions
    HeaderHUD.setContextualDock(null);
  }

  /** A beginner first meets the phrase with its meaning, then recalls it a few cards later. */
  private renderBeginnerCard(slot: Element, item: CollocationItem, known: boolean): void {
    this.currentCardHandle = null;
    const pool = (collocationsData as CollocationItem[]).filter(i => i.cefrLevel === 'A1').map(toBeginnerWord);
    const word = toBeginnerWord(item);
    slot.appendChild(beginnerCard(word, known ? meaningOptions(word, pool) : null, rating => {
      if (rating) {
        this.handleRate(item.id, rating);
      } else {
        this.taught.add(item.id);
        this.currentList = SRSEngine.requeue(this.currentList, this.currentIndex);
        this.navigateCard(0);
      }
      scrollPageTop();
    }));
    HeaderHUD.setContextualDock(null);
  }

  private handleRate(cardId: string, rating: 'again' | 'good'): void {
    const srsState = StorageManager.getCardState(cardId);
    const nextCardState = SRSEngine.rateCard(srsState, cardId, rating);
    StorageManager.setCardState(cardId, nextCardState);

    ProgressionEngine.recordActivity('srs', 1);

    const prevList = this.currentList;
    const prevIndex = this.currentIndex;
    UndoManager.register(t('colloc.rated_undo', undefined, 'Collocation rated'), () => {
      StorageManager.undoReview(cardId, srsState);
      if (this.isStale || !this.container.isConnected || this.viewMode !== 'drill') return;
      this.currentList = prevList;
      this.currentIndex = prevIndex;
      this.navigateCard(0);
    });

    const item = this.currentList.find(i => i.id === cardId);
    const levelToAdvance = (item?.cefrLevel as Cefr) || (this.activeLevel !== 'ALL' ? this.activeLevel : StorageManager.getSkillLevel('vocab'));

    if (rating === 'good') {
      SkillTreeEngine.advanceBranchMastery('collocations', levelToAdvance, 5);
    }

    const position = this.currentList.findIndex(i => i.id === cardId);
    if (rating === 'again' && position >= 0) {
      this.currentList = SRSEngine.requeue(this.currentList, position);
      this.navigateCard(0);
      return;
    }

    // A due card leaves the queue once remembered; the batch ends when none are left
    if (this.isDueQueue() || this.isBeginnerDrill()) {
      this.currentList = this.currentList.filter(i => i.id !== cardId);
      if (this.currentList.length === 0) {
        UndoManager.dismiss();
        this.filterCards();
        this.navigateCard(0);
        if (this.onBatchComplete) {
          SkillTreeEngine.advanceBranchMastery('collocations', levelToAdvance, 5);
          this.onBatchComplete();
        }
        return;
      }
      this.navigateCard(0);
      return;
    }

    // Auto advance to next card
    this.navigateCard(1);
  }

  public focusSearch(): void {
    const input = this.container.querySelector('.dossier-search-input') as HTMLInputElement;
    input?.focus();
    input?.select();
  }

  public handleGlobalKey(key: string): boolean {
    if (this.viewMode === 'dictionary') {
      if (key === 'ArrowRight' || key === 'PageDown') {
        const totalPages = Math.max(1, Math.ceil(this.currentList.length / this.pageSize));
        if (this.currentPage < totalPages) {
          this.currentPage++;
          this.updateDictionaryView();
          return true;
        }
      }
      if (key === 'ArrowLeft' || key === 'PageUp') {
        if (this.currentPage > 1) {
          this.currentPage--;
          this.updateDictionaryView();
          return true;
        }
      }
      return false;
    }

    if (key === 'ArrowRight' || key === 'l') {
      this.navigateCard(1);
      return true;
    }
    if (key === 'ArrowLeft' || key === 'h') {
      this.navigateCard(-1);
      return true;
    }
    if (this.currentCardHandle) {
      if (key === ' ') {
        this.currentCardHandle.flip();
        return true;
      }
      if (key === '1') {
        this.currentCardHandle.rate('again');
        return true;
      }
      if (key === '2') {
        this.currentCardHandle.rate('good');
        return true;
      }
    }
    return false;
  }

  public teardown(): void {
    this.isStale = true;
    HeaderHUD.setContextualDock(null);
  }
}
