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
import { HeaderHUD } from './header-hud';
import collocationsData from '../assets/data/collocations.json';
import { t } from '../core/i18n';
import { openBottomSheet, TitleAction } from '../core/mobile-ui-kit';
import { backStack } from '../core/back-stack';
import { illustration } from '../utils/illustrations';

export interface CollocationItem {
  id: string;
  index: number;
  phrase: string;
  vietnamese: string;
  category: 'CONVERSATION' | 'EVERYDAY' | 'BUSINESS' | 'ACADEMIC' | 'IDIOMS';
  example?: string;
  cefrLevel: Cefr;
}

const PAGE_SIZE = 50;
/** Cards in one run, from the daily review or from the lookup list */
const SESSION_SIZE = 20;
const CATEGORIES = ['CONVERSATION', 'EVERYDAY', 'BUSINESS', 'ACADEMIC', 'IDIOMS'];
const categoryName = (category: string): string =>
  category === 'ALL' ? t('category.all_categories') : t(`category.${category.toLowerCase()}`);

export type CollocationViewMode = 'drill' | 'dictionary';

export class CollocationsDossier {
  private container: HTMLElement;
  private currentList: CollocationItem[] = [];
  private currentIndex: number = 0;
  private activeCategory: string = 'ALL';
  private searchQuery: string = '';
  private currentCardHandle: any = null;
  private viewMode: CollocationViewMode = 'drill';
  private shownRows: number = PAGE_SIZE;
  /** Phrases remembered in this run; they leave the list, so they are counted here */
  private sessionDone: number = 0;
  /** The cards on screen were chosen in the lookup list, so Back returns there */
  private fromLookup: boolean = false;
  /** Due cards change while the learner is elsewhere, so each visit builds the due list again. */
  private isStale: boolean = false;
  public onBatchComplete?: () => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'dossier-workspace dossier-collocations interactive';
    this.showDue();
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

  private filterCards(firstId?: string): void {
    this.isStale = false;
    const q = this.searchQuery.trim().toLowerCase();
    const matches = (collocationsData as CollocationItem[]).filter(item =>
      (this.activeCategory === 'ALL' || item.category === this.activeCategory) &&
      (item.phrase.toLowerCase().includes(q) || item.vietnamese.toLowerCase().includes(q))
    );

    if (this.viewMode === 'drill') {
      // One short run: due cards first (at any level), then new ones at the learner's level
      const deck = SRSEngine.studyOrder(
        orderForLearner(matches, StorageManager.getSkillLevel('vocab'), item => item.category),
        StorageManager.loadState().cardStates
      );
      const first = deck.filter(item => item.id === firstId);
      this.currentList = [...first, ...deck.filter(item => item.id !== firstId)].slice(0, SESSION_SIZE);
    } else {
      this.currentList = matches; // the lookup list keeps its fixed order
    }
    this.currentIndex = 0;
    this.sessionDone = 0;
    this.shownRows = PAGE_SIZE;
  }

  public render(): HTMLElement {
    // Every visit starts on the due cards
    if (this.isStale) this.showDue();
    if (this.viewMode === 'drill') {
      this.container.innerHTML = `<div class="dossier-card-slot"></div>`;
      this.renderCurrentCard();
    } else {
      this.renderLookup();
    }
    this.syncBack();
    return this.container;
  }

  private position(): { current: number; total: number } {
    return { current: this.sessionDone + this.currentIndex + 1, total: this.sessionDone + this.currentList.length };
  }

  private showDue(): void {
    this.viewMode = 'drill';
    this.fromLookup = false;
    this.searchQuery = '';
    this.activeCategory = 'ALL';
    this.filterCards();
  }

  private openLookup(): void {
    if (this.viewMode === 'dictionary') return;
    this.viewMode = 'dictionary';
    this.filterCards();
    this.render();
  }

  /** Shown in the title bar: looking a phrase up. */
  public titleAction(): TitleAction {
    return { icon: 'search', label: t('colloc.lookup'), onTap: () => this.openLookup() };
  }

