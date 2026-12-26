const NODE_BRANCH_META: Record<string, { name: string; icon: string }> = {
  reading: { name: 'Reading', icon: 'book' },
  writing: { name: 'Writing', icon: 'edit' },
  listening: { name: 'Listening', icon: 'volume' },
  speaking: { name: 'Speaking', icon: 'messageCircle' },
  grammar: { name: 'Grammar', icon: 'layers' },
  collocations: { name: 'Vocabulary', icon: 'compass' },
  collocations_grammar: { name: 'Collocations & Grammar', icon: 'compass' },
  mediation: { name: 'Mediation', icon: 'globe' },
};

import { getAppSkin } from '../core/app-skin';
import { icon } from '../utils/icons';
import { getTutorTone, owl, OwlMood } from '../utils/owl';
import { owlComesAlong } from './owl-company-peek';
import { openOwlTalk } from './owl-talk-screen';
import { SKILL_BRANCHES } from '../core/skill-tree-data';
import { SkillTreeEngine } from '../core/skill-tree-engine';
import { RouteId, isHubUnlocked } from '../core/router';
import { backStack } from '../core/back-stack';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { MotionEngine } from '../core/motion-engine';
import { StorageManager } from '../utils/storage';
import { ProgressionEngine } from '../core/progression-engine';
import { NebulaCanvas } from '../core/perspective-canvas';
import { ConstellationEngine } from './constellation-engine';
import type { Cefr } from '../core/cefr';
import { t } from '../core/i18n';
import { getDiscoveryTier, renderWelcomeStarterBanner } from '../core/progressive-guide';
import { PlacementQuiz } from './placement-quiz';
import { withPreservedScroll } from '../core/preserve-scroll';


/** Rough length of one daily task, shown before the learner has done any. */
const TASK_MINUTES: Partial<Record<RouteId, number>> = { sounds: 3, colloc: 3, vocab: 3, drills: 3, speak: 4, listen: 4, grammar: 4, read: 5, write: 5, mediate: 5 };

