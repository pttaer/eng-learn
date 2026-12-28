import { createTutorBrain } from '../core/ai-tutor';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { backStack } from '../core/back-stack';
import { HapticEngine } from '../core/haptic-engine';
import { getLocale, t } from '../core/i18n';
import {
  OWL_SESSION_DELETED,
  createSessionId,
  OwlChatSession,
  OwlSessionMessage,
  saveOwlSession,
  sessionTitleFrom,
  sessionToChatLines,
} from '../core/owl-history';
import { AskPartner, FixPartner, ownMistakes, pickRound } from '../core/owl-practice';
import { agrees, lessonName, offerLesson, wantedLesson } from '../core/owl-lesson';
import { joinLines, modelParts, ModelPartner, nextTopic, OwlTurn, rememberTopic, ScriptedPartner, spokenParts, TALK_TOPICS, TalkPartner, TIRED, wholeSentences } from '../core/owl-talk';
import { prepareAsOwl, speakAsOwl } from '../core/owl-voice';
import { learnerFacts, progressAnswer } from '../core/progress';
import { SerlGauntletEngine } from '../core/serl-gauntlet-engine';
import { canListen, hearsOnDevice, listenOnce, SpeechInputProblem } from '../core/speech-input';
import { escapeHtml } from '../utils/html';
import { icon } from '../utils/icons';
import { markedHtml } from '../utils/marked-html';
import { getTutorTone, museIn, owl, OwlMood } from '../utils/owl';
import { openLesson } from './owl-company-peek';
import { openOwlHistory } from './owl-history-screen';
import { StorageManager } from '../utils/storage';

const VOICE_KEY = 'eng_owl_voice';
const MEANING_KEY = 'eng_owl_meaning';

/** She likes being tapped; each tap in a row gets the next face. */
const PETTED: OwlMood[] = ['shy', 'kiss', 'love', 'hug'];

/** talk: small talk. fix: she shows wrong sentences to put right. ask: common questions. Only talk uses an AI model. */
export type OwlActivity = 'talk' | 'fix' | 'ask';
export interface OpenOwlTalkOptions {
  resumeSession?: OwlChatSession;
  onResumeDesk?: (session: OwlChatSession) => void;
}
type State = 'idle' | 'speaking' | 'listening' | 'thinking';