  /** One step back inside this screen: topic cards -> lookup list -> due cards. */
  public handleBack(): boolean {
    if (this.viewMode === 'dictionary') this.showDue();
    else if (this.fromLookup) {
      this.fromLookup = false;
      this.viewMode = 'dictionary';
      this.filterCards();
    } else return false;
    this.render();
    return true;
  }

  private syncBack(): void {
    if (this.viewMode === 'dictionary' || this.fromLookup) backStack.push('colloc-lookup', () => this.handleBack());
    else backStack.remove('colloc-lookup');
    const action = document.querySelector<HTMLElement>('.ios-title-action');
    if (action) action.hidden = this.viewMode === 'dictionary';
  }

  private renderLookup(): void {
    const total = (collocationsData as CollocationItem[]).length.toLocaleString();
    const hasTopic = this.activeCategory !== 'ALL';
    this.container.innerHTML = `
      <div class="lookup-bar">
        <input type="search" class="dossier-search-input" aria-label="${t('colloc.search_aria', undefined, 'Search collocations')}" placeholder="${t('colloc.search_count', { total })}" value="${this.escapeHtml(this.searchQuery)}" />
        <button type="button" class="hud-btn lookup-topic${hasTopic ? ' active' : ''}" aria-label="${t('common.filter', undefined, 'Filter')}: ${categoryName(this.activeCategory)}">${icon('sliders', 20)}</button>
      </div>
      ${hasTopic ? `<button type="button" class="ui-primary-cta lookup-practise">${t('colloc.practise_topic', { topic: categoryName(this.activeCategory) })}</button>` : ''}
      <ul class="lookup-list"></ul>
    `;
    this.renderRows();
    MotionEngine.riseIn(this.container.querySelectorAll('.lookup-row'), 12);

    this.container.querySelector<HTMLInputElement>('.dossier-search-input')?.addEventListener('input', (e) => {
      this.searchQuery = (e.target as HTMLInputElement).value;
      this.filterCards();
      this.renderRows();
    });
    this.container.querySelector('.lookup-topic')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      openBottomSheet({
        title: t('common.filter', undefined, 'Filter'),
        items: ['ALL', ...CATEGORIES].map(id => ({
          id,
          label: categoryName(id),
          active: this.activeCategory === id,
          onSelect: () => {
            this.activeCategory = id;
            this.filterCards();
            this.render();
          },
        })),
      });
    });
    this.container.querySelector('.lookup-practise')?.addEventListener('click', () => {
      this.searchQuery = '';
      this.startFromLookup();
    });
    // Rows are replaced on every search, so the list itself listens
    this.container.querySelector('.lookup-list')?.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      const speak = target.closest<HTMLElement>('.btn-speak-colloc');
      const open = target.closest<HTMLElement>('.btn-drill-row');
      if (speak) this.playAudio(speak.dataset.phrase!);
      else if (open) this.startFromLookup(open.dataset.id);
      else if (target.closest('.lookup-more')) {
        const firstNew = this.shownRows;
        this.shownRows += PAGE_SIZE;
        this.renderRows();
        this.container.querySelectorAll<HTMLElement>('.btn-drill-row')[firstNew]?.focus({ preventScroll: true });
      }
    });
  }

  private renderRows(): void {
    const list = this.container.querySelector('.lookup-list');
    if (!list) return;
    if (this.currentList.length === 0) {
      list.innerHTML = `<li class="empty-state-notice">${this.emptyHtml()}</li>`;
      return;
    }
    list.innerHTML = this.currentList.slice(0, this.shownRows).map(item => `
      <li class="lookup-row">
        <button type="button" class="btn-drill-row" data-id="${item.id}">
          <strong>${this.escapeHtml(item.phrase)}</strong>
          <span>${this.escapeHtml(item.vietnamese)}</span>
        </button>
        <button type="button" class="btn-speak-colloc" data-phrase="${this.escapeHtml(item.phrase)}" aria-label="${t('colloc.listen_title', { phrase: this.escapeHtml(item.phrase) })}">${icon('volume', 20)}</button>
      </li>
    `).join('') + (this.currentList.length > this.shownRows
      ? `<li><button type="button" class="hud-btn lookup-more">${t('colloc.show_more')}</button></li>`
      : '');
  }

  private emptyHtml(): string {
    return `
      <div class="app-illustration-wrap" style="margin-bottom: var(--space-8, 8px);">
        ${illustration('no-data', { size: 'empty', ariaLabel: t('colloc.empty_records', undefined, 'Zero records match query') })}
      </div>
      <p>${t('colloc.empty_desc', undefined, 'No collocation entries found matching the filter criteria.')}</p>
    `;
  }

  /** Practise one run from the list, starting with the phrase that was tapped. */
  private startFromLookup(cardId?: string): void {
    this.viewMode = 'drill';
    this.fromLookup = true;
    this.filterCards(cardId);
    this.render();
    window.scrollTo(0, 0);
  }

  private navigateCard(delta: number): void {
    if (this.currentList.length === 0) {
      this.renderCurrentCard();
      return;
    }
    this.currentIndex = (this.currentIndex + delta + this.currentList.length) % this.currentList.length;
    this.renderCurrentCard();
  }

  private renderCurrentCard(): void {
    const slot = this.container.querySelector('.dossier-card-slot');
    if (!slot) return;
    slot.innerHTML = '';

    if (this.currentList.length === 0) {
      slot.innerHTML = `
        <div class="empty-state-notice">${this.emptyHtml()}</div>
      `;
      return;
    }

    const item = this.currentList[this.currentIndex];

    this.currentCardHandle = AtomicCard.create({
      id: item.id,
      position: this.position(),
      front: {
        mainText: item.phrase
      },
      back: {
        vietnamese: item.vietnamese,
        example: item.example ? `“${this.escapeHtml(item.example)}”` : undefined,
        subText: `${categoryName(item.category)} · ${item.cefrLevel}`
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

  private handleRate(cardId: string, rating: 'again' | 'good'): void {
    const srsState = StorageManager.getCardState(cardId);
    const nextCardState = SRSEngine.rateCard(srsState, cardId, rating);
    StorageManager.setCardState(cardId, nextCardState);

    ProgressionEngine.recordActivity('srs', 1);

    const prevList = this.currentList;
    const prevIndex = this.currentIndex;
    const prevDone = this.sessionDone;
    UndoManager.register(t('colloc.rated_undo', undefined, 'Collocation rated'), () => {
      StorageManager.undoReview(cardId, srsState);
      if (this.isStale || !this.container.isConnected || this.viewMode !== 'drill') return;
      this.currentList = prevList;
      this.currentIndex = prevIndex;
      this.sessionDone = prevDone;
      this.navigateCard(0);
    });

    const item = this.currentList.find(i => i.id === cardId);
    const levelToAdvance = (item?.cefrLevel as Cefr) || StorageManager.getSkillLevel('vocab');

    if (rating === 'good') {
      SkillTreeEngine.advanceBranchMastery('collocations', levelToAdvance, 5);
    }

    const position = this.currentList.findIndex(i => i.id === cardId);
    if (rating === 'again' && position >= 0) {
      this.currentList = SRSEngine.requeue(this.currentList, position);
      this.navigateCard(0);
      return;
    }

    // A card leaves the run once remembered; the run ends when none are left
    this.currentList = this.currentList.filter(i => i.id !== cardId);
    this.sessionDone += 1;
    if (this.currentIndex >= this.currentList.length) this.currentIndex = 0;
    if (this.currentList.length === 0) {
      UndoManager.dismiss();
      this.filterCards(); // the next run
      this.navigateCard(0);
      if (this.onBatchComplete) {
        SkillTreeEngine.advanceBranchMastery('collocations', levelToAdvance, 5);
        this.onBatchComplete();
      }
      return;
    }
    this.navigateCard(0);
  }

  public focusSearch(): void {
    this.openLookup();
    const input = this.container.querySelector('.dossier-search-input') as HTMLInputElement;
    input?.focus();
    input?.select();
  }

  public handleGlobalKey(key: string): boolean {
    if (this.viewMode === 'dictionary') return false;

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