export class SkillTreeView {
  private container: HTMLElement;
  private nebulaCanvas: NebulaCanvas | null = null;
  private viewMode: 'map' | 'deck' | '3d' = 'map';
  private activeBranchIdx: number = 0;
  private panZoomTeardown: (() => void) | null = null;
  public onNavigate?: (route: RouteId) => void;
  public on3DModeChange?: (active: boolean) => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'skill-tree-view interactive';
    if (typeof window !== 'undefined' && ConstellationEngine.isMobileViewport()) {
      this.viewMode = 'deck';
    }
    window.addEventListener('learner-level-change', () => {
      if (this.container.isConnected) this.render();
    });
    window.addEventListener('eng:guide-changed', () => {
      if (this.container.isConnected) this.render();
    });
    this.bindKeyboard();
  }

  public getViewMode(): 'map' | 'deck' | '3d' {
    return this.viewMode;
  }

  public setViewMode(mode: 'map' | 'deck' | '3d'): void {
    const changed = this.viewMode !== mode;
    this.viewMode = mode;
    this.on3DModeChange?.(mode === '3d');
    if (changed && this.container.isConnected) {
      this.render();
    }
  }

  public render(): HTMLElement {
    // The Star Map and the 3D core belong to the older space look; the slash style only has the list
    if (getAppSkin() === 'slash') this.viewMode = 'deck';
    if (this.viewMode === '3d') {
      if (this.nebulaCanvas) {
        this.nebulaCanvas.destroy();
        this.nebulaCanvas = null;
      }
      if (this.panZoomTeardown) {
        this.panZoomTeardown();
        this.panZoomTeardown = null;
      }
      this.container.innerHTML = `
        <div class="skill-tree-shell view-mode-3d" style="width: 100%; max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; pointer-events: none;">
          <div style="pointer-events: auto; width: 100%;">${this.renderViewSwitcher()}</div>
          <p class="mode-3d-caption" style="margin: 8px 16px 0; font-size: 12px; color: var(--ink-secondary); text-align: center;">${t('tree.mode_3d_hint', undefined, 'Interactive 3D skill core — drag to rotate or tap a node to practice')}</p>
        </div>
      `;
      const starterMount = this.container.querySelector('.starter-banner-mount');
    const starterBanner = renderWelcomeStarterBanner(
      () => {
        window.dispatchEvent(new CustomEvent('learner-level-change'));
      },
      () => PlacementQuiz.open(),
      () => this.onNavigate?.('vocab')
    );
    if (starterMount && starterBanner) {
      starterMount.appendChild(starterBanner);
      const areasBtn = this.container.querySelector('.mobile-skill-deck') as HTMLElement | null;
      if (areasBtn) areasBtn.style.display = 'none';
    }

    this.bindEvents();
      this.on3DModeChange?.(true);
      return this.container;
    }

    this.on3DModeChange?.(false);
    // On the list the other two views are extras; in them this is the way back
    const switcher = this.renderViewSwitcher();

    this.container.innerHTML = `
      <div class="skill-tree-shell ${this.viewMode === 'deck' ? 'view-mode-deck' : 'view-mode-map'}" style="width: 100%; height: 100%; margin: 0 auto; display: flex; flex-direction: column; justify-content: ${this.viewMode === 'deck' ? 'flex-start' : 'space-between'}; box-sizing: border-box;">
        <div class="starter-banner-mount"></div>
        <!-- 1. Unified Command Header & Today's Short Workout -->
        ${this.renderWorkoutBanner()}
        ${this.renderOwlNote()}

        ${this.viewMode === 'deck' ? '' : switcher}

        ${this.viewMode === 'deck' ? `
          <!-- Mobile Skill Deck Carousel / List -->
          ${this.renderMobileSkillDeck()}
          ${switcher ? `<details class="view-more today-map-more"><summary>${t('tree.see_map')}</summary>${switcher}</details>` : ''}
        ` : `
          <!-- 2. Skyrim-Style Rotating Constellation Star Map -->
          <div class="constellation-container skyrim-constellation-stage" style="position: relative; width: 100%; flex: 1 1 auto; min-height: 460px; margin-top: 6px; margin-bottom: 12px; background: radial-gradient(circle at 50% 25%, color-mix(in srgb, var(--accent-gold) 10%, transparent), transparent 72%), var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; justify-content: space-between; box-shadow: var(--shadow-card);">
            <canvas class="constellation-nebula-canvas" id="constellation-nebula-canvas" style="position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1;"></canvas>
            <div class="skyrim-constellation-content" style="position: relative; z-index: 2; display: flex; flex-direction: column; flex: 1 1 auto; justify-content: space-between;">
              ${this.renderSkyrimConstellation()}
            </div>
          </div>

          <!-- 3. 6 Branches Reference Grid -->
          <div class="branches-summary-grid" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; flex: 0 0 auto;">
            ${this.renderBranchesSummary()}
          </div>
        `}
      </div>
    `;

    const starterMount = this.container.querySelector('.starter-banner-mount');
    const starterBanner = renderWelcomeStarterBanner(
      () => {
        window.dispatchEvent(new CustomEvent('learner-level-change'));
      },
      () => PlacementQuiz.open(),
      () => this.onNavigate?.('vocab')
    );
    if (starterMount && starterBanner) {
      starterMount.appendChild(starterBanner);
      const areasBtn = this.container.querySelector('.mobile-skill-deck') as HTMLElement | null;
      if (areasBtn) areasBtn.style.display = 'none';
    }

    this.bindEvents();

    const reduceMotion = document.documentElement.dataset.motion === 'reduce' ||
      (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    if (this.viewMode === 'map') {
      // Initialize Deep-Space Starfield Nebula
      const nebulaEl = this.container.querySelector('.constellation-nebula-canvas') as HTMLCanvasElement | null;
      if (nebulaEl && !reduceMotion) {
        if (this.nebulaCanvas) {
          this.nebulaCanvas.destroy();
        }
        this.nebulaCanvas = new NebulaCanvas(nebulaEl);
      }

      // Skyrim Star Map uses horizontal swipe/ring rotation instead of cramped pan/zoom
      if (this.panZoomTeardown) {
        this.panZoomTeardown();
        this.panZoomTeardown = null;
      }

      // Procedural entrance animations via MotionEngine (skip heavy SVG/infinite loops on compact mobile)
      const isCompactMobile = typeof window !== 'undefined' && window.innerWidth <= 768;
      if (!isCompactMobile) {
        setTimeout(() => {
          if (!this.container.isConnected || reduceMotion) return;
          const lines = this.container.querySelectorAll('.constellation-line');
          if (lines.length > 0) MotionEngine.drawSvgLines(lines as any);

          const nodes = Array.from(this.container.querySelectorAll<SVGElement>('.constellation-node'));
          if (nodes.length > 0) MotionEngine.staggerEntrance(nodes, { delayStep: 25 });

          MotionEngine.riseIn(this.container.querySelectorAll('.branch-summary-card'), 60);
          MotionEngine.fillBars(this.container.querySelectorAll('.branch-bar'));
          MotionEngine.breathe(this.container.querySelectorAll('.star-halo, .summit-halo'));
        }, 40);
      }
    } else {
      // In Deck mode
      if (this.nebulaCanvas) {
        this.nebulaCanvas.destroy();
        this.nebulaCanvas = null;
      }
      if (this.panZoomTeardown) {
        this.panZoomTeardown();
        this.panZoomTeardown = null;
      }

      setTimeout(() => {
        if (!this.container.isConnected || reduceMotion) return;
        MotionEngine.riseIn(this.container.querySelectorAll('.deck-branch-card'), 50);
      }, 40);
    }

    return this.container;
  }

  // Today's drills are counted from real review timestamps, dynamically scaled to learner's CEFR level.
  public getWorkout() {
    const start = new Date().setHours(0, 0, 0, 0);
    const done = { colloc: 0, writing: 0, speaking: 0, vocab: 0, grammar: 0, reading: 0, listen: 0 };
    for (const [id, st] of Object.entries(StorageManager.loadState().cardStates)) {
      if (!st || (st.lastReviewed ?? 0) < start) continue;
      if (id.startsWith('colloc-')) done.colloc++;
      else if (id.startsWith('writing-') || id.startsWith('write-')) done.writing++;
      else if (id.startsWith('speaking-') || id.startsWith('speak-')) done.speaking++;
      else if (id.startsWith('vocab-') || id.startsWith('saved-')) done.vocab++;
      else if (id.startsWith('gram-')) done.grammar++;
      else if (id.startsWith('read-') || id.startsWith('reading-') || id.startsWith('mine-')) done.reading++;
      else if (id.startsWith('listen-') || id.startsWith('passage-')) done.listen++;
    }

    // Articles read to the end count too, not only word cards
    done.reading += ProgressionEngine.activityToday('reading');

    const level: Cefr = StorageManager.getLearnerLevel() || 'B2';
    const profile = StorageManager.getOnboardingProfile();
    if (profile && profile.goals.length > 0) {
      const cardTarget = profile.pace === 'light' ? 5 : profile.pace === 'steady' ? 8 : 12;
      const beginner = level === 'A1' || level === 'A2';
      const speakTask = { route: 'speak' as RouteId, ok: done.speaking >= 1, label: t('tree.goal_task_speak', undefined, '1 Guided Speaking Take') };
      const sounds = { route: 'sounds' as RouteId, ok: ProgressionEngine.activityToday('sounds') >= 1, label: t('tree.goal_task_sounds', undefined, '1 Sound & Pronunciation Drill') };
      const phrases = { route: 'colloc' as RouteId, ok: done.colloc >= cardTarget, label: `${Math.min(done.colloc, cardTarget)}/${cardTarget} ${t('tree.task_colloc_reviewed', undefined, 'Collocations Reviewed')}` };
      const goalTaskMap: Record<string, Array<{ route: RouteId; ok: boolean; label: string }>> = {
        // Beginners warm up with sounds and phrases before they have to speak on their own
        speaking: beginner ? [sounds, phrases, speakTask] : [speakTask, sounds],
        listening: [
          { route: 'listen' as RouteId, ok: done.listen >= 1, label: t('tree.goal_task_listen', undefined, '1 Natural Listening Pass') },
          beginner
            ? { route: 'drills' as RouteId, ok: ProgressionEngine.activityToday('drill') >= 1, label: t('tree.goal_task_drill', undefined, '1 short exercise') }
            : { route: 'mediate' as RouteId, ok: ProgressionEngine.activityToday('mediation') >= 1, label: t('tree.goal_task_mediate', undefined, '1 Active Comprehension') },
        ],
        vocab: [
          { route: 'vocab' as RouteId, ok: done.vocab >= cardTarget, label: `${Math.min(done.vocab, cardTarget)}/${cardTarget} ${t('tree.task_vocab_cards', undefined, 'Vocabulary Cards')}` },
          phrases,
        ],
        reading_writing: [
          { route: 'read' as RouteId, ok: done.reading >= 1, label: t('tree.goal_task_read', undefined, '1 Focused Reading Pass') },
          { route: 'write' as RouteId, ok: done.writing >= 1, label: t('tree.goal_task_write', undefined, '1 Short Writing Practice') },
        ],
      };

      const seenRoutes = new Set<RouteId>();
      const personalized: Array<{ route: RouteId; ok: boolean; label: string }> = [];
      for (const g of profile.goals) {
        for (const item of goalTaskMap[g] ?? []) {
          if (!seenRoutes.has(item.route) && personalized.length < 3) {
            seenRoutes.add(item.route);
            personalized.push(item);
          }
        }
      }
      if (personalized.length < 3 && !seenRoutes.has('colloc')) {
        personalized.push(phrases);
      }
      return {
        level,
        personalized: true,
        tasks: personalized,
        left: personalized.filter(task => !task.ok).length,
        next: personalized.find(task => !task.ok)?.route ?? ('tree' as RouteId),
      };
    }

    const count = (route: 'vocab' | 'colloc', target: number) => ({
      route: route as RouteId,
      ok: done[route] >= target,
      label: `${Math.min(done[route], target)}/${target} ${t(route === 'vocab' ? 'tree.task_vocab_cards' : 'tree.task_colloc_reviewed')}`,
    });
    const listen = { route: 'listen' as RouteId, ok: done.listen >= 1, label: t('tree.task_listen_one') };
    const speak = { route: 'speak' as RouteId, ok: done.speaking >= 1, label: t('tree.task_speak_one') };
    const grammar = { route: 'grammar' as RouteId, ok: done.grammar >= 1, label: t('tree.task_grammar_one') };
    const read = { route: 'read' as RouteId, ok: done.reading >= 1, label: t('tree.task_read_one') };
    const write = { route: 'write' as RouteId, ok: done.writing >= 1, label: t('tree.task_write_one') };

    // Listening and speaking stay in every day; reading and writing grow with the level
    const plans: Record<string, Array<{ route: RouteId; ok: boolean; label: string }>> = {
      A1: [count('vocab', 8), listen, speak],
      A2: [count('vocab', 8), count('colloc', 5), listen, speak],
      B1: [count('vocab', 8), count('colloc', 8), grammar, listen, speak],
      B2: [count('colloc', 10), listen, speak, read],
      C1: [count('colloc', 12), read, speak, write],
      C2: [count('colloc', 12), listen, speak, write],
    };
    const tasks = plans[level] ?? plans.C2;

    return { level, personalized: false, tasks, left: tasks.filter(t => !t.ok).length, next: tasks.find(t => !t.ok)?.route ?? ('tree' as RouteId) };
  }

  public teardown(): void {
    const modal = document.getElementById('skill-node-modal');
    if (modal) modal.remove();
    if (this.nebulaCanvas) {
      this.nebulaCanvas.destroy();
      this.nebulaCanvas = null;
    }
    if (this.panZoomTeardown) {
      this.panZoomTeardown();
      this.panZoomTeardown = null;
    }
  }

  private renderWorkoutBanner(): string {
    const { tasks, left, level } = this.getWorkout();
    const total = Math.max(1, tasks.length);
    const done = tasks.length - left;
    const current = tasks.findIndex(task => !task.ok);
    const streak = ProgressionEngine.getState().streak;
    const streakText = t('tree.streak_days', { n: streak }, `${streak}-day streak`);
    // Nothing left to open once every task is done; both skins already show the "all done" line
    const cta = left === 0 ? '' : `
      <button type="button" class="ui-primary-cta btn-continue-workout">
        <span>${t('tree.today_cta', undefined, "Start today's workout")}</span> ${icon('arrowRight')}
      </button>`;

    // Before the first finished task, a big 0 says nothing: name the lesson and how short it is
    const firstDay = done === 0 && current >= 0 && Object.keys(StorageManager.loadState().cardStates).length === 0;

    if (getAppSkin() === 'slash') {
      return `
      <section class="workout-banner today-slash">
        <div class="today-slash-head">
          <div>
            <h1>${t('nav.today', undefined, 'Today')}</h1>
            <p class="today-slash-meta">${level}${streak > 0 ? ` · ${streakText}` : ''}</p>
          </div>
          ${firstDay ? '' : `<div class="today-burst" role="img" aria-label="${done} ${t('tree.of_tasks', { n: total }, `of ${total} tasks`)}"><strong>${done}/${total}</strong></div>`}
        </div>
        <ol class="today-cards">
          ${tasks.map((task, i) => `
          <li class="today-stop ${task.ok ? 'is-done' : ''} ${i === current ? 'is-current' : ''}">
            <button type="button" class="today-stop-btn" data-route="${task.route}">
              <span class="today-stop-text">
                ${i === current ? `<span class="today-up">${t('tree.up_next', undefined, 'Up next')}</span>` : ''}
                <span class="today-stop-name">${task.label}</span>
              </span>
              ${icon(task.ok ? 'check' : 'chevronRight', 20)}
            </button>
          </li>`).join('')}
        </ol>
        ${left === 0 ? `<p class="today-clear">${t('tree.all_done', undefined, 'ALL DONE')}</p>` : ''}
        ${cta}
      </section>`;
    }

    if (getAppSkin() === 'metro') {
      return `
      <section class="workout-banner today-metro">
        <div class="today-sign">
          <h1>${t('nav.today', undefined, 'Today')}</h1><span class="today-level">${level}</span>
          ${streak > 0 ? `<p>${streakText}</p>` : ''}
        </div>
        <ol class="today-line">
          ${tasks.map((task, i) => `
          <li class="today-stop ${task.ok ? 'is-done' : ''} ${i === current ? 'is-current' : ''}" data-line="${task.route}">
            <button type="button" class="today-stop-btn" data-route="${task.route}">
              ${i === current ? `<span class="today-here">${t('tree.you_are_here', undefined, 'You are here')}</span>` : ''}
              <span class="today-stop-name">${task.label}</span>
            </button>
          </li>`).join('')}
          <li class="today-end">${left === 0 ? t('tree.all_done', undefined, 'ALL DONE') : t('tree.line_end', undefined, 'Done for today')}</li>
        </ol>
        ${cta}
      </section>`;
    }

    // Partial credit: "4/10 cards" counts as 0.4 of a task
    const share = tasks.reduce((sum, task) => {
      const m = /^(\d+)\/(\d+)/.exec(task.label);
      return sum + (task.ok ? 1 : m ? Math.min(1, Number(m[1]) / Math.max(1, Number(m[2]))) : 0);
    }, 0) / total;
    const ring = 2 * Math.PI * 128;
    const rest = tasks.filter((task, i) => !task.ok && i !== current).map(task => task.label);
    if (firstDay) {
      return `
      <section class="workout-banner today-halo is-first-day">
        <div class="today-halo-head"><h1>${t('nav.today', undefined, 'Today')}</h1><span>${level}</span></div>
        <p class="today-first-label">${t('tree.up_next', undefined, 'Up next')}</p>
        <p class="today-next">${tasks[current].label}</p>
        <p class="today-first-time">${t('tree.about_minutes', { n: TASK_MINUTES[tasks[current].route] ?? 4 }, 'About {n} minutes')}</p>
        ${cta}
        ${rest.length ? `<p class="today-rest">${t('tree.then', { list: rest.join(', ') }, `Then: ${rest.join(', ')}`)}</p>` : ''}
      </section>`;
    }
    return `
      <section class="workout-banner today-halo">
        <div class="today-halo-head"><h1>${t('nav.today', undefined, 'Today')}</h1><span>${level}${streak > 0 ? ` · ${streakText}` : ''}</span></div>
        <div class="today-ring">
          <svg viewBox="0 0 300 300" aria-hidden="true">
            <circle class="ring-track" cx="150" cy="150" r="128"/>
            ${share > 0 ? `<circle class="ring-arc" cx="150" cy="150" r="128" transform="rotate(-90 150 150)" stroke-dasharray="${(ring * share).toFixed(1)} ${ring.toFixed(1)}"/>` : ''}
            <circle class="ring-core" cx="150" cy="150" r="113"/>
          </svg>
          <div class="today-ring-text"><strong>${done}</strong><span>${t('tree.of_tasks', { n: total }, `of ${total} tasks`)}</span></div>
        </div>
        <p class="today-next">${current >= 0 ? tasks[current].label : t('tree.all_done', undefined, 'ALL DONE')}</p>
        ${rest.length ? `<p class="today-rest">${t('tree.then', { list: rest.join(', ') }, `Then: ${rest.join(', ')}`)}</p>` : ''}
        ${cta}
      </section>`;
  }

  /** Cô Cú comments on today's progress, in the voice the learner picked in her tab. Tapping her opens the next task and she comes along; talking is its own button until the day is done. */
  private renderOwlNote(): string {
    const { tasks, left } = this.getWorkout();
    const stage = left === 0 ? 'done' : left === tasks.length ? 'start' : 'going';
    const tone = getTutorTone() ?? 'gentle';
    const faces: Record<typeof tone, Record<typeof stage, OwlMood>> = {
      gentle: { start: 'kiss', going: 'cheer', done: 'hug' },
      snark: { start: 'pout', going: 'unimpressed', done: 'shy' },
    };
    const canTalk = isHubUnlocked('tutor');
    // With nothing left to open and no model to talk to, she just praises: not a button
    const main = left > 0 || canTalk ? 'button' : 'div';
    return `
      <div class="owl-note">
        <${main} ${main === 'button' ? 'type="button" ' : ''}class="owl-note-main ${left > 0 ? 'is-next' : canTalk ? 'is-talk' : ''}">
        ${owl({ mood: faces[tone][stage] })}
        <span class="owl-note-text">
          <strong>${t('tutor.name', undefined, 'Miss Owl')}</strong>
          <span>${t(`mascot.${stage}_${tone}`, { n: left })}</span>
          ${left > 0 || !canTalk ? '' : `<span class="owl-note-cta">${t('talk.open')}</span>`}
        </span>
        ${left > 0 ? icon('chevronRight', 20) : ''}
        </${main}>
        ${left > 0 && canTalk ? `<button type="button" class="owl-note-chat is-talk">${t('talk.only')}</button>` : ''}
      </div>`;
  }

  private formatNodeLabel(title: string): [string, string] {
    if (title.includes('(')) {
      const parts = title.split('(');
      return [parts[0].trim(), `(${parts[1]}`];
    }
    const words = title.split(' ');
    if (words.length <= 2 || title.length <= 15) {
      return [title, ''];
    }
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  }


  private renderSkyrimConstellation(): string {
    const branches = Object.values(SKILL_BRANCHES);
    const total = branches.length;
    const idx = ((this.activeBranchIdx % total) + total) % total;
    const branch = branches[idx];
    const nodes = [...branch.nodes].sort((a, b) => a.level - b.level);
    const masteredCount = nodes.filter(n => SkillTreeEngine.getNodeStatus(n.id) === 'mastered').length;
    const bName = t(`branch.${branch.id}.name`, undefined, branch.name);
    const bTagline = t(`branch.${branch.id}.tagline`, undefined, branch.tagline);

    // Skyrim-style zigzag star positions (8 levels from bottom to top, centered in 380x420)
    const starCoords: Array<[number, number, 'left' | 'right']> = [
      [190, 386, 'right'],
      [158, 336, 'left'],
      [222, 286, 'right'],
      [162, 236, 'left'],
      [220, 186, 'right'],
      [160, 136, 'left'],
      [214, 88, 'right'],
      [182, 42, 'right'],
    ];

    let linesSvg = '';
    for (let i = 0; i < nodes.length - 1; i++) {
      const [x1, y1] = starCoords[i];
      const [x2, y2] = starCoords[i + 1];
      const s1 = SkillTreeEngine.getNodeStatus(nodes[i].id);
      const s2 = SkillTreeEngine.getNodeStatus(nodes[i + 1].id);
      const activeLine = s1 === 'mastered' && s2 !== 'locked';
      linesSvg += `
        <line
          x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
          stroke="${activeLine ? 'var(--accent-gold)' : 'rgba(148, 163, 184, 0.35)'}"
          stroke-width="${activeLine ? '2.5' : '1.6'}"
          stroke-dasharray="${activeLine ? 'none' : '4,4'}"
          class="constellation-line"
        />
      `;
    }

    let nodesSvg = '';
    nodes.forEach((node, i) => {
      const [cx, cy, labelSide] = starCoords[i] || [180, 386 - i * 48, 'right'];
      const status = SkillTreeEngine.getNodeStatus(node.id);
      const isMastered = status === 'mastered';
      const isUnlocked = status === 'unlocked';
      const circleFill = isMastered ? 'var(--accent-gold)' : (isUnlocked ? 'var(--bg-card)' : 'var(--bg-surface-sunk)');
      const circleStroke = isMastered ? 'var(--accent-star)' : (isUnlocked ? 'var(--accent-gold)' : 'rgba(148, 163, 184, 0.45)');
      const textFill = isMastered ? 'var(--bg-canvas)' : (isUnlocked ? 'var(--accent-gold)' : 'var(--ink-muted)');
      const symbol = isMastered ? '✓' : (isUnlocked ? `${node.level}` : '');
      const halo = isUnlocked || isMastered
        ? `<circle cx="0" cy="0" r="22" fill="none" stroke="var(--accent-gold)" stroke-width="1.4" opacity="0.4" class="star-halo" />`
        : '';

      const anchor = labelSide === 'right' ? 'start' : 'end';
      const labelX = labelSide === 'right' ? 20 : -20;
      const [line1, line2] = this.formatNodeLabel(node.title);

      nodesSvg += `
        <g transform="translate(${cx}, ${cy})">
          <g class="constellation-node ${isMastered ? 'node-mastered' : (isUnlocked ? 'node-unlocked' : 'node-locked')}" data-node-id="${node.id}" data-level="${node.level}" style="cursor: pointer;" tabindex="0" role="button" aria-label="${node.title} (${status})">
            <title>${node.title} (${node.cefrLevel})</title>
            <circle cx="0" cy="0" r="26" fill="transparent" class="node-hit-area" />
            ${halo}
            <circle cx="0" cy="0" r="14" fill="${circleFill}" stroke="${circleStroke}" stroke-width="${isUnlocked || isMastered ? '2.2' : '1.5'}" class="node-circle" />
            <text x="0" y="4" text-anchor="middle" font-family="var(--font-mono)" font-size="11" font-weight="700" fill="${textFill}">${symbol}</text>
            ${status === 'locked' ? `<g transform="translate(-5.5, -5.5)" style="color: var(--ink-muted)">${icon('lock', 11)}</g>` : ''}
            <text x="${labelX}" y="${line2 ? -4 : 4}" text-anchor="${anchor}" font-family="var(--font-sans)" font-size="10.5" font-weight="${isUnlocked || isMastered ? '700' : '500'}" fill="${isUnlocked || isMastered ? 'var(--ink-primary)' : 'var(--ink-secondary)'}" class="node-title-label">
              <tspan x="${labelX}" dy="0">${line1}</tspan>
              ${line2 ? `<tspan x="${labelX}" dy="13">${line2}</tspan>` : ''}
            </text>
          </g>
        </g>
      `;
    });

    const dotsHtml = branches.map((b, i) => `
      <button type="button" class="skyrim-ring-dot ${i === idx ? 'active' : ''}" data-branch-idx="${i}" aria-label="${t(`branch.${b.id}.name`, undefined, b.name)}" aria-pressed="${i === idx ? 'true' : 'false'}"></button>
    `).join('');

    return `
      <div class="skyrim-ring-header" style="position: relative; z-index: 3; display: flex; align-items: center; justify-content: space-between; padding: 10px 10px 4px; gap: 8px;">
        <button type="button" class="btn-skyrim-prev" aria-label="${t('tree.prev_constellation_aria', undefined, 'Previous skill map')}" style="min-width: 44px; min-height: 44px; border-radius: 10px; border: 1px solid var(--border-subtle); background: var(--bg-surface-elevated); color: var(--ink-primary); display: inline-flex; align-items: center; justify-content: center; cursor: pointer;">
          ${icon('chevronLeft', 18)}
        </button>
        <div style="text-align: center; min-width: 0; flex: 1;">
          <div style="font-family: var(--font-mono); font-size: 12.5px; font-weight: 700; color: var(--accent-gold); letter-spacing: 0.05em; overflow-wrap: anywhere;">
            ${bName.toUpperCase()}
          </div>
          <div style="font-size: 11px; color: var(--ink-secondary); overflow-wrap: anywhere;">
            ${masteredCount}/${nodes.length} · ${bTagline}
          </div>
        </div>
        <button type="button" class="btn-skyrim-next" aria-label="${t('tree.next_constellation_aria', undefined, 'Next skill map')}" style="min-width: 44px; min-height: 44px; border-radius: 10px; border: 1px solid var(--border-subtle); background: var(--bg-surface-elevated); color: var(--ink-primary); display: inline-flex; align-items: center; justify-content: center; cursor: pointer;">
          ${icon('chevronRight', 18)}
        </button>
      </div>

      <div class="constellation-svg-wrapper skyrim-constellation-svg-wrap" style="position: relative; width: 100%; flex: 1 1 auto; z-index: 2; display: flex; align-items: center; justify-content: center; touch-action: pan-y;">
        <svg viewBox="0 0 380 420" style="width: 100%; height: 100%; max-height: 420px; display: block;" preserveAspectRatio="xMidYMid meet">
          <defs>
            <radialGradient id="skyrimNodeGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="var(--accent-gold)" stop-opacity="0.28" />
              <stop offset="100%" stop-color="var(--accent-gold)" stop-opacity="0" />
            </radialGradient>
          </defs>
          <circle cx="190" cy="210" r="150" fill="url(#skyrimNodeGlow)" />
          ${linesSvg}
          ${nodesSvg}
        </svg>
      </div>

      <div class="skyrim-ring-footer" style="position: relative; z-index: 3; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; padding: 8px 12px 12px; gap: 8px;">
        <div class="skyrim-ring-dots" style="display: flex; align-items: center; justify-content: center; gap: 0;">
          ${dotsHtml}
        </div>
        <button type="button" class="btn-enter-constellation" data-route="${branch.routeTarget}" style="min-height: 44px; padding: 8px 14px; border-radius: 10px; border: 1px solid var(--accent-gold); background: var(--accent-gold-soft); color: var(--accent-gold); font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; cursor: pointer; white-space: nowrap;">
          <span>${bName}</span>
          ${icon('arrowRight', 14)}
        </button>
      </div>
    `;
  }

  private renderBranchesSummary(): string {
    return Object.values(SKILL_BRANCHES).map(branch => {
      const branchNodes = branch.nodes;
      const masteredInBranch = branchNodes.filter(n => SkillTreeEngine.getNodeStatus(n.id) === 'mastered').length;
      const pct = branchNodes.length > 0 ? Math.round((masteredInBranch / branchNodes.length) * 100) : 0;
      const bName = t(`branch.${branch.id}.name`, undefined, branch.name);
      const bTagline = t(`branch.${branch.id}.tagline`, undefined, branch.tagline);
      return `
        <button type="button" class="branch-summary-card" data-route="${branch.routeTarget}" aria-label="${bName}" title="${bName} — ${bTagline}" style="background: var(--bg-surface); border: 1px solid var(--border-subtle); padding: 8px 12px; border-radius: var(--radius-btn, 10px); cursor: pointer; transition: border-color 0.18s, box-shadow 0.18s; display: flex; flex-direction: column; justify-content: space-between; min-height: 50px; box-shadow: var(--shadow-btn);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2px; width: 100%;">
            <span style="font-family: var(--font-mono); font-size: var(--font-kicker); color: var(--accent-gold); font-weight: 700; line-height: 1.25; max-width: 78%;">
              ${bName.toUpperCase()}
            </span>
            <span style="font-family: var(--font-mono); font-size: var(--font-kicker); font-weight: 700; color: var(--ink-primary);">
              ${pct}%
            </span>
          </div>
          <div style="font-size: var(--font-kicker); font-weight: 500; margin-bottom: 6px; line-height: 1.35; color: var(--ink-secondary);">
            ${bTagline}
          </div>
          <div style="display: flex; align-items: center; gap: 8px; width: 100%;">
            <span style="font-family: var(--font-mono); font-size: var(--font-kicker); color: var(--ink-muted); white-space: nowrap;">
              ${masteredInBranch}/${branchNodes.length} ${t('tree.mastered', undefined, 'mastered')}
            </span>
            <div style="flex: 1; height: 4px; background: var(--border-hairline); border-radius: 2px; overflow: hidden;">
              <div class="branch-bar" data-pct="${pct}" style="width: ${pct}%; height: 100%; background: var(--accent-gold); border-radius: 2px; box-shadow: 0 0 6px var(--accent-gold-soft);"></div>
            </div>
          </div>
        </button>
      `;
    }).join('');
  }

  private renderViewSwitcher(): string {
    if (getDiscoveryTier() === 1 || getAppSkin() === 'slash') return '';
    const modes: Array<{ id: 'deck' | 'map' | '3d'; label: string }> = [
      { id: 'deck', label: t('tree.skill_grid', undefined, 'List view') },
      { id: 'map', label: t('tree.star_map', undefined, 'Star Map') },
      { id: '3d', label: t('tree.mode_3d', undefined, '3D Core') },
    ];
    return `
      <div class="constellation-view-switcher ui-segmented" role="tablist" aria-label="${t('tree.display_modes_aria', undefined, 'Skill Map Display Modes')}" style="margin-bottom: 10px;">
        ${modes.map(m => `
          <button type="button" role="tab" aria-selected="${this.viewMode === m.id}" data-view-mode="${m.id}" class="ui-segmented-tab ${this.viewMode === m.id ? 'is-active' : ''}">
            ${m.label}
          </button>
        `).join('')}
      </div>
    `;
  }

  private renderMobileSkillDeck(): string {
    return `
      <section class="mobile-skill-deck ios-grouped-section" role="region" aria-label="${t('tree.open_skills_title', undefined, 'Practice by skill')}">
        <div class="ios-grouped-list" role="group">
          <button type="button" class="ios-grouped-row btn-enter-dossier" data-route="skills">
            <span class="ios-row-icon is-tone-sky" aria-hidden="true">${icon('book', 17, { variant: 'duotone', strokeWidth: 1.85 })}</span>
            <span class="ios-row-main">
              <span class="ios-row-title-line"><span class="ios-row-title">${t('tree.open_skills_title', undefined, 'Practice by skill')}</span></span>
              <span class="ios-row-subtitle">${t('tree.open_skills_desc', undefined, '5 core skills & practice labs')}</span>
            </span>
            <span class="ios-row-chev" aria-hidden="true">${icon('chevronRight', 15)}</span>
          </button>
        </div>
      </section>
    `;
  }

  /** Bound once: the container outlives every redraw. */
  private bindKeyboard(): void {
    this.container.addEventListener('keydown', (e: KeyboardEvent) => {
      const el = (e.target as Element).closest('.constellation-node, .branch-summary-card, .deck-badge, .deck-branch-card');
      if (el && (e.key === 'Enter' || e.key === ' ')) {
        if (e.target !== el && (e.target as Element).closest('button, details, summary, input')) return;
        e.preventDefault();
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }
    });
  }

  private bindEvents(): void {
    // View Mode Segmented Tabs (List view | Star Map | 3D Core)
    this.container.querySelectorAll<HTMLButtonElement>('.constellation-view-switcher [data-view-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.viewMode as 'deck' | 'map' | '3d' | undefined;
        if (!nextMode || nextMode === this.viewMode) return;
        AudioSynthesizer.play('click');
        this.setViewMode(nextMode);
      });
    });

    // Deck card click
    this.container.querySelectorAll('.deck-branch-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if ((e.target as HTMLElement).closest('.btn-enter-dossier, .deck-badge, details, summary')) return;
        const route = (card as HTMLElement).dataset.route as RouteId;
        if (route && this.onNavigate) {
          AudioSynthesizer.play('click');
          this.onNavigate(route);
        }
      });
    });

    this.container.querySelector('.owl-note .is-talk')?.addEventListener('click', () => openOwlTalk());

    // Enter Dossier 48px CTA buttons in mobile skill deck
    this.container.querySelectorAll('.btn-enter-dossier').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const route = (btn as HTMLElement).dataset.route as RouteId;
        AudioSynthesizer.play('click');
        if (this.onNavigate && route) {
          this.onNavigate(route);
        }
      });
    });

    // Touch-friendly Deck Perk Badges
    this.container.querySelectorAll('.deck-perk-badge').forEach(badge => {
      badge.addEventListener('click', (e) => {
        e.stopPropagation();
        AudioSynthesizer.play('click');
        const nodeId = (badge as HTMLElement).dataset.nodeId;
        const route = (badge as HTMLElement).dataset.route as RouteId;
        if (nodeId && SkillTreeEngine.getAllNodes().some(n => n.id === nodeId)) {
          this.openNodeModal(nodeId);
        } else if (route && this.onNavigate) {
          this.onNavigate(route);
        }
      });
    });

    // Touch-friendly Deck Workout Badges
    this.container.querySelectorAll('.deck-workout-badge').forEach(badge => {
      badge.addEventListener('click', (e) => {
        e.stopPropagation();
        AudioSynthesizer.play('click');
        const route = (badge as HTMLElement).dataset.route as RouteId;
        if (route && this.onNavigate) {
          this.onNavigate(route);
        }
      });
    });

    // Skyrim Star Map ring rotation (in-place patch so canvas, header, and scroll never jump)
    this.bindSkyrimConstellationEvents();

    // Continue workout button
    this.container.querySelector('.btn-blitz-espresso')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      if (this.onNavigate) {
        this.onNavigate('blitz');
      }
    });

    this.container.querySelectorAll('.btn-continue-workout, .owl-note .is-next').forEach(btn => btn.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      if (this.onNavigate) {
        const { next, left } = this.getWorkout(); // first unfinished drill
        if (btn.classList.contains('is-next')) owlComesAlong(next, left);
        this.onNavigate(next);
      }
    }));

    // Today's stops open their own drill
    this.container.querySelectorAll('.today-stop-btn').forEach(chip => {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        const route = (chip as HTMLElement).dataset.route as RouteId;
        if (route && this.onNavigate) {
          AudioSynthesizer.play('click');
          this.onNavigate(route);
        }
      });
    });

    // Branch cards click
    this.container.querySelectorAll('.branch-summary-card').forEach(el => {
      el.addEventListener('mouseenter', () => MotionEngine.lift(el as HTMLElement, true));
      el.addEventListener('mouseleave', () => MotionEngine.lift(el as HTMLElement, false));
      el.addEventListener('click', () => {
        const route = (el as HTMLElement).dataset.route as RouteId;
        AudioSynthesizer.play('click');
        if (this.onNavigate && route) {
          this.onNavigate(route);
        }
      });
    });

    // SVG Node clicks & hover animations
    this.bindConstellationNodes(this.container);
  }

  private bindSkyrimConstellationEvents(): void {
    const scope = this.container.querySelector('.skyrim-constellation-content') as HTMLElement | null;
    if (!scope) return;

    const totalBranches = Object.values(SKILL_BRANCHES).length;
    scope.querySelector('.btn-skyrim-prev')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.activeBranchIdx = (this.activeBranchIdx - 1 + totalBranches) % totalBranches;
      this.updateSkyrimConstellation();
    });
    scope.querySelector('.btn-skyrim-next')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      this.activeBranchIdx = (this.activeBranchIdx + 1) % totalBranches;
      this.updateSkyrimConstellation();
    });
    scope.querySelectorAll('.skyrim-ring-dot').forEach(dot => {
      dot.addEventListener('click', () => {
        const nextIdx = Number((dot as HTMLElement).dataset.branchIdx);
        if (!Number.isNaN(nextIdx)) {
          AudioSynthesizer.play('click');
          this.activeBranchIdx = nextIdx;
          this.updateSkyrimConstellation();
        }
      });
    });
    scope.querySelector('.btn-enter-constellation')?.addEventListener('click', (e) => {
      const route = (e.currentTarget as HTMLElement).dataset.route as RouteId;
      if (route && this.onNavigate) {
        AudioSynthesizer.play('click');
        this.onNavigate(route);
      }
    });
    const swipeEl = scope.querySelector('.skyrim-constellation-svg-wrap') as HTMLElement | null;
    if (swipeEl) {
      let startX = 0;
      swipeEl.addEventListener('touchstart', (e) => {
        startX = e.touches[0]?.clientX ?? 0;
      }, { passive: true });
      swipeEl.addEventListener('touchend', (e) => {
        const endX = e.changedTouches[0]?.clientX ?? startX;
        const dx = endX - startX;
        if (Math.abs(dx) > 45) {
          AudioSynthesizer.play('whoosh');
          this.activeBranchIdx = dx < 0
            ? (this.activeBranchIdx + 1) % totalBranches
            : (this.activeBranchIdx - 1 + totalBranches) % totalBranches;
          this.updateSkyrimConstellation();
        }
      }, { passive: true });
    }
  }

  private bindConstellationNodes(scope: ParentNode): void {
    scope.querySelectorAll('.constellation-node').forEach(nodeEl => {
      const circleEl = nodeEl.querySelector('.node-circle');

      nodeEl.addEventListener('mouseenter', () => {
        if (circleEl) MotionEngine.hoverScale(circleEl as SVGElement, true);
      });

      nodeEl.addEventListener('mouseleave', () => {
        if (circleEl) MotionEngine.hoverScale(circleEl as SVGElement, false);
      });

      nodeEl.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        MotionEngine.press(nodeEl as HTMLElement);
        const nodeId = (nodeEl as HTMLElement).dataset.nodeId;
        if (nodeId) {
          this.openNodeModal(nodeId);
        }
      });
    });
  }

  private updateSkyrimConstellation(): void {
    const scope = this.container.querySelector('.skyrim-constellation-content') as HTMLElement | null;
    if (!scope) {
      withPreservedScroll(this.container, () => this.render());
      return;
    }
    scope.innerHTML = this.renderSkyrimConstellation();
    this.bindSkyrimConstellationEvents();
    this.bindConstellationNodes(scope);
  }

  public openNodeModal(nodeId: string): void {
    const allNodes = SkillTreeEngine.getAllNodes();
    const node = allNodes.find(n => n.id === nodeId);
    if (!node) return;

    const status = SkillTreeEngine.getNodeStatus(node.id);
    const mastery = SkillTreeEngine.getNodeMasteryPct(node.id);
    const prereqStatus = SkillTreeEngine.getPrerequisiteStatus(node.id);
    const appState = StorageManager.loadState();
    const treeProgress = (appState as any).treeProgress || {};
    const hasRecordedProgress = typeof treeProgress[node.id] === 'number';
    const calibratedLevel = StorageManager.getSkillLevel(SkillTreeEngine.getSkillForBranch(node.branchId));
    const displayMastery = hasRecordedProgress ? mastery : 0;

    const existing = document.getElementById('skill-node-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.id = 'skill-node-modal';
    modal.className = 'completion-modal-overlay interactive';

    const branch = SKILL_BRANCHES[node.branchId];
    const branchMeta = NODE_BRANCH_META[node.branchId] || { name: branch ? branch.name : 'Skill', icon: 'target' };

    modal.innerHTML = `
      <div class="completion-receipt-card skill-node-card">
        <div class="skill-node-topbar">
          <span class="skill-branch-pill">${icon(branchMeta.icon as any, 14)} ${t(`branch.${node.branchId}.name`, undefined, branchMeta.name)} · ${t('nav.level', undefined, 'Level')} ${node.level}</span>
          <span class="skill-cefr-pill">CEFR ${node.cefrLevel}</span>
        </div>

        <div class="modal-scroll-body">
          <h2 class="skill-node-title">
            ${node.title}
          </h2>
          <div class="skill-node-subtitle">
            ${node.subtitle}
          </div>

          <p class="skill-node-desc">
            ${node.description}
          </p>

          <!-- Prerequisite / Gating Box -->
          ${status === 'locked' && prereqStatus ? `
            <div style="background: var(--critical-soft); padding: 12px 14px; border-radius: var(--radius-squircle-sm, 10px); margin-bottom: 4px;">
              <div style="font-size: var(--font-kicker); font-weight: 700; color: var(--critical); margin-bottom: 4px; display: flex; align-items: center; gap: 6px;">
                ${icon('lock', 12)} ${t('tree.prereq_required', undefined, 'Prerequisite Required')}
              </div>
              <div style="font-size: var(--text-xs); color: var(--ink-primary); line-height: 1.5;">
                ${t('tree.prereq_desc', { prereq: prereqStatus.prereqName, current: prereqStatus.currentPct, required: prereqStatus.requiredPct }, `First reach ${prereqStatus.requiredPct}% in ${prereqStatus.prereqName}.`)}
              </div>
            </div>
          ` : `
            <div class="skill-mastery-box">
              <div class="skill-mastery-labels">
                <span style="color: var(--ink-secondary); font-weight: 500;">${hasRecordedProgress ? t('tree.mastery_retention', undefined, 'Mastery retention') : t('tree.mastery_recorded', undefined, 'Recorded mastery')}</span>
                <span style="color: var(--ink-primary); font-weight: 700; font-family: var(--font-mono);">${displayMastery}% <span style="font-size: 11px; font-weight: 500; color: var(--ink-muted);">(${t('tree.target_goal', undefined, 'Goal')}: 80%)</span></span>
              </div>
              <div class="skill-mastery-track">
                <div class="skill-mastery-fill" style="width: ${displayMastery}%;"></div>
              </div>
              ${!hasRecordedProgress && mastery > 0 ? `
                <div style="margin-top: 6px; font-size: 11.5px; color: var(--ink-secondary); line-height: 1.4;">
                  ${t('tree.mastery_estimated_from_level', { level: calibratedLevel }, `No drills logged yet — unlocked from your ${calibratedLevel} profile level.`)}
                </div>
              ` : ''}
            </div>
          `}
        </div>

        <div class="skill-node-actions action-stack" style="display: flex; flex-direction: column; gap: 12px; width: 100%; margin-top: 14px;">
          ${status !== 'locked' ? `
            <button type="button" class="skill-btn-primary btn-launch-drill">
              ${t('tree.practice_drill', undefined, 'Practice Drill')} ${icon('arrowRight')}
            </button>
          ` : `
            <button type="button" class="skill-btn-primary btn-train-prereq">
              ${t('tree.train_prereq', undefined, 'Train Prereq')} ${icon('arrowRight')}
            </button>
          `}
          <button type="button" class="apple-bottom-close-btn btn-modal-close" aria-label="${t('common.close', undefined, 'Close')}">
            ${t('common.close', undefined, 'Close')}
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const cardEl = modal.querySelector('.completion-receipt-card') as HTMLElement;
    if (cardEl) {
      MotionEngine.springModal(modal, cardEl);
    }

    const closeModal = () => {
      backStack.remove('skill-node-modal');
      window.removeEventListener('keydown', onKeyDown, true);
      AudioSynthesizer.play('click');
      modal.remove();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    backStack.push('skill-node-modal', () => {
      closeModal();
      return true;
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });

    modal.querySelectorAll('.btn-modal-close, .skill-node-close-btn').forEach(btn => {
      btn.addEventListener('click', closeModal);
    });

    modal.querySelector('.btn-launch-drill')?.addEventListener('click', () => {
      closeModal();
      if (this.onNavigate) {
        this.onNavigate(node.routeTarget);
      }
    });

    modal.querySelector('.btn-train-prereq')?.addEventListener('click', () => {
      closeModal();
      if (this.onNavigate) {
        this.onNavigate(node.routeTarget);
      }
    });
  }
}
