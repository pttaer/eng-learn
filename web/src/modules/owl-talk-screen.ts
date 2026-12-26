import { createTutorBrain } from '../core/ai-tutor';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { backStack } from '../core/back-stack';
import { HapticEngine } from '../core/haptic-engine';
import { getLocale, t } from '../core/i18n';
import { warmPhoneModel } from '../core/model-link';
import { AskPartner, FixPartner, ownMistakes, pickRound } from '../core/owl-practice';
import { joinLines, ModelPartner, nextTopic, OwlTurn, rememberTopic, ScriptedPartner, spokenParts, TALK_TOPICS, TalkPartner, TIRED } from '../core/owl-talk';
import { SerlGauntletEngine } from '../core/serl-gauntlet-engine';
import { canListen, listenOnce, SpeechInputProblem } from '../core/speech-input';
import { escapeHtml } from '../utils/html';
import { icon } from '../utils/icons';
import { markedHtml } from '../utils/marked-html';
import { getTutorTone, owl, OwlMood } from '../utils/owl';
import { StorageManager } from '../utils/storage';

const VOICE_KEY = 'eng_owl_voice';
const MEANING_KEY = 'eng_owl_meaning';

/** She likes being tapped; each tap in a row gets the next face. */
const PETTED: OwlMood[] = ['shy', 'kiss', 'love', 'hug'];

/** talk: small talk. fix: she shows wrong sentences to put right. ask: common questions. Only talk uses an AI model. */
export type OwlActivity = 'talk' | 'fix' | 'ask';
type State = 'idle' | 'speaking' | 'listening' | 'thinking';

