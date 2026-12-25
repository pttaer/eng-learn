import { getLocale, t } from '../core/i18n';
import { orderForLearner } from '../core/level-filter';
import { SkillId, StorageManager } from '../utils/storage';
import { ProgressionEngine } from '../core/progression-engine';
import { AcousticHaptics } from '../core/acoustic-haptics';
import { backStack } from '../core/back-stack';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { attachSwipeCard } from '../core/gesture-kit';
import { openBottomSheet, renderOverflowButton } from '../core/mobile-ui-kit';
import { withPreservedScroll } from '../core/preserve-scroll';
/**
 * Drills route: short practice sets from A1 to C2, a phonemic chart (Sounds) and an
 * email builder (Email). Sets run in-place: answer, check, read the why.
 */

import { DrillItem, DrillResponse, DrillSet, DrillSetFile, DrillSkill, isItemCorrect, scoreSet, speakText } from '../core/exercise-engine';
import { renderSoundsPanel } from './sounds-chart';
import { renderEmailBuilder } from './email-builder';
import { renderEscapePathPanel } from './escape-path-panel';
import { renderWorldEnglishesPanel } from './world-englishes-panel';
import drillData from '../assets/data/drill-sets.json';

type Tab = 'drills' | 'escape' | 'accents' | 'sounds' | 'email';

const TABS: { id: Tab; label: string }[] = [
  { id: 'drills', label: 'Drills' },
  { id: 'escape', label: 'Escape Path' },
  { id: 'accents', label: 'World Englishes' },
  { id: 'sounds', label: 'Sounds' },
  { id: 'email', label: 'Email' },
];

const SKILLS: { id: DrillSkill | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'grammar', label: 'Grammar' },
  { id: 'vocabulary', label: 'Vocabulary' },
  { id: 'listening', label: 'Listening' },
  { id: 'pronunciation', label: 'Pronunciation' },
  { id: 'reading', label: 'Reading' },
  { id: 'writing', label: 'Writing' },
];

const SKILL_LEVEL_SOURCE: Record<DrillSkill, SkillId> = {
  grammar: 'grammar',
  vocabulary: 'vocab',
  listening: 'listening',
  pronunciation: 'speaking',
  reading: 'reading',
  writing: 'writing',
};

/** Explanations have a Vietnamese version; the English one is the fallback. */
const localised = (english: string, vietnamese?: string): string =>
  getLocale() === 'vi' && vietnamese ? vietnamese : english;

const minutesLabel = (n: number): string => t('drills.minutes', { n }, `${n} min`);

const skillLabel = (skill: DrillSkill): string =>
  t(('drills.skill_' + skill) as any, undefined, SKILLS.find(s => s.id === skill)?.label ?? skill);

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

/** Fixed pseudo-random rank: options look shuffled but do not move when the view redraws. */
function mixRank(text: string): number {
  let hash = 2166136261;
  for (const ch of text) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  hash ^= hash >>> 15;
  return Math.imul(hash, 2246822507) >>> 0;
}

/** Answer text shown after checking. */
function answerText(item: DrillItem): string {
  switch (item.type) {
    case 'choice': return item.options[item.answer];
    case 'stress': return item.options[item.answer];
    case 'gap': return item.answers[0];
    case 'truefalse': return item.answer ? t('drills.true_btn', undefined, 'True') : t('drills.false_btn', undefined, 'False');
    case 'match': return item.pairs.map(p => `${p.left} → ${p.right}`).join('; ');
  }
}

export class DrillsDossier {
  private readonly root = document.createElement('div');
  private readonly sets = (drillData as unknown as DrillSetFile).sets;
  private tab: Tab = 'drills';
  private standaloneMode: boolean = false;
  private skill: DrillSkill | 'all' = 'all';
  private active: DrillSet | null = null;
  private responses: Record<string, DrillResponse> = {};
  private checked = false;
  private playingId: string | null = null;
  private playToken = 0;

