import { AtomicCard } from '../core/atomic-card';
import { SRSEngine } from '../core/srs-engine';
import { ProgressionEngine } from '../core/progression-engine';
import { SkillTreeEngine } from '../core/skill-tree-engine';
import { savedVocabItems } from '../core/saved-words';
import { StorageManager } from '../utils/storage';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { HeaderHUD } from './header-hud';
import vocabularyData from '../assets/data/vocabulary.json';
import { Cefr, srsTier } from '../core/cefr';
import { defaultLevel } from '../core/level-filter';
import { UndoManager } from '../core/undo-manager';
import { AcousticHaptics } from '../core/acoustic-haptics';
import { t } from '../core/i18n';
import { beginnerCard, BeginnerWord, isBeginner, meaningOptions } from '../core/beginner-help';
import { scrollPageTop } from '../core/preserve-scroll';

export type VocabMode = string;

const SESSION_SIZE = 20;
const BEGINNER_SESSION_SIZE = 8;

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

const toBeginnerWord = (item: VocabItem): BeginnerWord => ({
  id: item.id,
  text: item.wordOrChunk,
  vietnamese: item.vietnamese,
  example: item.contextSentence,
  partOfSpeech: item.partOfSpeech
});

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
  /** Cards remembered in this session; they leave the list, the forgotten ones come back. */
  private sessionDone: number = 0;
  /** Due cards change while the learner is elsewhere, so each visit builds a new session. */
  private isStale: boolean = false;
  private activeRemindCard: VocabItem | null = null;
  private currentCardHandle: any = null;
  /** New words already shown to a beginner; they come back as a question. */
  private taught = new Set<string>();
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
    const states = StorageManager.loadState().cardStates;
    const now = Date.now();
    // Due cards come back whatever their level. Topics without a tab at this level join the first tab.
    const showsHere = (item: VocabItem) =>
      item.mode === this.activeMode || (!modes.includes(item.mode) && this.activeMode === modes[0]);
    const saved = savedVocabItems(this.activeLevel) as VocabItem[];
    const pool = [...saved, ...this.allDeck].filter(item =>
      showsHere(item) && (
        states[item.id]
          ? states[item.id].dueDate <= now || (item.mode === this.activeMode && item.cefrLevel === this.activeLevel)
          : item.mode === this.activeMode && item.cefrLevel === this.activeLevel
      )
    );
    this.currentList = SRSEngine.studyOrder(pool, states).slice(0, isBeginner('vocab') ? BEGINNER_SESSION_SIZE : SESSION_SIZE);
    this.currentIndex = 0;
    this.sessionDone = 0;
    this.reviewCountInRun = 0;
    this.isStale = false;
    this.activeRemindCard = null;
  }

  /** Position within the whole session, counting the cards already remembered. */
  private progress(): { current: number; total: number; pct: number } {
    const total = Math.max(1, this.sessionDone + this.currentList.length);
    const current = Math.min(total, this.sessionDone + this.currentIndex + 1);
    return { current, total, pct: Math.round((this.sessionDone / total) * 100) };
  }

  public render(): HTMLElement {
    if (this.isStale) this.filterDeck();
    const modes = this.modesAtLevel();
    const { current, total: totalCount, pct: progressPct } = this.progress();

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
            <span class="vocab-count-indicator"><strong class="card-counter">${t('vocab.card_counter', { current, total: totalCount })}</strong></span><span class="vocab-counter-divider" style="opacity: 0.4; margin: 0 6px;">·</span><span class="streak-counter">${t('vocab.reviewed_count', { count: this.reviewCountInRun })}</span>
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
    const { current, total, pct } = this.progress();
    const counter = this.container.querySelector('.card-counter');
    if (counter) {
      counter.textContent = t('vocab.card_counter', { current, total });
    }
    const streakEl = this.container.querySelector('.streak-counter');
    if (streakEl) {
      streakEl.textContent = t('vocab.reviewed_count', { count: this.reviewCountInRun });
    }
    const fill = this.container.querySelector('.vocab-progress-fill') as HTMLElement | null;
    if (fill) {
      fill.style.width = `${pct}%`;
      fill.parentElement?.setAttribute('aria-valuenow', String(pct));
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
    if (isBeginner('vocab') && item.vietnamese) {
      this.renderBeginnerCard(slot, item, Boolean(srsState) || this.taught.has(item.id));
      return;
    }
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
      indexStr: `${this.progress().current} / ${this.progress().total}`,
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

  /** A beginner first meets the word with its meaning, then recalls it a few cards later. */
  private renderBeginnerCard(slot: Element, item: VocabItem, known: boolean): void {
    this.currentCardHandle = null;
    const pool = this.allDeck.filter(i => i.cefrLevel === 'A1').map(toBeginnerWord);
    const word = toBeginnerWord(item);
    slot.appendChild(beginnerCard(word, known ? meaningOptions(word, pool) : null, rating => {
      if (rating) {
        this.handleRate(item.id, rating, srsTier(item.cefrLevel));
      } else {
        this.taught.add(item.id);
        this.currentList = SRSEngine.requeue(this.currentList, this.currentIndex);
        this.renderCurrentCard();
      }
      scrollPageTop();
    }));
    HeaderHUD.setContextualDock(null);
  }

  private handleRate(cardId: string, rating: 'again' | 'good', cardLevel: number): void {
    const srsState = StorageManager.getCardState(cardId);
    const nextCardState = SRSEngine.rateCard(srsState, cardId, rating, cardLevel);
    StorageManager.setCardState(cardId, nextCardState);

    const prevIndex = this.currentIndex;
    const prevList = this.currentList;
    const prevDone = this.sessionDone;
    const prevRemind = this.activeRemindCard;
    const prevMode = this.activeMode;
    UndoManager.register(t('vocab.rated_undo'), () => {
      StorageManager.undoReview(cardId, srsState);
      // The session was rebuilt since (other topic, other visit): only the rating is taken back
      if (this.isStale || this.activeMode !== prevMode || !this.container.isConnected) return;
      this.reviewCountInRun = Math.max(0, this.reviewCountInRun - 1);
      this.currentIndex = prevIndex;
      this.currentList = prevList;
      this.sessionDone = prevDone;
      this.activeRemindCard = prevRemind;
      this.renderCurrentCard();
      this.updateProgressCounters();
    });

    this.reviewCountInRun += 1;
    ProgressionEngine.recordActivity('srs', 1);
    if (rating === 'good') {
      const item = this.activeRemindCard ?? this.currentList[this.currentIndex];
      SkillTreeEngine.advanceBranchMastery('collocations', item?.cefrLevel ?? this.activeLevel, 1);
    }

    // Forgotten cards come back a few cards later
    if (rating === 'again' && !this.activeRemindCard) {
      this.currentList = SRSEngine.requeue(this.currentList, this.currentIndex);
      this.renderCurrentCard();
      this.updateProgressCounters();
      return;
    }

    // A remembered card leaves the session; a surprise card was never part of the list
    if (this.activeRemindCard) {
      this.activeRemindCard = null;
    } else {
      this.currentList = this.currentList.filter((_, i) => i !== this.currentIndex);
      this.sessionDone += 1;
      if (this.currentIndex >= this.currentList.length) this.currentIndex = 0;

      if (this.currentList.length === 0) {
        AudioSynthesizer.play('level-up');
        UndoManager.dismiss();
        this.filterDeck();
        // The next session waits behind the completion screen, not the card that was just answered
        this.render();
        this.onBatchComplete?.();
        return;
      }

      // Roguelike surprise encounter logic:
      // Approximately every 7-10 reviews, roll chance to drop a Remind Card if not currently in one
      const rollForRemind = this.reviewCountInRun % 7 === 0 || Math.random() < 0.12;
      if (rollForRemind) {
        const state = StorageManager.loadState();
        const remindCandidate = SRSEngine.getRemindCard<VocabItem>(
          this.allDeck.filter(i => state.cardStates[i.id] && !this.currentList.some(c => c.id === i.id)),
          state.cardStates,
          srsTier(this.activeLevel)
        );

        if (remindCandidate) {
          this.activeRemindCard = remindCandidate;
          AudioSynthesizer.play('remind-drop');
          this.renderCurrentCard();
          this.updateProgressCounters();
          return;
        }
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
    this.isStale = true;
    HeaderHUD.setContextualDock(null);
  }
}