/** Cô Cú fills the screen for one activity, one to one. Closes on Back, Escape or the close button. */
export function openOwlTalk(activity: OwlActivity = 'talk'): void {
  if (document.querySelector('.owl-talk')) return;
  const brain = activity === 'talk' ? createTutorBrain() : null;
  if (brain) warmPhoneModel();
  const tone = getTutorTone() ?? 'gentle';
  const level = StorageManager.getSkillLevel('speaking');
  const hasMic = activity === 'talk' && canListen();
  const inVietnamese = getLocale() === 'vi';

  let partner: TalkPartner;
  let turn: OwlTurn;
  let topicId = '';
  let state: State = 'idle';
  let voiceOn = localStorage.getItem(VOICE_KEY) !== 'off';
  let showMeaning = inVietnamese && (localStorage.getItem(MEANING_KEY) ?? (/^A/.test(level) ? 'on' : 'off')) === 'on';
  /** Once the learner has answered by voice, the microphone opens by itself after each question. */
  let handsFree = false;
  let stopListening: (() => void) | null = null;
  let thinking: AbortController | null = null;
  let speech = 0;
  /** This phone has no English voice; said once. */
  let mute = false;
  let pets = 0;
  let petted: OwlMood | null = null;
  let petTimer: number | undefined;
  let mouthTimer: number | undefined;

  const page = document.createElement('div');
  page.className = 'ios-hub-help-overlay ios-advisor-popup tip-screen owl-talk';
  page.dataset.activity = activity;
  page.setAttribute('role', 'dialog');
  page.setAttribute('aria-modal', 'true');
  page.setAttribute('aria-label', t(activity === 'talk' ? 'talk.title' : `tutor.do_${activity}`));
  page.tabIndex = -1;
  page.innerHTML = `
    <div class="owl-talk-bar">
      <button type="button" class="owl-talk-icon" data-do="close" aria-label="${t('talk.close')}">${icon('x', 22)}</button>
      <span class="owl-talk-step"></span>
      <button type="button" class="owl-talk-icon" data-do="voice" aria-label="${t('talk.voice')}">${icon('volume', 22)}</button>
    </div>
    <div class="tip-scroll">
      <div class="owl-talk-art"><button type="button" class="owl-tap" data-do="repeat" aria-label="${t('talk.repeat')}">${owl()}</button></div>
      <div class="owl-talk-body">
        <p class="owl-talk-mine" hidden></p>
        <p class="owl-talk-line" lang="en" aria-live="polite"></p>
        <p class="owl-talk-meaning" lang="vi" hidden></p>
        <button type="button" class="owl-talk-link" data-do="meaning"></button>
        <div class="owl-talk-hints"></div>
        ${activity === 'talk' ? `<p class="owl-talk-source">${t(brain ? 'talk.source_model' : 'talk.source_script')} ${t(hasMic ? 'talk.mic_note' : 'talk.mic_none')}</p>` : ''}
      </div>
    </div>
    <div class="owl-talk-dock">
      <p class="owl-talk-status" role="status"></p>
      <form class="owl-talk-form">
        <textarea class="owl-talk-input" rows="1" lang="en" maxlength="200" autocomplete="off" autocapitalize="sentences" spellcheck="${activity === 'talk'}"
          enterkeyhint="send" placeholder="${t('tutor.input_talk')}" aria-label="${t(activity === 'fix' ? 'talk.fix_box' : 'tutor.input_talk')}"></textarea>
        <button type="submit" class="owl-talk-main"></button>
      </form>
      <button type="button" class="ios-hub-help-ok" data-do="on" hidden></button>
    </div>`;

  const el = <T extends HTMLElement = HTMLElement>(sel: string): T => page.querySelector<T>(sel)!;
  const input = el<HTMLTextAreaElement>('.owl-talk-input');
  const main = el<HTMLButtonElement>('.owl-talk-main');

  const paint = (): void => {
    page.dataset.state = state;
    page.dataset.mood = state === 'listening' ? 'curious' : state === 'thinking' ? 'reading' : petted ?? turn.mood;
    const typed = input.value.trim() !== '';
    const [label, glyph] = state === 'listening' ? [t('talk.mic_stop'), 'stop' as const]
      : typed || !hasMic ? [t('tutor.send'), 'arrowRight' as const]
      : [t('talk.mic'), 'mic' as const];
    main.innerHTML = icon(glyph, 26);
    main.setAttribute('aria-label', label);
    main.disabled = state === 'thinking' || (!typed && !hasMic);
  };
  const setState = (next: State, status = ''): void => {
    state = next;
    el('.owl-talk-status').textContent = status;
    paint();
  };

  const fitInput = (): void => {
    input.style.height = 'auto';
    if (input.scrollHeight) input.style.height = `${Math.min(input.scrollHeight, 140)}px`;
  };
  const fill = (text: string): void => { input.value = text; fitInput(); };

  const pet = (): void => {
    petted = PETTED[pets++ % PETTED.length];
    HapticEngine.trigger('light');
    window.clearTimeout(petTimer);
    petTimer = window.setTimeout(() => { petted = null; paint(); }, 2000);
  };

  // ---------- Her side ----------
  const hush = (): void => {
    speech++;
    window.clearTimeout(mouthTimer);
    AudioSynthesizer.stopSpeech();
  };
  const say = (): void => {
    hush();
    if (!voiceOn) return setState('idle');
    const mine = speech;
    const finish = (status = ''): void => {
      if (mine !== speech || !page.isConnected) return;
      window.clearTimeout(mouthTimer);
      speech++;
      setState('idle', status);
      if (handsFree && !turn.done && !input.value.trim() && document.visibilityState === 'visible') listen(true);
    };
    setState('speaking');
    // Some phones never report the end of a sentence
    const parts = spokenParts(turn.line, inVietnamese && showMeaning);
    mouthTimer = window.setTimeout(() => finish(), 3000 + parts.reduce((sum, x) => sum + x.text.length, 0) * 110);
    const sayFrom = (i: number): void => {
      if (mine !== speech) return;
      if (i === parts.length) return finish();
      const { text, lang } = parts[i];
      AudioSynthesizer.speak(text, {
        rate: 0.95,
        clipVoice: `owl-${lang}`,
        lang: lang === 'vi' ? 'vi-VN' : undefined,
        onEnd: () => sayFrom(i + 1),
        onError: () => { finish(mute ? '' : t('talk.voice_none')); mute = true; },
      });
    };
    sayFrom(0);
  };
  const paintMeaning = (): void => {
    const available = inVietnamese && turn.line.vi !== '';
    el('.owl-talk-meaning').hidden = !available || !showMeaning;
    const btn = el('[data-do="meaning"]');
    btn.hidden = !available;
    btn.textContent = t(showMeaning ? 'talk.meaning_hide' : 'talk.meaning_show');
  };
  const choice = (label: string, attr: string): string => `<button type="button" ${attr}>${escapeHtml(label)}</button>`;
  /** What the learner can tap instead of typing. */
  const choices = (): string => {
    if (turn.choose) {
      return `${choicesLabel(el('.owl-talk-mine').hidden ? '' : t('talk.ask_more'))}${turn.hints.map(h => choice(h, 'data-hint')).join('')}
        ${turn.choose === 'more' ? choice(t('talk.ask_others'), 'class="is-quiet" data-do="others"') : ''}`;
    }
    if (turn.task) return choice(t('talk.fix_show'), 'class="is-quiet" data-do="reveal"');
    if (turn.done && activity === 'fix') return choice(t('talk.fix_again'), 'data-do="again"');
    if (turn.done) return `${choicesLabel(t('talk.more'))}${TALK_TOPICS.filter(x => x.id !== topicId).map(x => choice(x.title[getLocale()], `data-topic="${x.id}"`)).join('')}`;
    return turn.hints.length ? `${choicesLabel(t('tutor.try_talk'))}${turn.hints.map(h => choice(h, 'lang="en" data-hint')).join('')}` : '';
  };
  const choicesLabel = (text: string): string => text ? `<p>${text}</p>` : '';
  const show = (next: OwlTurn): void => {
    turn = next;
    el('.owl-talk-line').textContent = turn.line.en;
    el('.owl-talk-line').classList.toggle('is-long', turn.line.en.length > 70);
    el('.owl-talk-meaning').textContent = turn.line.vi;
    paintMeaning();
    if (activity === 'fix') showMine(turn.marked?.text ?? '', turn.marked?.fixed, '');
    el('.owl-talk-hints').innerHTML = choices();
    el('.owl-talk-step').textContent = turn.step ?? '';
    el('.owl-talk-form').hidden = Boolean(turn.done || turn.pause || turn.choose);
    const on = el('[data-do="on"]');
    on.hidden = !turn.done && !turn.pause;
    on.textContent = t(turn.pause ? 'talk.next' : 'talk.bye');
    fill(turn.task ?? '');
    el('.tip-scroll').scrollTop = 0;
    say();
  };
  const script = (topic = nextTopic(), greet = false): TalkPartner => {
    topicId = topic.id;
    rememberTopic(topicId);
    return new ScriptedPartner(topic, tone, greet);
  };
  const start = (withPartner: TalkPartner): void => {
    partner = withPartner;
    showMine('');
    show(partner.open());
  };
  const fixRound = (): TalkPartner =>
    new FixPartner(pickRound(StorageManager.getSkillLevel('grammar'), ownMistakes(SerlGauntletEngine.getActiveRecords())), tone);

  // ---------- The learner's side ----------
  const showMine = (text: string, fixed?: string, who = t('tutor.you')): void => {
    const mine = el('.owl-talk-mine');
    mine.hidden = !text;
    mine.innerHTML = text
      ? `${who ? `<span>${who}</span> ` : ''}<span class="owl-talk-said" lang="${turn?.choose ? getLocale() : 'en'}">${fixed ? markedHtml(text, fixed) : escapeHtml(text)}</span>`
      : '';
  };
  const submit = async (text: string): Promise<void> => {
    if (state === 'thinking' || !text.trim()) return;
    hush();
    stopListening?.();
    stopListening = null;
    fill('');
    if (activity !== 'fix') showMine(text);
    page.querySelector<HTMLElement>('.owl-talk-source')?.setAttribute('hidden', '');
    setState('thinking', t('talk.thinking'));
    const run = thinking = new AbortController();
    const writing = (soFar: string): void => {
      if (run.signal.aborted) return;
      el('.owl-talk-line').textContent = soFar;
      el('.owl-talk-meaning').hidden = true;
      el('.owl-talk-hints').innerHTML = '';
    };
    try {
      // A short pause, so her face can change before she answers
      const [next] = await Promise.all([partner.answer(text, run.signal, writing), new Promise(ok => window.setTimeout(ok, 450))]);
      if (run.signal.aborted) return;
      if (activity !== 'fix') showMine(text, next.fixed);
      show(next);
      HapticEngine.trigger(next.marked ? 'success' : 'light');
    } catch {
      if (run.signal.aborted) return;
      // The model did not answer: she goes on with her own questions, and the talk does not end
      partner = script();
      const first = partner.open();
      show({ ...first, line: joinLines(TIRED, first.line), mood: 'sleepy' });
    }
  };
  const listen = (byItself = false): void => {
    hush();
    setState('listening', t('talk.listening'));
    const over = (): void => { stopListening = null; };
    const problem = (what: SpeechInputProblem): void => {
      over();
      handsFree = false;
      showMine('');
      setState('idle', byItself && what === 'silent' ? '' : t(`talk.mic_${what}`));
    };
    const stop = listenOnce({
      onText: text => showMine(text),
      onDone: text => { over(); handsFree = true; void submit(text); },
      onProblem: problem,
    });
    // Starting can fail at once, and then there is nothing left to stop
    if (state === 'listening') stopListening = stop;
  };

  // ---------- Opening and closing ----------
  const previousFocus = document.activeElement as HTMLElement | null;
  const close = (): void => {
    hush();
    window.clearTimeout(petTimer);
    stopListening?.();
    thinking?.abort();
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('hashchange', close);
    window.visualViewport?.removeEventListener('resize', fit);
    backStack.remove('owl-talk');
    page.remove();
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  };
  const onHide = (): void => {
    if (document.visibilityState !== 'hidden' || state !== 'speaking') return;
    hush();
    setState('idle');
  };
  /** iOS lays the keyboard over the page instead of making the page shorter. */
  const fit = (): void => {
    const view = window.visualViewport!;
    page.style.height = view.scale === 1 && view.height < window.innerHeight - 80 ? `${view.height}px` : '';
  };
  const onKey = (e: KeyboardEvent): void => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Enter' && e.target === input && !e.isComposing) {
      e.preventDefault();
      if (input.value.trim()) el<HTMLFormElement>('.owl-talk-form').requestSubmit();
    } else if (e.key === 'Tab') {
      const stops = Array.from(page.querySelectorAll<HTMLElement>('button, textarea'))
        .filter(x => x.offsetParent !== null && !(x as HTMLButtonElement).disabled);
      const at = stops.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      stops[e.shiftKey ? (at <= 0 ? stops.length - 1 : at - 1) : (at + 1) % stops.length].focus();
    }
    // Practice screens have their own keys; they must not react behind this page
    e.stopPropagation();
  };

  page.addEventListener('click', e => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('button');
    if (!btn) return;
    if (btn.dataset.topic) return start(script(TALK_TOPICS.find(x => x.id === btn.dataset.topic)));
    if (btn.dataset.hint !== undefined) return void submit(btn.textContent!);
    switch (btn.dataset.do) {
      case 'close': return close();
      case 'on': return turn.pause ? show(partner.next!()) : close();
      case 'again': return start(fixRound());
      case 'reveal': return show((partner as FixPartner).reveal());
      case 'others':
        turn.hints = (partner as AskPartner).others();
        el('.owl-talk-hints').innerHTML = choices();
        return el('.owl-talk-hints button').focus({ preventScroll: true });
      case 'repeat':
        if (state === 'thinking') return;
        stopListening?.();
        stopListening = null;
        voiceOn = true;
        localStorage.setItem(VOICE_KEY, 'on');
        paintVoice();
        pet();
        return say();
      case 'voice':
        voiceOn = !voiceOn;
        localStorage.setItem(VOICE_KEY, voiceOn ? 'on' : 'off');
        paintVoice();
        if (!voiceOn && state === 'speaking') { hush(); setState('idle'); }
        return;
      case 'meaning':
        showMeaning = !showMeaning;
        localStorage.setItem(MEANING_KEY, showMeaning ? 'on' : 'off');
        return paintMeaning();
    }
  });
  const paintVoice = (): void => el('[data-do="voice"]').setAttribute('aria-pressed', String(voiceOn));
  input.addEventListener('input', () => {
    fitInput();
    if (state === 'listening') { stopListening?.(); stopListening = null; showMine(''); setState('idle'); }
    paint();
  });
  el('.owl-talk-form').addEventListener('submit', e => {
    e.preventDefault();
    if (state === 'listening') {
      stopListening?.();
      stopListening = null;
      handsFree = false;
      showMine('');
      setState('idle');
    } else if (input.value.trim()) void submit(input.value.trim());
    else if (hasMic && state !== 'thinking') listen();
  });

  document.addEventListener('keydown', onKey, true);
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('hashchange', close);
  window.visualViewport?.addEventListener('resize', fit);
  backStack.push('owl-talk', () => { close(); return true; });
  document.body.appendChild(page);
  paintVoice();
  HapticEngine.trigger('light');
  // At once: a later focus would take the cursor from a learner who is already typing
  page.focus({ preventScroll: true });
  start(activity === 'fix' ? fixRound() : activity === 'ask' ? new AskPartner(getLocale())
    : brain ? new ModelPartner(brain, tone, level) : script(nextTopic(), true));
}
