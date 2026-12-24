import { AtomicCard } from '../core/atomic-card';
import { SRSEngine } from '../core/srs-engine';
import { StorageManager } from '../utils/storage';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { HeaderHUD } from './header-hud';
import vocabularyData from '../assets/data/vocabulary.json';
import { Cefr, srsTier } from '../core/cefr';
import { defaultLevel } from '../core/level-filter';
import { UndoManager } from '../core/undo-manager';
import { AcousticHaptics } from '../core/acoustic-haptics';
import { t } from '../core/i18n';

export type VocabMode = string;

const MODE_TABS: Record<string, string> = {
  ROOT_FORGE: 'Root Forge',
  CEFR_ASCENT: 'CEFR Ascent',
  PARTICLE_LAB: 'Particle Lab'
};

const prettyMode = (m: string) => m.split('_').map(w => w.charAt(0) + w.slice(1).toLowerCase()).join(' ');

const getModeLabel = (m: string): string => {
  if (m === 'ROOT_FORGE') return t('vocab.root_forge');
  if (m === 'CEFR_ASCENT') return t('vocab.cefr_ascent');
  if (m === 'PARTICLE_LAB') return t('vocab.particle_lab');
  return (MODE_TABS[m] || prettyMode(m)).replace(/^Mode [A-C]: /, '');
};

/** "noun, verb" -> "danh từ, động từ" in the Vietnamese interface. */
const wordClassLabel = (pos: string | undefined): string =>
  (pos || '').split(',').map(p => p.trim()).filter(Boolean)
    .map(p => t(`pos.${p.replace(/ /g, '_')}`, undefined, p)).join(', ');

export interface VocabItem {
  id: string;
  mode: VocabMode;
  level: number; // legacy tier 1-3, superseded by cefrLevel
  cefrLevel: Cefr;
  wordOrChunk: string;
  definition: string;
  ipa: string;
  vietnamese: string;
  contextSentence: string;
  partOfSpeech?: string;
  breakdown: any;
  isRemindCandidate?: boolean;
}