  constructor() {
    this.root.className = 'dossier-workspace drills-dossier';
    // Delegated listeners live on the root, which persists across draws.
    this.root.addEventListener('click', e => this.onClick(e));
    this.root.addEventListener('change', e => this.onChange(e));
    this.root.addEventListener('input', e => this.onInput(e));
    this.root.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const el = (e.target as HTMLElement).closest<HTMLElement>('[role="button"][data-action]');
        if (el && el.tagName !== 'BUTTON') {
          e.preventDefault();
          el.click();
        }
      }
    });
  }

  public render(): HTMLElement {
    this.draw();
    return this.root;
  }

  public openLab(tab: Tab, standalone: boolean = true): void {
    this.tab = tab;
    this.standaloneMode = standalone;
    if (tab !== 'drills') {
      this.active = null;
      this.stopPlayback();
    }
    if (this.root.isConnected) {
      this.draw();
    }
  }

  public teardown(): void {
    this.stopPlayback();
  }

  private draw(): void {
    const isSoundsPair = this.standaloneMode && (this.tab === 'sounds' || this.tab === 'accents');
    const visibleTabs = isSoundsPair
      ? [
          ...TABS.filter(tabItem => tabItem.id === 'sounds'),
          ...TABS.filter(tabItem => tabItem.id === 'accents'),
        ]
      : this.standaloneMode
        ? []
        : TABS;

    const headerTitle = (() => {
      if (!this.standaloneMode) return t('drills.head_title', undefined, 'Practice sets');
      switch (this.tab) {
        case 'escape': return t('drills.tab_escape', undefined, 'Escape Path');
        case 'sounds':
        case 'accents': return t('hub.lab_sounds_title', undefined, 'Sounds & Accents');
        case 'email': return t('drills.tab_email', undefined, 'Email Builder');
        default: return t('drills.head_title', undefined, 'Practice sets');
      }
    })();

    const tabsHtml = visibleTabs.length > 0
      ? isSoundsPair
        ? `<div class="ios-segmented-control drills-sounds-switch" role="tablist">${visibleTabs.map(tTab => `
            <button type="button" role="tab" class="ios-seg-btn ${tTab.id === this.tab ? 'is-active' : ''}" data-action="tab" data-value="${tTab.id}" aria-selected="${tTab.id === this.tab}">${t(('drills.tab_' + tTab.id) as any, undefined, tTab.label)}</button>`).join('')}
          </div>`
        : `<div class="drills-tabs" role="tablist">${visibleTabs.map(tTab => `
            <button type="button" role="tab" class="drill-tab" data-action="tab" data-value="${tTab.id}" aria-selected="${tTab.id === this.tab}">${t(('drills.tab_' + tTab.id) as any, undefined, tTab.label)}</button>`).join('')}
          </div>`
      : '';

    this.root.innerHTML = `
      <header class="drills-head">
        <span class="drill-kicker">${t('drills.head_kicker', undefined, 'DRILLS')}</span>
        <h2 class="drills-title">${headerTitle}</h2>
      </header>
      ${tabsHtml}
      <section class="drills-panel" role="tabpanel"></section>`;
    const panel = this.root.querySelector('.drills-panel') as HTMLElement;
    if (this.tab === 'drills') this.renderDrills(panel);
    else if (this.tab === 'escape') panel.appendChild(renderEscapePathPanel());
    else if (this.tab === 'accents') panel.appendChild(renderWorldEnglishesPanel());
    else if (this.tab === 'sounds') panel.appendChild(renderSoundsPanel());
    else panel.appendChild(renderEmailBuilder());
  }

  private selectedSetIdx = 0;

  private loadSavedSkill(): DrillSkill | 'all' {
    try {
      const saved = localStorage.getItem('eng_drills_last_skill') as DrillSkill | 'all' | null;
      if (saved && SKILLS.some(s => s.id === saved)) return saved;
    } catch { /* ignore */ }
    return 'all';
  }

  /** Sets at the learner's level first, then easier, then harder ones; skills take turns. */
  private setsForLearner(): DrillSet[] {
    const level = this.skill === 'all' ? StorageManager.getLearnerLevel() : StorageManager.getSkillLevel(SKILL_LEVEL_SOURCE[this.skill]);
    return orderForLearner(this.sets.filter(s => this.skill === 'all' || s.skill === this.skill), level, s => s.skill);
  }

  private renderDrills(panel: HTMLElement): void {
    if (this.active) {
      panel.innerHTML = this.runnerHtml(this.active);
      return;
    }
    if (this.skill === 'all') {
      const saved = this.loadSavedSkill();
      if (saved !== 'all') this.skill = saved;
    }
    const curSkill = SKILLS.find(s => s.id === this.skill) || SKILLS[0];
    const list = this.setsForLearner();
    if (this.selectedSetIdx >= list.length) this.selectedSetIdx = 0;
    const featured = list[this.selectedSetIdx];

    panel.innerHTML = `
      <div class="drills-top-bar">
        <button type="button" class="ui-filter-pill btn-drills-filter-pill">
          <span>${t('common.filter', undefined, 'Filter')}: ${t(('drills.skill_' + curSkill.id) as any, undefined, curSkill.label)} (${this.selectedSetIdx + 1}/${Math.max(1, list.length)}) ▾</span>
        </button>
        <div class="drills-overflow-slot"></div>
      </div>
      ${featured ? `
        <article class="drill-card swipeable-drill-card">
          <div class="drill-card-meta">
            <span class="drill-kicker">${esc(skillLabel(featured.skill))}</span>
            <span class="drill-meta-pill">${featured.cefrLevel} · ${minutesLabel(featured.minutes)}</span>
          </div>
          <h3 class="drill-card-title">${esc(featured.title)}</h3>
          <p class="drill-card-objective">${esc(localised(featured.objective, featured.objectiveVi))}</p>
          <button type="button" class="ui-primary-cta" data-action="open" data-value="${featured.id}">
            <span>${t('drills.start_btn', undefined, 'Start Drill')}</span>
          </button>
        </article>
      ` : ''}`;

    const stepSet = (delta: number) => {
      if (list.length <= 1) return;
      this.selectedSetIdx = (this.selectedSetIdx + delta + list.length) % list.length;
      this.renderDrills(panel);
    };

    const card = panel.querySelector('.swipeable-drill-card') as HTMLElement | null;
    if (card) {
      attachSwipeCard(card, {
        nudgeKey: 'drills_card',
        ariaLabel: t('drills.swipe_hint_aria', undefined, 'Swipe left or right to switch drill set'),
        onSwipeLeft: () => stepSet(1),
        onSwipeRight: () => stepSet(-1),
      });
    }

    const overflowSlot = panel.querySelector('.drills-overflow-slot');
    if (overflowSlot) {
      overflowSlot.appendChild(
        renderOverflowButton(t('drills.sets_count', undefined, 'Drill Options'), [
          {
            id: 'prev-set',
            label: t('common.prev', undefined, 'Previous'),
            disabled: list.length <= 1,
            onSelect: () => stepSet(-1),
          },
          {
            id: 'next-set',
            label: t('common.next', undefined, 'Next'),
            disabled: list.length <= 1,
            onSelect: () => stepSet(1),
          },
          ...list.map((s, idx) => ({
            id: s.id,
            label: s.title,
            subtitle: `${skillLabel(s.skill)} · ${s.cefrLevel} · ${minutesLabel(s.minutes)}`,
            active: idx === this.selectedSetIdx,
            onSelect: () => {
              this.selectedSetIdx = idx;
              this.openSet(s);
              this.renderDrills(panel);
            },
          })),
        ])
      );
    }

    panel.querySelector('.btn-drills-filter-pill')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      openBottomSheet({
        title: t('drills.skill_chips_aria', undefined, 'Filter by skill'),
        items: SKILLS.map(s => ({
          id: s.id,
          label: t(('drills.skill_' + s.id) as any, undefined, s.label),
          active: this.skill === s.id,
          onSelect: () => {
            this.skill = s.id;
            try { localStorage.setItem('eng_drills_last_skill', s.id); } catch { /* ignore */ }
            this.selectedSetIdx = 0;
            this.renderDrills(panel);
          },
        })),
      });
    });
  }

  private runnerHtml(set: DrillSet): string {
    const hasAudio = set.items.some(i => i.speak);
    const score = this.checked ? scoreSet(set, this.responses) : null;
    const answeredCount = set.items.filter(item => {
      const r = this.responses[item.id];
      return r !== undefined && r !== null && r !== '';
    }).length;
    const passage = set.passage ? `<div class="drill-passage">${esc(set.passage)}</div>` : '';
    const listen = hasAudio
      ? `<button type="button" class="drill-btn drill-btn-ghost" data-action="listen-all">${this.playingId ? t('drills.stop', undefined, 'Stop') : t('drills.listen_along', undefined, 'Listen along')}</button>`
      : '';
    const footer = score
      ? `<div class="drill-score ${score.correct === score.total ? 'is-perfect' : ''}" aria-live="polite">
           <span class="drill-score-num">${score.correct}/${score.total}</span>
           <span class="drill-score-label">${t('drills.score_correct', undefined, 'correct')}</span>
         </div>
         <button type="button" class="ui-primary-cta" data-action="reset">${t('drills.try_again', undefined, 'Try again')}</button>`
      : `<button type="button" class="ui-primary-cta" data-action="check">${t('drills.check_answers', undefined, 'Check answers')}</button>`;
    return `
      <div class="drill-runner-head">
        <button type="button" class="drill-btn drill-btn-ghost drill-back-btn" data-action="back">‹ ${t('drills.all_sets', undefined, 'All sets')}</button>
        <span class="drill-meta-pill">${set.cefrLevel} · ${minutesLabel(set.minutes)} · ${answeredCount}/${set.items.length}</span>
      </div>
      <div class="drill-runner-intro">
        <h3 class="drill-card-title">${esc(set.title)}</h3>
        <p class="drill-card-objective">${esc(localised(set.objective, set.objectiveVi))}</p>
      </div>
      ${passage}
      <div class="drill-items">${set.items.map((item, n) => this.itemHtml(item, n)).join('')}</div>
      <div class="drill-actions">${listen}${footer}</div>`;
  }

  private itemHtml(item: DrillItem, n: number): string {
    const resp = this.responses[item.id];
    const isCorrect = this.checked ? isItemCorrect(item, resp) : false;
    const status = this.checked ? (isCorrect ? 'is-right' : 'is-wrong') : '';
    const statusMark = this.checked
      ? `<span class="drill-item-status" aria-hidden="true">${isCorrect ? '✓' : '✕'}</span>`
      : '';
    const playing = this.playingId === item.id ? 'is-playing' : '';
    const disabled = this.checked ? 'disabled' : '';
    const play = item.speak
      ? `<button type="button" class="drill-btn drill-btn-ghost drill-play-btn" data-action="play" data-item="${item.id}" aria-label="${t('drills.play_item_aria', { n: n + 1 })}">${t('drills.play_btn', undefined, 'Play ▶')}</button>`
      : '';
    let body = '';
    switch (item.type) {
      case 'choice':
        body = `<p class="drill-prompt">${esc(item.prompt)}</p>${this.optionsHtml(item.id, item.options, resp, disabled, '')}`;
        break;
      case 'stress':
        body = `<p class="drill-prompt">${t('drills.stress_for', undefined, 'Stress pattern for')} <strong class="drill-mono">${esc(item.word)}</strong></p>${this.optionsHtml(item.id, item.options, resp, disabled, 'drill-mono')}`;
        break;
      case 'gap': {
        const value = typeof resp === 'string' ? esc(resp) : '';
        const field = `<input type="text" class="drill-gap" data-gap="${item.id}" value="${value}" aria-label="${t('drills.answer_item_aria', { n: n + 1 })}" autocomplete="off" autocapitalize="off" spellcheck="false" ${disabled}>`;
        body = `<p class="drill-prompt">${esc(item.prompt).replace('___', field)}</p>`;
        break;
      }
      case 'truefalse':
        body = `<p class="drill-prompt">${esc(item.statement)}</p>
          <div class="drill-options drill-options-tf">${[true, false].map(v => `
            <button type="button" class="drill-option ${resp === v ? 'is-selected' : ''}" data-action="tf" data-item="${item.id}" data-value="${v}" aria-pressed="${resp === v}" ${disabled}>${v ? t('drills.true_btn', undefined, 'True') : t('drills.false_btn', undefined, 'False')}</button>`).join('')}
          </div>`;
        break;
      case 'match': {
        const shown = [...item.pairs.map(p => p.right)].sort((a, b) => mixRank(item.id + a) - mixRank(item.id + b));
        const chosen = Array.isArray(resp) ? resp : [];
        body = `<p class="drill-prompt">${t('drills.match_partner', undefined, 'Match each item to its partner')}</p><div class="drill-pairs">` + item.pairs.map((p, i) => `
          <div class="drill-pair">
            <span class="drill-pair-left">${esc(p.left)}</span>
            <select class="drill-select" data-match="${item.id}" data-pair="${i}" aria-label="${esc(t('drills.match_item_aria', { item: p.left }))}" ${disabled}>
              <option value="">${t('drills.choose_option', undefined, 'Choose…')}</option>
              ${shown.map(r => `<option value="${esc(r)}" ${chosen[i] === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}
            </select>
          </div>`).join('') + `</div>`;
        break;
      }
    }
    const feedback = this.checked
      ? `<div class="drill-feedback">
           <p class="drill-answer"><strong>${t('drills.answer_prefix', undefined, 'Answer:')}</strong> ${esc(answerText(item))}</p>
           <p class="drill-why">${esc(localised(item.why, item.whyVi))}</p>
         </div>`
      : '';
    return `
      <div class="drill-item ${status} ${playing}" data-item-card="${item.id}">
        <div class="drill-item-head">
          <span class="drill-item-num">${String(n + 1).padStart(2, '0')}</span>
          <div class="drill-item-head-actions">${play}${statusMark}</div>
        </div>
        ${body}
        ${feedback}
      </div>`;
  }

  private optionsHtml(itemId: string, options: string[], resp: DrillResponse, disabled: string, extraClass: string): string {
    return `<div class="drill-options">${options.map((opt, i) => `
      <button type="button" class="drill-option ${extraClass} ${resp === i ? 'is-selected' : ''}" data-action="pick" data-item="${itemId}" data-value="${i}" aria-pressed="${resp === i}" ${disabled}>${esc(opt)}</button>`).join('')}
    </div>`;
  }

  private onClick(e: Event): void {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
    if (!el || !this.root.contains(el)) return;
    const action = el.dataset.action;
    const value = el.dataset.value ?? '';
    const itemId = el.dataset.item ?? '';

    switch (action) {
      case 'tab':
        AcousticHaptics.tap();
        this.tab = value as Tab;
        this.stopPlayback();
        break;
      case 'skill':
        AcousticHaptics.tap();
        this.skill = value as DrillSkill | 'all';
        break;
      case 'open':
        AcousticHaptics.tap();
        this.openSet(this.sets.find(s => s.id === value) ?? null);
        break;
      case 'back':
        AcousticHaptics.tap();
        this.active = null;
        this.stopPlayback();
        break;
      case 'pick':
        if (!this.checked) this.responses[itemId] = Number(value);
        break;
      case 'tf':
        if (!this.checked) this.responses[itemId] = value === 'true';
        break;
      case 'check':
        if (this.checked) return;
        this.checked = true;
        this.stopPlayback();
        this.recordResult();
        break;
      case 'reset':
        this.responses = {};
        this.checked = false;
        break;
      case 'play': {
        const item = this.active?.items.find(i => i.id === itemId);
        if (item?.speak) {
          this.stopPlayback();
          speakText(item.speak, item.accent);
        }
        break;
      }
      case 'listen-all':
        if (this.playingId) this.stopPlayback();
        else this.playAll();
        break;
      default:
        return;
    }
    withPreservedScroll(this.root, () => this.draw());
  }

  private openSet(set: DrillSet | null): void {
    this.active = set;
    this.responses = {};
    this.checked = false;
    this.stopPlayback();
    if (!set) return;
    // The phone's Back button returns to the list of sets first
    backStack.push('drill-set', () => {
      if (!this.root.isConnected || !this.active) return false;
      this.openSet(null);
      withPreservedScroll(this.root, () => this.draw());
      return true;
    });
  }

  /** A checked set counts as practice, pays for each right answer the first time that day, and files the misses. */
  private recordResult(): void {
    const set = this.active;
    if (!set) return;
    const isAnswered = (item: DrillItem) => {
      const r = this.responses[item.id];
      return r !== undefined && r !== null && r !== '' && !(Array.isArray(r) && r.every(v => !v));
    };
    if (!set.items.some(isAnswered)) return;

    const paidKey = `drill:${set.id}`;
    const firstTimeToday = ProgressionEngine.activityToday(paidKey) === 0;
    ProgressionEngine.recordActivity('drill', 1);
    if (firstTimeToday) {
      ProgressionEngine.recordActivity(paidKey, 1);
      const { correct } = scoreSet(set, this.responses);
      if (correct > 0) ProgressionEngine.addXP(correct * 5);
    }

    // Only questions that make sense on their own go to the Mistake Vault, with what the learner really answered
    if (set.passage || set.skill === 'listening' || set.skill === 'pronunciation' || set.skill === 'reading') return;
    for (const item of set.items) {
      if (item.speak || !isAnswered(item) || isItemCorrect(item, this.responses[item.id])) continue;
      if (item.type !== 'choice' && item.type !== 'gap') continue;
      window.dispatchEvent(new CustomEvent('mistake:logged', { detail: {
        sourceModule: set.skill,
        category: set.skill === 'vocabulary' ? 'LEXICAL_COLLOCATION' : 'SYNTACTIC',
        cefrLevel: set.cefrLevel,
        prompt: item.prompt,
        learnerInput: item.type === 'choice' ? item.options[this.responses[item.id] as number] : String(this.responses[item.id]).trim(),
        expectedOutput: answerText(item),
        explanation: item.why,
        l1VietnameseTip: item.whyVi,
      } }));
    }
  }

  private onChange(e: Event): void {
    const el = e.target as HTMLSelectElement;
    if (!el.dataset.match || this.checked) return;
    const itemId = el.dataset.match;
    const pair = Number(el.dataset.pair);
    const current = Array.isArray(this.responses[itemId]) ? (this.responses[itemId] as string[]) : [];
    const next = [...current];
    next[pair] = el.value;
    this.responses[itemId] = next;
  }

  private onInput(e: Event): void {
    const el = e.target as HTMLInputElement;
    if (el.dataset.gap && !this.checked) this.responses[el.dataset.gap] = el.value;
  }

  /** Speak each item with speak text in turn, marking the active item. */
  private playAll(): void {
    if (!this.active) return;
    const items = this.active.items.filter(i => i.speak);
    if (!items.length) return;
    const token = ++this.playToken;
    const step = (k: number): void => {
      if (token !== this.playToken) return;
      if (k >= items.length) {
        this.playingId = null;
        this.draw();
        return;
      }
      const item = items[k];
      this.playingId = item.id;
      this.draw();
      this.root.querySelector(`[data-item-card="${item.id}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      speakText(item.speak as string, item.accent, () => step(k + 1));
    };
    step(0);
  }

  private stopPlayback(): void {
    this.playToken++;
    this.playingId = null;
    AudioSynthesizer.stopSpeech();
  }
}
