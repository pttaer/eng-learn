import { TutorBrain, TutorTone, createTutorBrain, isUnchanged, markSentence, sameText } from '../core/ai-tutor';
import { backStack } from '../core/back-stack';
import { HapticEngine } from '../core/haptic-engine';
import { CEFR_ORDER } from '../core/cefr';
import { BUILTIN_SCENARIOS, RoleplayScenario } from '../core/conversation-partner-engine';
import { LOCALE_EVENT, getLocale, t } from '../core/i18n';
import { speechPack, warmPhoneModel } from '../core/model-link';
import { createSessionId, listOwlSessions, OWL_SESSION_DELETED, OwlChatSession, saveOwlSession, sessionTitleFrom } from '../core/owl-history';
import { getToday, learnerFacts, taskName } from '../core/progress';
import { ProgressionEngine } from '../core/progression-engine';
import { getDiscoveryTier } from '../core/progressive-guide';
import { PRAISE, QUESTIONS, REPAIRS } from '../core/tutor-bank';
import { escapeHtml } from '../utils/html';
import { icon } from '../utils/icons';
import { markedHtml } from '../utils/marked-html';
import { TONE_KEY, getTutorTone, museIn, owl, OwlMood } from '../utils/owl';
import { StorageManager } from '../utils/storage';
import { openOwlHistory } from './owl-history-screen';
import { renderOwlModelRow } from './owl-model-row';
import { renderOwlPackRow } from './owl-pack-row';
import { openLesson } from './owl-company-peek';
import { openOwlTalk, OwlActivity } from './owl-talk-screen';

type Mode = 'talk' | 'fix' | 'ask';
interface Turn {
  who: 'learner' | 'partner' | 'owl';
  text: string;
  /** The corrected sentence, once it is known. */
  fixed?: string;
}

const MODES: readonly Mode[] = ['talk', 'fix', 'ask'];

/**
 * Cô Cú's tab. She is a complete teacher without an AI model: she asks and the learner answers, so every answer is
 * one she knows. A model adds the desk, where the learner can write or ask anything.
 */
export class AiTutorDossier {
  private root = document.createElement('div');
  private brain: TutorBrain | null = null;
  private atDesk = false;
  private mode: Mode = 'talk';
  private threads: Record<Mode, Turn[]> = { talk: [], fix: [], ask: [] };
  private sessionMeta: Record<Mode, { id: string; startedAt: number }> = {
    talk: { id: createSessionId(), startedAt: Date.now() },
    fix: { id: createSessionId(), startedAt: Date.now() },
    ask: { id: createSessionId(), startedAt: Date.now() },
  };
  private notice = '';
  private scene: RoleplayScenario;
  private busy: AbortController | null = null;

  constructor() {
    this.root.className = 'dossier-workspace ai-tutor interactive';
    const level = StorageManager.getSkillLevel('speaking');
    this.scene = BUILTIN_SCENARIOS.find(s => s.cefrLevel === level) ?? BUILTIN_SCENARIOS[0];
    this.openScene(this.scene.id);
    window.addEventListener(LOCALE_EVENT, () => { if (this.root.isConnected) this.render(); });
    window.addEventListener(OWL_SESSION_DELETED, e => this.forget((e as CustomEvent<string>).detail));
    // The mistake sheet lies over this screen, so what she says must follow it
    ProgressionEngine.onProgressUpdate(() => { if (this.root.isConnected && !this.atDesk) this.render(); });
  }

  private get tone(): TutorTone {
    return getTutorTone() ?? 'gentle';
  }

  public teardown(): void {
    this.drop();
    this.atDesk = false;
  }

  /** Leave the running answer behind. The stop button aborts without this, so the turn can still tidy up. */
  private drop(): void {
    this.busy?.abort();
    this.busy = null;
  }

  public render(): HTMLElement {
    this.drop();
    // A model can be added or removed while the app is open
    const hadBrain = this.brain !== null;
    this.brain = createTutorBrain(learnerFacts);
    if (this.brain && !hadBrain) this.openScene(this.scene.id);
    this.root.setAttribute('role', 'region');
    this.root.setAttribute('aria-label', t('tutor.name'));
    if (this.brain && this.atDesk) this.renderDesk();
    else this.renderHome();
    return this.root;
  }