/** Cô Cú fills the screen for one activity, one to one. Closes on Back, Escape or the close button. */
export function openOwlTalk(activity: OwlActivity = 'talk', options: OpenOwlTalkOptions = {}): void {
  if (document.querySelector('.owl-talk')) return;
  const resume = activity === 'talk' ? options.resumeSession : undefined;
  const brain = activity === 'talk' ? createTutorBrain(learnerFacts) : null;
  const preparing = new AbortController();
  const tone = getTutorTone() ?? 'gentle';
  const level = StorageManager.getSkillLevel('speaking');
  const hasMic = activity === 'talk' && canListen();
  const inVietnamese = getLocale() === 'vi';

  let partner: TalkPartner;
  let turn: OwlTurn;
  /** What she was asking before she offered a lesson. */
  let beforeLesson: OwlTurn | null = null;
  let topicId = '';
  let sessionId = createSessionId();
  let sessionStartedAt = Date.now();
  let sessionMode: 'model' | 'script' = brain ? 'model' : 'script';
  let sessionMessages: OwlSessionMessage[] = [];
  let state: State = 'idle';
  let voiceOn = localStorage.getItem(VOICE_KEY) !== 'off';
  if (voiceOn) AudioSynthesizer.warmOwlVoice();
  let showMeaning = inVietnamese && (localStorage.getItem(MEANING_KEY) ?? (/^A/.test(level) ? 'on' : 'off')) === 'on';
  /** Once the learner has answered by voice, the microphone opens by itself after each question. */
  let handsFree = false;
  let stopListening: (() => void) | null = null;
  let thinking: AbortController | null = null;
  /** Answers in a row that the model did not give. */
  let failures = 0;
  /** What she is saying. She starts while the model is still writing, so more parts may come. */
  let speech: { parts: ReturnType<typeof spokenParts>; at: number; text: string; whole: boolean; waiting: boolean; problem?: string } | null = null;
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
      <div class="owl-talk-bar-end">
        ${activity === 'talk' ? `<button type="button" class="owl-talk-icon" data-do="history" aria-label="${t('history.open')}">${icon('clock', 20)}</button>` : ''}
        <button type="button" class="owl-talk-icon" data-do="voice" aria-label="${t('talk.voice')}">${icon('volume', 22)}</button>
      </div>
    </div>
    <div class="tip-scroll">
      <div class="owl-talk-art"><button type="button" class="owl-tap" data-do="repeat" aria-label="${t('talk.repeat')}">${owl()}</button></div>
      <div class="owl-talk-body">
        <p class="owl-talk-mine" hidden></p>
        <p class="owl-talk-line" lang="en" aria-live="polite"></p>
        <p class="owl-talk-meaning" lang="vi" hidden></p>
        <button type="button" class="owl-talk-link" data-do="meaning"></button>
        <div class="owl-talk-hints"></div>
        ${activity === 'talk' ? `<p class="owl-talk-source">${t(brain ? 'talk.source_model' : 'talk.source_script')} ${t(!hasMic ? 'talk.mic_none' : hearsOnDevice() ? 'talk.mic_note_own' : 'talk.mic_note')}</p>` : ''}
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
    const aloud = state === 'thinking' && speech !== null;
    page.dataset.state = aloud ? 'speaking' : state;
    page.dataset.mood = aloud ? 'happy' : state === 'listening' ? 'curious' : state === 'thinking' ? 'reading' : petted ?? turn.mood;
    const typed = input.value.trim() !== '';
    const [label, glyph] = state === 'listening' ? [t('talk.mic_stop'), 'stop' as const]
      : typed || !hasMic ? [t('tutor.send'), 'arrowRight' as const]
      : [t('talk.mic'), 'mic' as const];
    main.innerHTML = icon(glyph, 26);
    main.setAttribute('aria-label', label);
    // Leaving for the history now would lose track of the answer on its way
    const past = page.querySelector<HTMLButtonElement>('[data-do="history"]');
    if (past) past.disabled = state === 'thinking';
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
    speech = null;
    window.clearTimeout(mouthTimer);
    AudioSynthesizer.stopSpeech();
  };
  const sayNext = (): void => {
    const mine = speech!;
    window.clearTimeout(mouthTimer);
    if (!page.isConnected) return;
    if (mine.problem !== undefined || mine.at === mine.parts.length) {
      mine.waiting = !mine.whole;
      if (mine.waiting) return;
      speech = null;
      setState('idle', mine.problem);
      if (handsFree && !turn.done && !input.value.trim() && document.visibilityState === 'visible') listen(true);
      return;
    }
    mine.waiting = false;
    const { text, lang } = mine.parts[mine.at++];
    const next = (problem?: string): void => {
      if (mine !== speech) return;
      mine.problem = problem;
      sayNext();
    };
    // Some phones never report the end of a sentence. New lines take a moment to make, more so the first one
    mouthTimer = window.setTimeout(() => next(), 12000 + text.length * 110);
    speakAsOwl(text, lang, {
      onEnd: () => next(),
      onError: () => { next(mute ? '' : t('talk.voice_none')); mute = true; },
    });
    if (mine === speech && mine.at < mine.parts.length) prepareAsOwl(mine.parts[mine.at].text, mine.parts[mine.at].lang);
  };
  /** Says each sentence of the model's answer as soon as it is written. */
  const sayWritten = (soFar: string, whole = false): void => {
    if (!voiceOn || document.visibilityState === 'hidden') return;
    // The model began again
    if (speech && !soFar.startsWith(speech.text)) hush();
    const ready = whole ? soFar : wholeSentences(soFar);
    const from = speech?.text.length ?? 0;
    if (ready.length <= from && !whole) return;
    const isNew = speech === null;
    speech ??= { parts: [], at: 0, text: '', whole, waiting: false };
    const mine = speech;
    const nextUp = mine.at === mine.parts.length;
    mine.parts.push(...modelParts(ready.slice(from), AudioSynthesizer.hasOwlVoice()));
    mine.text = ready;
    mine.whole = whole;
    if (whole) setState('speaking');
    else if (isNew) setState('thinking');
    if (isNew || mine.waiting) sayNext();
    else if (nextUp && mine.at < mine.parts.length) prepareAsOwl(mine.parts[mine.at].text, mine.parts[mine.at].lang);
  };
  const say = (): void => {
    const written = turn.line.vi === '' && partner instanceof ModelPartner;
    if (voiceOn && written && speech && !speech.whole && turn.line.en.startsWith(speech.text)) return sayWritten(turn.line.en, true);
    hush();
    if (!voiceOn) return setState('idle');
    if (written) speech = { parts: modelParts(turn.line.en, AudioSynthesizer.hasOwlVoice()), at: 0, text: turn.line.en, whole: true, waiting: false };
    else speech = { parts: spokenParts(turn.line, inVietnamese && showMeaning), at: 0, text: turn.line.en, whole: true, waiting: false };
    setState('speaking');
    sayNext();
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
    if (turn.lesson) return `${choice(t('talk.open_lesson', { name: lessonName(turn.lesson) }), 'class="is-lesson" data-do="lesson"')}${choice(t('talk.keep_talking'), 'class="is-quiet" data-do="stay"')}`;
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
  const persistTalkSession = (done = false): void => {
    if (activity !== 'talk') return;
    const topicTitle = TALK_TOPICS.find(x => x.id === topicId)?.title[getLocale()] ?? t('talk.title');
    saveOwlSession({
      id: sessionId,
      kind: 'talk',
      mode: sessionMode,
      title: sessionTitleFrom(sessionMessages, topicTitle),
      topicId: sessionMode === 'script' ? topicId : undefined,
      step: sessionMode === 'script' && partner instanceof ScriptedPartner ? partner.currentStep : undefined,
      done,
      startedAt: sessionStartedAt,
      updatedAt: Date.now(),
      messages: sessionMessages,
    });
  };
  const resetSession = (mode: 'model' | 'script', initial: OwlSessionMessage[] = [], id = createSessionId(), startedAt = Date.now()): void => {
    sessionId = id;
    sessionStartedAt = startedAt;
    sessionMode = mode;
    sessionMessages = [...initial];
  };
  const script = (topic = nextTopic(), greet = false, startStep = 0): TalkPartner => {
    topicId = topic.id;
    rememberTopic(topicId);
    return new ScriptedPartner(topic, tone, greet, startStep);
  };
  const start = (withPartner: TalkPartner, recordOpening = true): void => {
    partner = withPartner;
    const opening = partner.open();
    if (activity === 'talk' && recordOpening && opening.line.en) {
      sessionMessages.push({ who: 'owl', text: opening.line.en, vi: opening.line.vi || undefined, at: Date.now() });
    }
    showMine('');
    show(opening);
    // While the learner reads or listens. A failure shows with their first answer, which asks again
    if (partner instanceof ModelPartner) partner.prepare(preparing.signal).catch(() => {});
  };
  const fixRound = (): TalkPartner =>
    new FixPartner(pickRound(StorageManager.getSkillLevel('grammar'), ownMistakes(SerlGauntletEngine.getActiveRecords())), tone);

  const startLesson = (): void => {
    const route = turn.lesson!;
    close();
    openLesson(route);
  };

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
    if (turn.lesson && agrees(text)) return startLesson();
    hush();
    stopListening?.();
    stopListening = null;
    fill('');
    if (activity !== 'fix') showMine(text);
    page.querySelector<HTMLElement>('.owl-talk-source')?.setAttribute('hidden', '');
    setState('thinking');
    museIn(el('.owl-talk-status'));
    const run = thinking = new AbortController();
    const writing = (soFar: string): void => {
      if (run.signal.aborted) return;
      el('.owl-talk-line').textContent = soFar;
      el('.owl-talk-meaning').hidden = true;
      el('.owl-talk-hints').innerHTML = '';
      sayWritten(soFar);
    };
    try {
      // A short pause, so her face can change before she answers
      const wish = activity === 'talk' ? wantedLesson(text) : null;
      const [next] = await Promise.all([wish ? offerLesson(wish, tone) : partner.answer(text, run.signal, writing), new Promise(ok => window.setTimeout(ok, 450))]);
      if (run.signal.aborted) return;
      if (!wish) failures = 0;
      beforeLesson = wish ? beforeLesson ?? turn : null;
      if (activity !== 'fix') showMine(text, next.fixed);
      // Asking for a lesson is not part of the talk: she picks up at her last question
      if (activity === 'talk' && !wish) {
        const now = Date.now();
        sessionMessages.push({ who: 'learner', text, fixed: next.fixed, at: now });
        sessionMessages.push({ who: 'owl', text: next.line.en, vi: next.line.vi || undefined, at: now + 1 });
        persistTalkSession(next.done);
      }
      show(next);
      HapticEngine.trigger(next.marked ? 'success' : 'light');
    } catch (err) {
      if (run.signal.aborted) return;
      console.warn('[OWL] No answer:', err);
      // She asks one of her own questions, and the talk does not end. The model gets one more turn before she gives up on it.
      const own = script();
      const first = own.open();
      if (partner instanceof ModelPartner && ++failures < 2) {
        partner.moveOn(first.line.en);
      } else {
        partner = own;
        sessionMode = 'script';
      }
      const fallbackTurn: OwlTurn = { ...first, line: joinLines(TIRED, first.line), mood: 'sleepy' };
      if (activity === 'talk') {
        const now = Date.now();
        sessionMessages.push({ who: 'learner', text, at: now });
        sessionMessages.push({ who: 'owl', text: fallbackTurn.line.en, vi: fallbackTurn.line.vi || undefined, at: now + 1 });
        persistTalkSession(false);
      }
      show(fallbackTurn);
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
  const onDeleted = (e: Event): void => {
    if ((e as CustomEvent<string>).detail === sessionId) resetSession(sessionMode);
  };
  const close = (): void => {
    hush();
    window.removeEventListener(OWL_SESSION_DELETED, onDeleted);
    window.clearTimeout(petTimer);
    stopListening?.();
    thinking?.abort();
    preparing.abort();
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('hashchange', close);
    window.visualViewport?.removeEventListener('resize', fit);
    backStack.remove('owl-talk');
    page.remove();
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  };
  const onHide = (): void => {
    if (document.visibilityState !== 'hidden' || !speech) return;
    hush();
    setState(state === 'speaking' ? 'idle' : state);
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
    if (btn.dataset.topic) {
      resetSession('script');
      return start(script(TALK_TOPICS.find(x => x.id === btn.dataset.topic)));
    }
    if (btn.dataset.hint !== undefined) return void submit(btn.textContent!);
    switch (btn.dataset.do) {
      case 'close': return close();
      case 'history':
        hush();
        stopListening?.();
        stopListening = null;
        handsFree = false;
        setState('idle');
        openOwlHistory({
          onResume: session => {
            if (session.kind === 'talk') {
              close();
              openOwlTalk('talk', { resumeSession: session, onResumeDesk: options.onResumeDesk });
            } else {
              close();
              options.onResumeDesk?.(session);
            }
          },
          onStartNew: () => {
            close();
            openOwlTalk('talk', { onResumeDesk: options.onResumeDesk });
          },
        });
        return;
      case 'on': return turn.pause ? show(partner.next!()) : close();
      case 'lesson': return startLesson();
      case 'stay': {
        const back = beforeLesson!;
        beforeLesson = null;
        showMine('');
        return show(back);
      }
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
        if (!voiceOn && speech) { hush(); setState(state === 'speaking' ? 'idle' : state); }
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
  window.addEventListener(OWL_SESSION_DELETED, onDeleted);
  window.visualViewport?.addEventListener('resize', fit);
  backStack.push('owl-talk', () => { close(); return true; });
  document.body.appendChild(page);
  paintVoice();
  HapticEngine.trigger('light');
  // At once: a later focus would take the cursor from a learner who is already typing
  page.focus({ preventScroll: true });
  if (activity === 'fix') {
    start(fixRound(), false);
  } else if (activity === 'ask') {
    start(new AskPartner(getLocale(), [{ id: 'progress', q: { en: 'How am I doing?', vi: 'Em học tới đâu rồi?' }, a: progressAnswer() }]), false);
  } else if (resume) {
    const lastLearner = [...resume.messages].reverse().find(m => m.who === 'learner');
    if (resume.mode === 'model' && brain) {
      resetSession('model', resume.messages, resume.id, resume.startedAt);
      start(new ModelPartner(brain, tone, level, inVietnamese, sessionToChatLines(resume)), false);
      if (lastLearner) showMine(lastLearner.text, lastLearner.fixed);
    } else if (resume.mode === 'model') {
      // Model was removed after this chat was saved: start fresh without overwriting the saved model session.
      resetSession('script');
      start(script(nextTopic(), true), true);
      el('.owl-talk-status').textContent = t('history.no_model_resume');
    } else {
      const topic = TALK_TOPICS.find(x => x.id === resume.topicId) ?? nextTopic();
      const startStep = resume.done ? topic.steps.length : Math.min(resume.step ?? 0, topic.steps.length);
      resetSession('script', resume.messages, resume.id, resume.startedAt);
      start(script(topic, false, startStep), false);
      if (lastLearner) showMine(lastLearner.text, lastLearner.fixed);
    }
  } else if (brain) {
    resetSession('model');
    start(new ModelPartner(brain, tone, level, inVietnamese), true);
  } else {
    resetSession('script');
    start(script(nextTopic(), true), true);
  }
}