export class VocabularyDossier {
  private container: HTMLElement;
  private allDeck: VocabItem[];
  private activeMode: VocabMode = 'CEFR_ASCENT';
  private activeLevel: Cefr;
  private currentList: VocabItem[] = [];
  private currentIndex: number = 0;
  private reviewCountInRun: number = 0;
  private activeRemindCard: VocabItem | null = null;
  private currentCardHandle: any = null;
  public onBatchComplete?: () => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'dossier-workspace dossier-vocabulary interactive';
    this.allDeck = vocabularyData as VocabItem[];
    this.activeLevel = defaultLevel(this.allDeck, StorageManager.getSkillLevel('vocab'));
    this.filterDeck();
    window.addEventListener('learner-level-change', () => {
      this.activeLevel = defaultLevel(this.allDeck, StorageManager.getSkillLevel('vocab'));
      this.filterDeck();
      if (this.container.isConnected) this.render();
    });
    window.addEventListener('eng:locale-changed', () => {
      if (this.container.isConnected) this.render();
    });
  }

  private modesAtLevel(): VocabMode[] {
    return [...new Set(this.allDeck.filter(i => i.cefrLevel === this.activeLevel).map(i => i.mode))];
  }

  private filterDeck(): void {
    const modes = this.modesAtLevel();
    if (modes.length > 0 && !modes.includes(this.activeMode)) this.activeMode = modes[0];
    this.currentList = this.allDeck.filter(
      item => item.mode === this.activeMode && item.cefrLevel === this.activeLevel
    );
    this.currentIndex = 0;
    this.activeRemindCard = null;
  }

  public render(): HTMLElement {
    const modes = this.modesAtLevel();
    const totalCount = Math.max(1, this.currentList.length);
    const progressPct = Math.min(100, Math.round(((this.currentIndex + 1) / totalCount) * 100));

    this.container.innerHTML = `
      <div class="vocab-apple-header">
        ${modes.length > 1 ? `
        <!-- Segmented Mode Control -->
        <div class="vocab-segmented-control" role="tablist" aria-label="${t('vocab.title')}">
          ${modes.map(m => `
            <button class="vocab-seg-btn mode-tab ${this.activeMode === m ? 'is-active' : ''}" data-mode="${m}" role="tab" aria-selected="${this.activeMode === m}">
              ${getModeLabel(m)}
            </button>
          `).join('')}
        </div>
        ` : ''}

        <!-- Progress Strip -->
        <div class="vocab-meta-bar">
          <div class="vocab-progress-badge">
            <span class="vocab-count-indicator"><strong class="card-counter">${t('vocab.card_counter', { current: this.currentIndex + 1, total: totalCount })}</strong></span><span class="vocab-counter-divider" style="opacity: 0.4; margin: 0 6px;">·</span><span class="streak-counter">${t('vocab.reviewed_count', { count: this.reviewCountInRun })}</span>
          </div>
        </div>

        <!-- Hairline Progress Bar -->
        <div class="vocab-progress-track" role="progressbar" aria-valuenow="${progressPct}" aria-valuemin="0" aria-valuemax="100">
          <div class="vocab-progress-fill" style="width: ${progressPct}%;"></div>
        </div>
      </div>

      <!-- Flashcard Slot -->
      <div class="dossier-card-slot"></div>
    `;

    this.bindEvents();
    this.renderCurrentCard();
    return this.container;
  }

  private bindEvents(): void {
    // Mode tabs
    const modeTabs = this.container.querySelectorAll('.mode-tab');
    modeTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        this.activeMode = (tab as HTMLElement).dataset.mode as VocabMode;
        AudioSynthesizer.play('click');
        this.filterDeck();
        this.render();
      });
    });
  }

  private navigateCard(delta: number): void {
    if (this.currentList.length === 0) return;
    AcousticHaptics.tap();
    this.activeRemindCard = null; // Clear surprise status on manual step
    this.currentIndex = (this.currentIndex + delta + this.currentList.length) % this.currentList.length;
    this.renderCurrentCard();
    this.updateProgressCounters();
  }

  private updateProgressCounters(): void {
    const totalCount = Math.max(1, this.currentList.length);
    const counter = this.container.querySelector('.card-counter');
    if (counter) {
      counter.textContent = t('vocab.card_counter', { current: this.currentIndex + 1, total: totalCount });
    }
    const streakEl = this.container.querySelector('.streak-counter');
    if (streakEl) {
      streakEl.textContent = t('vocab.reviewed_count', { count: this.reviewCountInRun });
    }
    const fill = this.container.querySelector('.vocab-progress-fill') as HTMLElement | null;
    if (fill) {
      const pct = Math.min(100, Math.round(((this.currentIndex + 1) / totalCount) * 100));
      fill.style.width = `${pct}%`;
    }
  }

  private escapeHtml(raw: any): string {
    if (raw === undefined || raw === null) return '';
    return String(raw)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private renderCurrentCard(): void {
    const slot = this.container.querySelector('.dossier-card-slot');
    if (!slot) return;
    slot.innerHTML = '';

    if (this.currentList.length === 0) {
      slot.innerHTML = `
        <div class="empty-state-notice">
          <p>${t('vocab.empty_tier')}</p>
        </div>
      `;
      return;
    }

    const item = this.activeRemindCard || this.currentList[this.currentIndex];
    const isRemind = !!this.activeRemindCard;

    const srsState = StorageManager.getCardState(item.id);
    let statusBadge: 'NEW' | 'REVIEW' | 'MASTERED' = 'NEW';
    if (srsState) {
      statusBadge = srsState.repetitions >= 3 ? 'MASTERED' : 'REVIEW';
    }

    let categoryLabel = `${getModeLabel(item.mode)} · ${item.cefrLevel}`;
    if (isRemind) {
      categoryLabel = t('vocab.surprise_remind');
    }

    const b = item.breakdown || {};
    const asList = (value: unknown): string[] =>
      (Array.isArray(value) ? value : String(value ?? '').split(',')).map(v => String(v).trim()).filter(v => v && v !== '-');
    const chips = (value: unknown): string =>
      asList(value).map(v => `<span class="morph-chip">${this.escapeHtml(v)}</span>`).join(' ');
    const row = (label: string, html: string, itemClass = '', valueClass = ''): string => html ? `
          <div class="morph-item ${itemClass}">
            <span class="morph-label">${label}</span>
            <span class="morph-val ${valueClass}">${html}</span>
          </div>` : '';

    const wordClass = [wordClassLabel(item.partOfSpeech), item.cefrLevel, b.register].filter(Boolean).join(' · ');
    const rows = [
      row(t('vocab.lbl_class', undefined, 'Word class'), this.escapeHtml(wordClass)),
      row(t('vocab.lbl_collocates', undefined, 'Collocations'), this.escapeHtml(asList(b.collocates).join(', '))),
      row(t('vocab.lbl_synonyms', undefined, 'Synonyms'), chips(b.synonyms), 'morph-family', 'morph-chips')
    ];
    if (item.mode === 'ROOT_FORGE') {
      const affix = (value: unknown): string => /^none\b/i.test(String(value ?? '')) ? '' : this.escapeHtml(value);
      rows.push(
        row(t('vocab.lbl_prefix', undefined, 'Prefix'), affix(b.prefix), 'morph-prefix'),
        row(t('vocab.lbl_root', undefined, 'Root'), this.escapeHtml(b.root), 'morph-root', 'highlight-root'),
        row(t('vocab.lbl_suffix', undefined, 'Suffix'), affix(b.suffix), 'morph-suffix'),
        row(t('vocab.lbl_family', undefined, 'Family'), chips(b.derivationalFamily), 'morph-family', 'morph-chips'),
        b.morphologyAnalysis === b.root ? '' : row(t('vocab.lbl_analysis', undefined, 'Analysis'), this.escapeHtml(b.morphologyAnalysis), 'morph-analysis')
      );
    } else if (item.mode === 'PARTICLE_LAB') {
      rows.push(
        row(t('vocab.lbl_verb', undefined, 'Verb'), this.escapeHtml(b.verb)),
        row(t('vocab.lbl_particle', undefined, 'Particle'), this.escapeHtml(b.particle), 'morph-root', 'highlight-root'),
        row(t('vocab.lbl_archetype', undefined, 'Meaning'), this.escapeHtml(b.semanticArchetype)),
        row(t('vocab.lbl_logic', undefined, 'Usage'), this.escapeHtml(b.particleLogic), 'morph-analysis')
      );
    }
    const backSubText = `
        <div class="morph-breakdown-box">${rows.join('')}
        </div>
      `;

    this.currentCardHandle = AtomicCard.create({
      id: item.id,
      pillar: 'VOCAB',
      category: categoryLabel,
      indexStr: `${this.currentIndex + 1} / ${this.currentList.length}`,
      statusBadge,
      hideFrontRating: true,
      front: {
        promptLabel: isRemind ? t('vocab.engram_check', undefined, 'RETRIEVAL ENGRAM CHECK') : t('vocab.prompt_label', undefined, 'CHALLENGE · RECALL & DECONSTRUCT'),
        mainText: item.wordOrChunk,
        subText: item.contextSentence
      },
      back: {
        promptLabel: t('vocab.semantic_matrix', undefined, 'SEMANTIC MATRIX & MORPHOLOGY'),
        definition: item.definition,
        vietnamese: item.vietnamese,
        subText: backSubText,
        ipa: item.ipa
      },
      audioText: item.wordOrChunk,
      onRate: (rating: 'again' | 'good') => {
        this.handleRate(item.id, rating, srsTier(item.cefrLevel));
      }
    });

    slot.appendChild(this.currentCardHandle.element);

    // Keep global mobile bottom dock cleanly visible instead of overriding with duplicate actions
    HeaderHUD.setContextualDock(null);
  }

  private handleRate(cardId: string, rating: 'again' | 'good', cardLevel: number): void {
    const srsState = StorageManager.getCardState(cardId);
    const nextCardState = SRSEngine.rateCard(srsState, cardId, rating, cardLevel);
    StorageManager.setCardState(cardId, nextCardState);

    const prevIndex = this.currentIndex;
    const prevList = this.currentList;
    UndoManager.register(t('vocab.rated_undo'), () => {
      const state = StorageManager.loadState();
      if (srsState) {
        state.cardStates[cardId] = srsState;
      } else {
        delete state.cardStates[cardId];
      }
      StorageManager.saveState(state);
      this.reviewCountInRun = Math.max(0, this.reviewCountInRun - 1);
      this.currentIndex = prevIndex;
      this.currentList = prevList;
      this.renderCurrentCard();
      this.updateProgressCounters();
    });

    this.reviewCountInRun += 1;

    // Forgotten cards come back a few cards later
    if (rating === 'again' && !this.activeRemindCard) {
      this.currentList = SRSEngine.requeue(this.currentList, this.currentIndex);
      this.renderCurrentCard();
      this.updateProgressCounters();
      return;
    }

    // Roguelike surprise encounter logic:
    // Approximately every 7-10 reviews, roll chance to drop a Remind Card if not currently in one
    const rollForRemind = !this.activeRemindCard && (this.reviewCountInRun % 7 === 0 || Math.random() < 0.12);
    if (rollForRemind) {
      const state = StorageManager.loadState();
      const remindCandidate = SRSEngine.getRemindCard<VocabItem>(
        this.allDeck,
        state.cardStates,
        srsTier(this.activeLevel)
      );

      if (remindCandidate) {
        this.activeRemindCard = remindCandidate;
        AudioSynthesizer.play('remind-drop');
        this.renderCurrentCard();
        return;
      }
    }

    // Standard progression
    this.activeRemindCard = null;
    this.currentIndex = (this.currentIndex + 1) % this.currentList.length;

    // Check tier completion (e.g. reviewed full list)
    if (this.currentIndex === 0 && this.reviewCountInRun >= this.currentList.length) {
      AudioSynthesizer.play('level-up');
      if (this.onBatchComplete) {
        this.onBatchComplete();
        return;
      }
    }

    this.renderCurrentCard();
    this.updateProgressCounters();
  }

  public handleGlobalKey(key: string): boolean {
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
    HeaderHUD.setContextualDock(null);
  }
}