  // ---------- Home: what she can do now ----------
  private renderHome(): void {
    this.atDesk = false;
    const tier = getDiscoveryTier();
    const more: Array<[string, string]> = [];
    // She knows where the learner is today and leads there; on the first day she only introduces herself
    const today = getToday();
    const next = tier > 1 ? today.tasks.find(task => !task.ok) : undefined;
    const stage = !next ? 'done' : today.left === today.tasks.length ? 'start' : 'going';
    const says = tier === 1 ? t(`tutor.home_new_${this.tone}`)
      : t(`tutor.today_${stage}_${this.tone}`, { done: today.tasks.length - today.left, total: today.tasks.length, next: next ? taskName(next.route) : '' });
    if (next) more.push(['talk', t('talk.open')]);
    // One thing to do on the first day; the rest comes with the tabs that open later
    if (tier > 1) more.push(['fix', t('tutor.do_fix')], ['ask', t('tutor.do_ask')]);
    if (this.brain) more.push(['desk', t('tutor.do_desk')]);
    const historyCount = listOwlSessions().length;
    const historyLabel = historyCount ? `${t('history.open')} (${historyCount})` : t('history.open');
    this.root.innerHTML = `
      <div class="owl-home" data-mood="${this.tone === 'snark' ? 'unimpressed' : 'happy'}">
        <button type="button" class="owl-tap" data-open="talk" aria-label="${t('mascot.tap')}">${owl()}</button>
        <p class="owl-home-says" role="status">${this.notice || says}</p>
        <button type="button" class="ui-primary-cta" data-open="${next ? 'next' : 'talk'}">${t(next ? 'tutor.do_next' : 'talk.open')}</button>
        ${more.map(([id, label]) => `<button type="button" class="owl-home-more" data-open="${id}">${label}${icon('chevronRight', 18)}</button>`).join('')}
        <div class="owl-home-meta">
          <button type="button" class="tutor-tone"></button>
          <button type="button" class="owl-home-history" data-do="history">${icon('clock', 16)}<span>${historyLabel}</span></button>
        </div>
      </div>`;
    this.notice = '';
    this.paintTone();
    this.root.querySelectorAll<HTMLElement>('[data-open]').forEach(btn => btn.addEventListener('click', () => {
      if (btn.dataset.open === 'next') return openLesson(next!.route);
      if (btn.dataset.open !== 'desk') return this.openTalkActivity(btn.dataset.open as OwlActivity);
      this.atDesk = true;
      this.render();
      this.root.parentElement?.scrollTo(0, 0);
    }));
    this.el('[data-do="history"]').addEventListener('click', () => this.showHistory());
    this.el('.tutor-tone').addEventListener('click', () => {
      this.switchTone();
      this.el('.owl-home').dataset.mood = this.tone === 'snark' ? 'pout' : 'hug';
      this.el('.owl-home-says').textContent = t(`tutor.tone_now_${this.tone}`);
    });
    // Big files: her voice is offered from the second day, a model once the learner knows her
    if (tier > 1 && speechPack()?.ready === false) this.offer('pack', renderOwlPackRow(() => this.render()));
    if (tier > 2 && !this.brain) this.offer('model', renderOwlModelRow(() => this.render()));
  }

  private offer(what: 'pack' | 'model', row: HTMLElement | null): void {
    if (!row) return;
    const offer = document.createElement('details');
    offer.className = 'owl-offer';
    offer.innerHTML = `<summary>${t(`${what}.offer`)}</summary><p>${t(`${what}.offer_more`)}</p>`;
    offer.append(row);
    offer.addEventListener('toggle', () => { if (offer.open) offer.scrollIntoView({ block: 'end' }); });
    this.el('.owl-home').append(offer);
  }

  private switchTone(): void {
    localStorage.setItem(TONE_KEY, this.tone === 'snark' ? 'gentle' : 'snark');
    this.paintTone();
  }

  // ---------- The desk ----------
  private renderDesk(): void {
    warmPhoneModel();
    backStack.push('owl-desk', () => { this.atDesk = false; this.render(); return true; });
    this.root.innerHTML = `
      <div class="tutor-desk-bar">
        <button type="button" class="tutor-back">${icon('chevronLeft', 18)}${t('common.back')}</button>
        <button type="button" class="tutor-history-btn" data-do="history" aria-label="${t('history.open')}">${icon('clock', 20)}</button>
      </div>
      <div class="ios-segmented-control tutor-tabs" role="tablist" aria-label="${t('tutor.tabs_aria')}">
        ${MODES.map(m => `<button type="button" role="tab" class="ios-seg-btn" data-mode="${m}">${t(`tutor.mode_${m}`)}</button>`).join('')}
      </div>
      <p class="tutor-source">${t('tutor.source_model')}</p>
      <div class="tutor-scene"></div>
      <div class="tutor-thread" role="tabpanel"></div>
      <div class="tutor-dock">
        <div class="tutor-perch" data-mood="idle">
          <button type="button" class="owl-tap" aria-label="${t('mascot.tap')}">${owl()}</button>
          <div class="tutor-says">
            <p class="tutor-status" role="status"></p>
            <button type="button" class="tutor-tone"></button>
          </div>
        </div>
        <form class="tutor-form">
          <textarea class="tutor-input" rows="1" maxlength="300" enterkeyhint="send" autocapitalize="sentences"></textarea>
          <button type="submit" class="tutor-send"></button>
        </form>
      </div>
      <p class="sr-only tutor-announce" aria-live="polite"></p>`;

    this.el('.tutor-back').addEventListener('click', () => {
      backStack.remove('owl-desk');
      this.atDesk = false;
      this.render();
    });
    this.el('[data-do="history"]').addEventListener('click', () => this.showHistory());
    this.root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(btn => btn.addEventListener('click', () => {
      if (btn.dataset.mode === this.mode) return;
      this.drop();
      this.mode = btn.dataset.mode as Mode;
      this.showMode();
    }));
    this.el('.tutor-tone').addEventListener('click', () => {
      this.switchTone();
      this.setStatus(this.tone === 'snark' ? 'pout' : 'hug', t(`tutor.tone_now_${this.tone}`));
    });
    const input = this.input;
    input.addEventListener('input', () => this.fitInput());
    input.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
      e.preventDefault();
      if (!this.busy) this.submit();
    });
    this.el('.tutor-form').addEventListener('submit', e => {
      e.preventDefault();
      if (this.busy) this.busy.abort();
      else this.submit();
    });
    this.bindOwlTap(this.el('.tutor-perch'));
    this.paintTone();
    this.showMode();
  }

  private el<T extends HTMLElement = HTMLElement>(selector: string): T {
    return this.root.querySelector<T>(selector)!;
  }

  private get input(): HTMLTextAreaElement {
    return this.el<HTMLTextAreaElement>('.tutor-input');
  }

  private fitInput(): void {
    this.input.style.height = 'auto';
    this.input.style.height = `${Math.min(this.input.scrollHeight, 120)}px`;
  }

  private paintTone(): void {
    const btn = this.el('.tutor-tone');
    const tone = t(`tutor.tone_${this.tone}`);
    btn.textContent = btn.closest('.owl-home') ? t('tutor.voice', { tone }) : tone;
    btn.setAttribute('aria-label', t('tutor.tone_aria', { tone }));
  }

  private openTalkActivity(activity: OwlActivity, resumeSession?: OwlChatSession): void {
    openOwlTalk(activity, {
      resumeSession,
      onResumeDesk: session => this.resumeSession(session),
    });
  }

  private showHistory(): void {
    this.drop();
    openOwlHistory({
      onResume: session => this.resumeSession(session),
      onStartNew: () => this.openTalkActivity('talk'),
    });
  }

  /** A deleted chat must not be saved again with the next message. */
  private forget(id: string): void {
    const mode = MODES.find(m => this.sessionMeta[m].id === id);
    if (!mode) return;
    if (mode === this.mode) this.drop();
    if (mode === 'talk') this.openScene(this.scene.id);
    else {
      this.threads[mode] = [];
      this.sessionMeta[mode] = { id: createSessionId(), startedAt: Date.now() };
    }
    if (this.atDesk && this.root.isConnected) this.render();
  }

  private resumeSession(session: OwlChatSession): void {
    if (session.kind === 'talk') {
      this.openTalkActivity('talk', session);
      return;
    }
    this.brain = createTutorBrain(learnerFacts);
    if (!this.brain) {
      this.atDesk = false;
      this.notice = t('history.no_model_resume');
      this.render();
      return;
    }
    const mode: Mode = session.kind === 'desk-talk' ? 'talk' : session.kind === 'desk-fix' ? 'fix' : 'ask';
    this.mode = mode;
    if (mode === 'talk' && session.sceneId) {
      this.scene = BUILTIN_SCENARIOS.find(s => s.id === session.sceneId) ?? this.scene;
      this.brain.startScene(this.scene);
    }
    this.threads[mode] = session.messages.map(m => ({ who: m.who, text: m.text, fixed: m.fixed }));
    this.sessionMeta[mode] = { id: session.id, startedAt: session.startedAt };
    this.atDesk = true;
    this.render();
    this.scrollToEnd();
  }

  private saveDeskSession(mode: Mode): void {
    const turns = this.threads[mode];
    if (!turns.some(x => x.who === 'learner' && x.text.trim())) return;
    const now = Date.now();
    const meta = this.sessionMeta[mode];
    const kind = mode === 'talk' ? 'desk-talk' : mode === 'fix' ? 'desk-fix' : 'desk-ask';
    const messages = turns.filter(x => x.text.trim()).map((x, idx) => ({
      who: x.who,
      text: x.text,
      fixed: x.fixed,
      at: meta.startedAt + idx,
    }));
    const fallback = mode === 'talk' ? this.scene.title : t(`tutor.mode_${mode}`);
    saveOwlSession({
      id: meta.id,
      kind,
      mode: 'model',
      title: sessionTitleFrom(messages, fallback),
      sceneId: mode === 'talk' ? this.scene.id : undefined,
      startedAt: meta.startedAt,
      updatedAt: now,
      messages,
    });
  }

  /** Tap her and she fills the screen for a one-to-one talk. */
  private bindOwlTap(host: HTMLElement): void {
    host.querySelector('.owl-tap')!.addEventListener('click', () => {
      if (!this.busy) this.openTalkActivity('talk');
    });
  }

  private setStatus(mood: OwlMood, text: string): void {
    this.el('.tutor-perch').dataset.mood = mood;
    this.el('.tutor-status').textContent = text;
  }

  private paintSend(): void {
    const btn = this.el('.tutor-send');
    btn.innerHTML = icon(this.busy ? 'stop' : 'arrowRight', 20);
    btn.setAttribute('aria-label', t(this.busy ? 'tutor.stop' : 'tutor.send'));
  }

  private showMode(): void {
    this.root.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(btn => {
      const active = btn.dataset.mode === this.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    this.renderScenePicker();
    this.renderThread();
    this.input.placeholder = t(`tutor.input_${this.mode}`);
    this.input.setAttribute('aria-label', t(`tutor.input_${this.mode}`));
    this.paintSend();
    this.setStatus('idle', t(`tutor.idle_${this.mode}`));
  }

  // ---------- Conversation scene ----------
  private openScene(id: string): void {
    this.scene = BUILTIN_SCENARIOS.find(s => s.id === id) ?? this.scene;
    this.brain?.startScene(this.scene);
    this.threads.talk = [{ who: 'partner', text: this.scene.openingPartnerLine }];
    this.sessionMeta.talk = { id: createSessionId(), startedAt: Date.now() };
  }

  private renderScenePicker(): void {
    const box = this.el('.tutor-scene');
    box.hidden = this.mode !== 'talk';
    if (box.hidden) return;
    box.innerHTML = `
      <label class="tutor-scene-label" for="tutor-scene">${t('tutor.scene')}</label>
      <select id="tutor-scene" class="tutor-scene-select">
        ${CEFR_ORDER.map(level => {
          const scenes = BUILTIN_SCENARIOS.filter(s => s.cefrLevel === level);
          return scenes.length ? `<optgroup label="${level}">${scenes.map(s =>
            `<option value="${s.id}" ${s.id === this.scene.id ? 'selected' : ''}>${level} · ${escapeHtml(s.title)}</option>`).join('')}</optgroup>` : '';
        }).join('')}
      </select>
      <p class="tutor-goal" lang="en">${escapeHtml(this.scene.learnerGoal)}</p>`;
    this.el<HTMLSelectElement>('.tutor-scene-select').addEventListener('change', e => {
      this.drop();
      this.openScene((e.target as HTMLSelectElement).value);
      this.showMode();
    });
  }

  // ---------- Thread ----------
  private turnEl(turn: Turn): HTMLElement {
    const el = document.createElement('div');
    el.className = `tutor-turn is-${turn.who}`;
    const speaker = turn.who === 'learner' ? t('tutor.you') : turn.who === 'owl' ? t('tutor.name') : this.scene.partnerRole;
    el.innerHTML = `<span class="tutor-who">${escapeHtml(speaker)}</span><p class="tutor-line"></p>`;
    const line = el.querySelector<HTMLElement>('.tutor-line')!;
    line.textContent = turn.text;
    if (turn.who === 'partner' || (turn.who === 'learner' && this.mode !== 'ask')) line.lang = 'en';
    if (turn.fixed) this.paintMarks(el, turn);
    return el;
  }

  private paintMarks(el: HTMLElement, turn: Turn): void {
    const line = el.querySelector<HTMLElement>('.tutor-line')!;
    line.innerHTML = markedHtml(turn.text, turn.fixed!);
    if (isUnchanged(markSentence(turn.text, turn.fixed!))) {
      line.insertAdjacentHTML('beforeend', ` <span class="tutor-ok">${icon('check', 18)}<span class="sr-only">${t('tutor.correct')}</span></span>`);
    } else {
      line.classList.add('is-marked');
    }
  }

  private renderThread(): void {
    const thread = this.el('.tutor-thread');
    thread.setAttribute('aria-label', t(`tutor.mode_${this.mode}`));
    thread.replaceChildren(...this.threads[this.mode].map(turn => this.turnEl(turn)));
    this.renderSuggestions();
    this.scrollToEnd();
  }

  private addTurn(turn: Turn): { el: HTMLElement; write: (text: string) => void } {
    this.threads[this.mode].push(turn);
    const el = this.turnEl(turn);
    this.el('.tutor-thread').append(el);
    this.scrollToEnd();
    return {
      el,
      write: text => {
        turn.text = text;
        el.querySelector('.tutor-line')!.textContent = text;
        this.scrollToEnd();
      },
    };
  }

  /** Ready-made lines to break the ice. */
  private suggestions(): string[] {
    if (this.threads[this.mode].some(x => x.who === 'learner')) return [];
    if (this.mode === 'fix') return REPAIRS.filter(x => x.level === StorageManager.getSkillLevel('grammar')).slice(0, 3).map(x => x.wrong);
    if (this.mode === 'ask') return QUESTIONS.slice(0, 3).map(x => x.q[getLocale()]);
    return this.scene.phraseBox.slice(0, 3);
  }

  private renderSuggestions(): void {
    this.root.querySelector('.tutor-suggest')?.remove();
    const lines = this.suggestions();
    if (!lines.length) return;
    const box = document.createElement('div');
    box.className = 'tutor-suggest';
    box.innerHTML = `<p>${t(`tutor.try_${this.mode}`)}</p>${lines.map(s => `<button type="button">${escapeHtml(s)}</button>`).join('')}`;
    box.querySelectorAll('button').forEach((btn, i) => btn.addEventListener('click', () => {
      // A phrase that ends in "..." is a sentence to finish, not to send
      if (/(\.\.\.|…)$/.test(lines[i])) {
        this.input.value = lines[i].replace(/(\.\.\.|…)$/, ' ');
        this.input.focus();
      } else this.submit(lines[i]);
    }));
    this.el('.tutor-thread').append(box);
  }

  private scrollToEnd(): void {
    const scroller = this.root.parentElement;
    if (scroller && this.threads[this.mode].length > 1) scroller.scrollTop = scroller.scrollHeight;
  }

  // ---------- One turn ----------
  private async submit(ready?: string): Promise<void> {
    const text = (ready ?? this.input.value).replace(/\s+/g, ' ').trim();
    if (!text || this.busy) {
      this.input.focus();
      return;
    }
    const job = new AbortController();
    this.busy = job;
    if (!ready) {
      this.input.value = '';
      this.fitInput();
    }
    this.root.querySelector('.tutor-suggest')?.remove();
    this.paintSend();
    this.setStatus('reading', '');
    museIn(this.el('.tutor-status'));
    const mode = this.mode;
    const learner: Turn = { who: 'learner', text };
    const { el } = this.addTurn(learner);
    let final: [OwlMood, string] = ['idle', t(`tutor.idle_${mode}`)];
    try {
      if (mode === 'talk') final = await this.runTalk(learner, el, job.signal);
      else if (mode === 'fix') final = await this.runFix(learner, el, job.signal);
      else await this.runAsk(text, job.signal);
    } catch (err) {
      if (job.signal.aborted) final = ['idle', t('tutor.stopped')];
      else {
        console.warn('[TUTOR] No answer:', err);
        final = ['sad', t('tutor.failed')];
      }
      // A half-written answer stays. With no answer at all, the sentence goes back to the box.
      this.threads[mode] = this.threads[mode].filter(turn => turn.text && (turn !== learner || turn.fixed || this.answered(mode, learner)));
      if (this.busy === job && !this.threads[mode].includes(learner) && !this.input.value) {
        this.input.value = text;
        this.fitInput();
      }
    }
    // Leaving the tab or the screen aborts the job; whatever replaced it owns the screen now
    if (this.busy !== job) return;
    this.busy = null;
    if (this.answered(mode, learner)) this.saveDeskSession(mode);
    if (this.mode !== mode || !this.root.querySelector('.tutor-dock')) return;
    this.paintSend();
    this.renderThread();
    this.setStatus(...final);
    const last = this.threads[mode][this.threads[mode].length - 1];
    if (last && last.who !== 'learner') this.el('.tutor-announce').textContent = last.text;
  }

  private answered(mode: Mode, learner: Turn): boolean {
    const turns = this.threads[mode];
    return turns.slice(turns.indexOf(learner) + 1).some(turn => turn.text);
  }

  private mark(learner: Turn, el: HTMLElement, fixed: string): [OwlMood, string] {
    learner.fixed = fixed;
    this.paintMarks(el, learner);
    const right = isUnchanged(markSentence(learner.text, fixed));
    HapticEngine.trigger(right ? 'success' : 'light');
    return right ? [this.tone === 'snark' ? 'shy' : 'love', t('tutor.verdict_right')] : [this.tone === 'snark' ? 'unimpressed' : 'wink', t('tutor.verdict_wrong')];
  }

  private async runFix(learner: Turn, el: HTMLElement, signal: AbortSignal): Promise<[OwlMood, string]> {
    // A mistake from her own lessons has a checked explanation, which beats one from a small model
    const known = REPAIRS.find(x => sameText(x.wrong, learner.text));
    const fixed = known?.fixed ?? await this.brain!.fix(learner.text, signal);
    if (!fixed) {
      this.addTurn({ who: 'owl', text: t('tutor.no_correction') });
      return ['surprised', t('tutor.idle_fix')];
    }
    // The correction shows first: on a phone the comment takes several more seconds
    const verdict = this.mark(learner, el, fixed);
    this.setStatus(...verdict);
    const answer = this.addTurn({ who: 'owl', text: '' });
    const locale = getLocale();
    const praise = PRAISE[this.tone];
    if (known) answer.write(this.tone === 'snark' ? `${known.snark[locale]} ${known.why[locale]}` : known.why[locale]);
    // Asked to comment on a correct sentence, small models invent a mistake
    else if (sameText(learner.text, fixed)) answer.write(praise[this.threads.fix.length % praise.length][locale]);
    else answer.write(await this.brain!.remark(learner.text, fixed, this.tone, locale, answer.write, signal));
    return verdict;
  }

  private async runAsk(question: string, signal: AbortSignal): Promise<void> {
    const locale = getLocale();
    const history = this.threads.ask
      .filter(x => x.text.trim())
      .map(x => ({ who: x.who === 'learner' ? 'learner' as const : 'partner' as const, text: x.text }));
    const answer = this.addTurn({ who: 'owl', text: '' });
    answer.write(QUESTIONS.find(x => x.q[locale] === question)?.a[locale] ?? await this.brain!.ask(question, locale, answer.write, signal, history));
  }

  private async runTalk(learner: Turn, el: HTMLElement, signal: AbortSignal): Promise<[OwlMood, string]> {
    const lines = this.threads.talk.map(x => ({ who: x.who === 'learner' ? 'learner' as const : 'partner' as const, text: x.text }));
    const answer = this.addTurn({ who: 'partner', text: '' });
    answer.write(await this.brain!.reply(lines, answer.write, signal));
    const fixed = await this.brain!.fix(learner.text, signal);
    return fixed ? this.mark(learner, el, fixed) : ['idle', t('tutor.idle_talk')];
  }
}
