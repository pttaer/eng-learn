// Talks with Cô Cú in the built app: opens her from both places, answers by tap, by typing and by a fake
// microphone, and checks closing, the layout on small phones and large text. Run after `npm run build`.
const path = require('path');
const assert = require('node:assert/strict');
const puppeteer = require('puppeteer-core');
const { loadApp } = require('../test/helpers/load-app.cjs');
const { startStaticServer } = require('../e2e/server.cjs');
const { resolveBrowserExecutable } = require('../e2e/routes-manifest.cjs');

const wait = ms => new Promise(r => setTimeout(r, ms));

/** Her recorded lines by clip name, so a test can tell what a clip says. */
const clips = (() => {
  const app = loadApp();
  const { talkLines } = app.load('core/owl-talk.ts');
  const { practiceLines } = app.load('core/owl-practice.ts');
  const { hashAudioText } = app.load('core/kokoro-audio-manifest.ts');
  return Object.fromEntries([...talkLines(), ...practiceLines()].flatMap(x => ['bright', 'warm', 'deep'].flatMap(id => [
    [hashAudioText(`owl-${id}-en: ${x.en}`), `${x.en}`], [hashAudioText(`owl-${id}-vi: ${x.vi}`), `${x.vi}`]])));
})();

/** Her clips, the phone's voice and the microphone, faked: each line "plays" for 300 ms, and tests decide what is heard. */
function fakeSpeech(mic, clips) {
  window.__said = [];
  HTMLMediaElement.prototype.play = function () {
    const name = this.src.split('/').pop().split('.')[0];
    const text = clips[name];
    (window.__clips ??= []).push(name);
    if (text) window.__said.push(text);
    setTimeout(() => this.onplay?.({}), 0); setTimeout(() => this.onended?.({}), 300);
    return Promise.resolve();
  };
  const voice = { speaking: false, pending: false, paused: false, getVoices: () => [], addEventListener() {}, removeEventListener() {},
    cancel() {}, pause() {}, resume() {},
    speak(u) { window.__said.push(u.text); setTimeout(() => u.onstart?.({}), 0); setTimeout(() => u.onend?.({}), 300); } };
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: voice });
  const Rec = mic ? class { constructor() { window.__rec = this; } start() { this.live = true; } abort() { this.live = false; } } : undefined;
  Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: Rec });
  Object.defineProperty(window, 'webkitSpeechRecognition', { configurable: true, value: Rec });
  window.__hear = text => { window.__rec.onresult({ results: [[{ transcript: text }]] }); window.__rec.onend(); };
}

/** The Android app's model runner, faked: a chosen file "copies" in two steps, then answers every question. */
function fakePhoneModel() {
  const m = window.__model = { name: '', importing: -1, asked: [], warmed: 0, copyMs: 500 };
  const send = (...a) => window.__onOwlModel(...a);
  window.AndroidOwlModel = {
    status: () => JSON.stringify({ supported: true, name: m.name, bytes: 2620370976, importing: m.importing }),
    download(which) { m.downloaded = which; },
    choose() {
      m.importing = 40; send('import', 'progress', '40');
      setTimeout(() => { m.importing = -1; m.name = 'gemma-4-E2B-it-qat-UD-Q4_K_XL.gguf'; send('import', 'done', ''); }, m.copyMs);
    },
    remove() { m.name = ''; send('import', 'done', ''); },
    warm() { m.warmed++; },
    stop() {},
    ask(id, body) {
      m.asked.push(JSON.parse(body));
      ['That sounds ', 'lovely. What ', 'did you cook?'].forEach((c, i) =>
        setTimeout(() => send(id, 'line', `data: ${JSON.stringify({ choices: [{ delta: { content: c } }] })}`), 150 * (i + 1)));
      setTimeout(() => send(id, 'end', ''), 600);
    },
  };
}

/** What she hears and speaks with (OwlPack.java), faked: a download stops halfway the first time. */
function fakePack() {
  const p = window.__pack = { ready: false, downloading: -1, tries: 0 };
  const send = (type, text) => window.__onOwlModel('pack', type, text);
  const at = (ms, downloading, type, text = '') => setTimeout(() => {
    if (p.tries === 0) return;
    p.downloading = downloading;
    if (type === 'done') p.ready = true;
    send(type, text);
  }, ms);
  window.AndroidOwlPack = {
    status: () => JSON.stringify({ supported: true, ready: p.ready, bytes: 283478729, downloading: p.downloading }),
    download() {
      p.downloading = 0;
      at(100, 40, 'progress', '40');
      if (++p.tries === 1) at(900, -1, 'error', 'download_failed');
      else at(900, -1, 'done');
    },
    cancelDownload() {},
    remove() { p.ready = false; send('removed', ''); },
  };
}

/** The Android app's own voices, faked. */
function fakeOwlVoice() {
  window.__owl = [];
  window.AndroidWidgetBridge = {
    speakText(text) { window.__owl.push({ text, who: 'phone' }); }, stopSpeak() {}, hasOwlVoice: () => true, warmOwlVoice() {},
    speakAsOwl(text, lang, rate, who, id) { window.__owl.push({ text, lang, who }); setTimeout(() => window.__onNativeTtsEvent?.(id, 'end'), 300); },
  };
}

async function open(browser, base, { width = 375, height = 812, skin = 'halo', theme = 'dark', locale = 'vi', route = 'tutor', mic = true, zoom = 1, phone = false, ownVoice = false, pack = false, tier = 3, activity = 'talk' } = {}) {
  const page = await (await browser.createBrowserContext()).newPage();
  page.errors = [];
  browser.current = page;
  page.on('pageerror', e => page.errors.push(e.message));
  await page.setViewport({ width, height, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(fakeSpeech, mic, clips);
  if (phone) await page.evaluateOnNewDocument(fakePhoneModel);
  if (ownVoice) await page.evaluateOnNewDocument(fakeOwlVoice);
  if (pack) await page.evaluateOnNewDocument(fakePack);
  await page.evaluateOnNewDocument((skin, theme, locale, guide) => {
    const set = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, v); };
    set('eng_theme', theme); set('eng_skin', skin); set('eng_locale', locale); set('eng_tutor_tone', 'gentle'); set('eng_tour_offered', 'true');
    set('eng_guide_state_v1', JSON.stringify({ seenTips: ['tree','skills','words','me','read','write','listen','speak','vocab','colloc','grammar','tenses','sounds','mediate'],
      acknowledgedUnlocks: [], celebratedPacks: [], dismissedWelcome: true, ...guide }));
    set('STARK_ENG_STATE', JSON.stringify({ version: 4, learnerLevel: 'A2', placementDone: true }));
  }, skin, theme, locale, {
    unlockAll: tier === 3, celebratedTier: tier, completedSessions: tier - 1,
    unlockedPacks: ['words', 'skills', 'labs'].slice(0, [0, 0, 1, 3][tier]),
  });
  await page.goto(`${base}index.html#${route}`, { waitUntil: 'load' });
  await page.waitForSelector(route === 'tree' ? '.owl-note' : '.owl-home .owl-tap');
  await wait(800);
  if (zoom !== 1) {
    // The same as a phone set to 200% text: every text size doubles, boxes do not
    await page.evaluate(z => { window.__zoomText = root => {
      const sizes = [...root.querySelectorAll('*')].map(el => [el, parseFloat(getComputedStyle(el).fontSize)]);
      sizes.forEach(([el, px]) => el.style.setProperty('font-size', `${px * z}px`, 'important'));
    }; }, zoom);
  }
  if (phone || !activity) return page;
  if (route === 'tree') await page.$eval('.owl-note .is-talk', e => e.click()); // may sit under the tab bar
  else await page.tap(activity === 'talk' ? '.owl-home .owl-tap' : `.owl-home [data-open=${activity}]`);
  await page.waitForSelector('.owl-talk');
  if (zoom !== 1) await page.evaluate(() => window.__zoomText(document.querySelector('.owl-talk')));
  return page;
}

const line = page => page.$eval('.owl-talk-line', e => e.textContent);
const state = page => page.$eval('.owl-talk', e => e.dataset.state);
const until = (page, want) => page.waitForFunction(s => document.querySelector('.owl-talk')?.dataset.state === s, { timeout: 5000 }, want);
const settle = async (page, before) => {
  await page.waitForFunction(b => document.querySelector('.owl-talk-line').textContent !== b, { timeout: 5000 }, before);
};

const checks = {
  async 'tap a suggestion through to the end, then another topic'(b, base) {
    const page = await open(b, base, { mic: false });
    await page.waitForFunction(() => window.__said.length > 0);
    await until(page, 'idle');
    const said = await page.evaluate(() => window.__said);
    const shown = `${await line(page)} ${await page.$eval('.owl-talk-meaning', e => e.textContent)}`;
    assert.equal(said.length, 2, 'a greeting and a question');
    assert.ok(said.every(x => shown.includes(x)), `she says what is on the screen: ${said.join(' | ')}`);
    assert.match(said[0], /[à-ỹ]/i, 'she greets in Vietnamese while the meaning is shown');
    assert.ok((await line(page)).endsWith(said[1]), 'and asks in English');
    for (let i = 0; i < 4; i++) {
      const before = await line(page);
      await page.tap('[data-hint]');
      await settle(page, before);
    }
    assert.equal(await page.$eval('.owl-talk-form', e => e.hidden), true, 'the talk ended');
    assert.equal(await page.$eval('.owl-talk', e => e.dataset.mood), 'hug', 'she says goodbye with a hug');
    for (const face of ['shy', 'kiss', 'love']) {
      await page.tap('.owl-talk .owl-tap');
      assert.equal(await page.$eval('.owl-talk', e => e.dataset.mood), face, 'a tap makes her react');
    }
    await page.waitForFunction(() => document.querySelector('.owl-talk').dataset.mood === 'hug', { timeout: 4000 });
    const before = await line(page);
    await page.tap('[data-topic]');
    await settle(page, before);
    assert.equal(await page.$eval('.owl-talk-form', e => e.hidden), false, 'a new topic started');
    return page;
  },
  async 'with tasks left, tapping her on Today opens the next task instead'(b, base) {
    const page = await open(b, base, { route: 'tree' });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.owl-note .is-next');
    await wait(800);
    const want = await page.$eval('.today-stop.is-current .today-stop-btn, .btn-continue-workout', e => e.dataset.route || 'vocab');
    await page.$eval('.owl-note .is-next', e => e.click());
    await page.waitForFunction(r => location.hash.startsWith(`#${r}`), { timeout: 5000 }, want);
    assert.equal(await page.$('.owl-talk'), null, 'no talk opened');
    await page.waitForSelector('.owl-peek.is-here p', { timeout: 5000 });
    assert.ok(!(await page.$eval('.owl-peek p', e => e.textContent)).includes('company.'), 'she says a real line');
    await page.waitForFunction(() => !document.querySelector('.owl-peek'), { timeout: 8000 });
    return page;
  },
  async 'type a wrong sentence and see it put right'(b, base) {
    const page = await open(b, base);
    await page.type('.owl-talk-input', 'I very like it');
    const before = await line(page);
    await page.keyboard.press('Enter');
    await settle(page, before);
    assert.match(await page.$eval('.owl-talk-mine', e => e.innerHTML), /<del>very<\/del>.*<ins>really<\/ins>|<del>very/);
    assert.match(await line(page), /I really like it\./);
    return page;
  },
  async 'answer by voice; the microphone then opens by itself'(b, base) {
    const page = await open(b, base);
    await until(page, 'idle');
    let before = await line(page);
    await page.tap('.owl-talk-main');
    assert.equal(await state(page), 'listening');
    await page.evaluate(() => window.__hear('I am tired'));
    await settle(page, before);
    assert.match(await line(page), /^Oh no\./);
    await until(page, 'listening');
    before = await line(page);
    await page.evaluate(() => { window.__rec.onerror({ error: 'no-speech' }); window.__rec.onend(); });
    assert.equal(await state(page), 'idle', 'silence stops the microphone');
    assert.equal(await line(page), before);
    await page.tap('.owl-talk-main');
    await page.evaluate(() => window.__rec.onerror({ error: 'not-allowed' }));
    assert.ok(await page.$eval('.owl-talk-status', e => e.textContent), 'a refused microphone is explained');
    return page;
  },
  async 'Back, Escape, close and leaving the screen all stop her'(b, base) {
    const page = await open(b, base);
    const reopen = async () => { await page.evaluate(() => document.querySelector('.owl-home .owl-tap').click()); await page.waitForSelector('.owl-talk'); };
    const gone = async how => { await wait(150); assert.equal(await page.$('.owl-talk'), null, how); };
    await page.tap('.owl-talk-bar [data-do=close]'); await gone('close');
    assert.ok(await page.evaluate(() => document.activeElement.classList.contains('owl-tap')), 'focus returns to the owl');
    await reopen(); await page.keyboard.press('Escape'); await gone('Escape');
    await reopen(); assert.equal(await page.evaluate(() => window.__handleNativeBack()), true); await gone('Back');
    await reopen(); await page.tap('.owl-talk-main');
    assert.equal(await page.evaluate(() => window.__rec.live), true);
    await page.evaluate(() => { location.hash = '#me'; }); await gone('another screen');
    assert.equal(await page.evaluate(() => window.__rec.live), false, 'the microphone is off');
    const said = await page.evaluate(() => window.__said.length);
    await wait(700);
    assert.equal(await page.evaluate(() => window.__said.length), said, 'she is quiet');
    return page;
  },
  async 'each stage of the app shows what she can do then'(b, base) {
    const offers = p => p.$$eval('.owl-home [data-open]:not(.owl-tap)', all => all.map(e => e.dataset.open));
    for (const [tier, tabs, want] of [[1, 3, ['talk']], [2, 4, ['next', 'talk', 'fix', 'ask']]]) {
      const page = await open(b, base, { tier, activity: '' });
      assert.deepEqual(await offers(page), want, `tier ${tier}`);
      assert.equal((await page.$$('.hud-bottom-nav button')).length, tabs, `tier ${tier}: tabs`);
      assert.equal(await page.$('.owl-offer'), null, `tier ${tier}: no talk about AI files yet`);
      assert.equal(await page.$('.owl-home :is(input, textarea)'), null, 'no box she cannot answer');
      assert.deepEqual(page.errors, []);
    }
    const page = await open(b, base, { phone: true });
    assert.deepEqual(await offers(page), ['next', 'talk', 'fix', 'ask']);
    assert.ok(await page.$('.owl-offer'), 'the AI file is offered to a regular learner whose phone can run it');
    return page;
  },
  async 'the voice picked in Settings says her lines, recorded or not'(b, base) {
    const page = await open(b, base, { activity: null, width: 360, height: 740, ownVoice: true });
    await page.evaluate(() => { location.hash = '#settings'; });
    await page.waitForSelector('[data-accordion-id=owl] .ui-accordion-trigger');
    await page.$eval('[data-accordion-id=owl] .ui-accordion-trigger', e => e.click());
    await page.$eval('.settings-owl-voice-select', e => e.click());
    await page.waitForFunction(() => [...document.querySelectorAll('button')].some(e => e.textContent.includes('Trầm rõ')));
    await page.evaluate(() => [...document.querySelectorAll('button')].find(e => e.textContent.includes('Trầm rõ')).click());
    assert.match(await page.$eval('.settings-owl-voice-select', e => e.textContent), /Trầm rõ/);
    const app = loadApp();
    const { hashAudioText } = app.load('core/kokoro-audio-manifest.ts');
    assert.deepEqual(await page.evaluate(() => window.__clips), [hashAudioText(`owl-deep-vi: ${app.load('core/owl-voice.ts').OWL_SAMPLE.vi}`)], 'a sample is heard');
    await page.evaluate(() => { window.__clips = []; location.hash = '#tutor'; });
    await page.waitForSelector('.owl-home .owl-tap');
    await page.$eval('.owl-home .owl-tap', e => e.click());
    await page.waitForFunction(() => window.__clips.length > 1);
    await until(page, 'idle');
    const said = await page.evaluate(() => window.__said);
    assert.deepEqual(await page.evaluate(() => window.__clips), [hashAudioText(`owl-deep-vi: ${said[0]}`), hashAudioText(`owl-deep-en: ${said[1]}`)], 'greeting and question in the picked voice');
    assert.deepEqual(await page.evaluate(() => window.__owl), [], 'nothing recorded is made again');
    await page.evaluate(() => { location.hash = '#settings'; });
    await page.waitForSelector('.btn-toggle-mute');
    await page.$eval('.btn-toggle-mute', e => e.click());
    await page.evaluate(() => { location.hash = '#tutor'; });
    await wait(500);
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.owl-home .owl-tap');
    await wait(800);
    await page.$eval('.owl-home .owl-tap', e => e.click());
    await page.waitForSelector('.owl-talk');
    await until(page, 'idle');
    assert.deepEqual(await page.evaluate(() => [...window.__owl, ...(window.__clips ?? [])]), [], 'silent while the sound is off');
    return page;
  },
  async 'she reads each sentence as soon as the model has written it'(b, base) {
    const page = await open(b, base, { phone: true, ownVoice: true });
    await page.evaluate(() => {
      window.__model.name = 'test.gguf';
      window.__owl = [];
      window.__made = [];
      window.AndroidWidgetBridge.prepareAsOwl = (text, lang) => window.__made.push([text, lang]);
      window.AndroidOwlModel.ask = (id, body) => {
        const send = (...x) => window.__onOwlModel(id, ...x);
        // The request that only gets the model ready
        if (!body.includes('I very like it')) return void setTimeout(() => send('end', ''), 50);
        ['Trước động từ ', 'em dùng "really" nhé. Câu đúng ', 'là "I really like it". ', 'What do ', 'you like?'].forEach((c, i) =>
          setTimeout(() => send('line', `data: ${JSON.stringify({ choices: [{ delta: { content: c } }] })}`), 200 * (i + 1)));
        setTimeout(() => { window.__heardWhileWriting = window.__owl.map(x => x.text); send('end', ''); }, 1300);
      };
      location.hash = '#settings';
    });
    await wait(300);
    await page.evaluate(() => { location.hash = '#tutor'; });
    await page.waitForSelector('.owl-home .owl-tap');
    await wait(500);
    await page.$eval('.owl-home .owl-tap', e => e.click());
    await page.waitForSelector('.owl-talk');
    await until(page, 'idle');
    await page.evaluate(() => { window.__owl = []; });
    await page.type('.owl-talk-input', 'I very like it');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__heardWhileWriting, { timeout: 5000 });
    assert.equal((await page.evaluate(() => window.__heardWhileWriting))[0], 'Trước động từ em dùng "really" nhé.', 'before the end of the answer');
    await until(page, 'idle');
    assert.deepEqual(await page.evaluate(() => window.__owl.map(x => [x.text, x.lang])), [
      ['Trước động từ em dùng "really" nhé.', 'vi-VN'], ['Câu đúng là "I really like it".', 'vi-VN'], ['What do you like?', 'en-GB'],
    ], 'every sentence once, mixed ones in one go');
    return page;
  },
  async 'put a round of sentences right'(b, base) {
    const page = await open(b, base, { activity: 'fix' });
    const bank = loadApp().load('core/tutor-bank.ts').REPAIRS;
    const start = await line(page);
    await page.tap('.owl-talk-main');
    await settle(page, start);
    assert.match(await line(page), /not changed/, 'the same sentence gets a hint');
    for (let i = 1; i <= 5; i++) {
      assert.equal(await page.$eval('.owl-talk-step', e => e.textContent), `${i}/5`);
      const wrong = await page.$eval('.owl-talk-input', e => e.value);
      const known = bank.find(x => x.wrong === wrong);
      assert.ok(known, `the sentence is in the box: "${wrong}"`);
      if (i === 2) await page.tap('[data-do=reveal]');
      else {
        await page.$eval('.owl-talk-input', (e, text) => { e.value = text; e.dispatchEvent(new Event('input', { bubbles: true })); }, known.fixed);
        await page.tap('.owl-talk-main');
      }
      await page.waitForFunction(() => !document.querySelector('[data-do=on]').hidden, { timeout: 5000 });
      assert.ok(await page.$('.owl-talk-mine :is(del, ins)'), 'the correction is marked');
      assert.equal(await page.$eval('.owl-talk-form', e => e.hidden), true);
      await page.tap('[data-do=on]');
    }
    assert.match(await line(page), /^3 out of 5\./, 'a hint or a shown answer does not count');
    await page.tap('[data-do=again]');
    assert.equal(await page.$eval('.owl-talk-step', e => e.textContent), '1/5');
    return page;
  },
  async 'ask common questions'(b, base) {
    const page = await open(b, base, { activity: 'ask' });
    const questions = () => page.$$eval('[data-hint]', all => all.map(e => e.textContent));
    const first = await questions();
    assert.equal(first.length, 4);
    await page.tap('[data-do=others]');
    assert.equal((await questions()).filter(x => first.includes(x)).length, 0, 'other questions');
    const before = await line(page);
    await page.tap('[data-hint]');
    await settle(page, before);
    assert.equal(await page.$eval('.owl-talk-form', e => e.hidden), true, 'nothing to type');
    return page;
  },
  async 'download her voice and ears once, and remove them in Settings'(b, base) {
    const first = await open(b, base, { pack: true, tier: 1, activity: null });
    assert.equal(await first.$('.owl-offer'), null, 'nothing to download on the first day');
    const page = await open(b, base, { width: 360, height: 740, skin: 'slash', pack: true, tier: 2, activity: null });
    await page.$eval('.owl-offer', e => e.scrollIntoView({ block: 'end' })); // From under the tab bar
    await page.tap('.owl-offer summary');
    await page.waitForSelector('.owl-model [data-do=download]', { visible: true });
    assert.match(await page.$eval('.owl-model', e => e.textContent), /283 MB/, 'the size is known before the tap');
    const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth
      && [...document.querySelectorAll('.owl-model button')].every(e => e.getBoundingClientRect().height >= 44));
    assert.ok(await fits(), 'the row fits a 360px phone');
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'pack-offer.png') });
    await page.tap('.owl-model [data-do=download]');
    await page.waitForSelector('.owl-model progress[value="40"]');
    assert.equal(await page.$('#owl-download-pill'), null, 'nothing lies over the progress bar');
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'pack-progress.png') });
    await page.waitForSelector('.owl-model [data-do=download]');
    assert.match(await page.$eval('.owl-model', e => e.textContent), /gián đoạn/, 'a lost network is explained');
    assert.equal(await page.$('#owl-download-pill'), null);
    assert.equal(await page.evaluate(() => document.body.innerText.split('gián đoạn').length), 2, 'and said once');
    await page.$eval('.owl-model [data-do=download]', e => e.click());
    await page.evaluate(() => { location.hash = '#words'; });
    await page.waitForFunction(() => /40%/.test(document.querySelector('#owl-download-pill')?.textContent), { timeout: 5000 });
    await page.waitForFunction(() => window.__pack.ready && !document.querySelector('#owl-download-pill'), { timeout: 5000 });
    await page.evaluate(() => { location.hash = '#tutor'; });
    await page.waitForSelector('.owl-home');
    assert.equal(await page.$('.owl-offer'), null, 'once she has it, it is not offered again');
    await page.evaluate(() => { location.hash = '#settings'; });
    await page.waitForSelector('[data-accordion-id=owl] .ui-accordion-trigger');
    await page.$eval('[data-accordion-id=owl] .ui-accordion-trigger', e => e.click());
    await page.waitForSelector('.owl-model [data-do=remove]', { visible: true });
    assert.ok(await fits(), 'the Settings row fits too');
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, 'pack-settings.png') });
    await page.$eval('.owl-model [data-do=remove]', e => e.click());
    assert.ok(await page.evaluate(() => window.__pack.ready), 'one tap does not remove it');
    await page.$eval('.owl-model [data-do=remove]', e => e.click());
    await page.waitForSelector('.owl-model [data-do=download]');
    return page;
  },
  async 'choose a model file, then she answers with it; a broken model does not end the talk'(b, base) {
    const page = await open(b, base, { width: 360, height: 800, phone: true });
    await page.tap('.owl-offer summary');
    await page.waitForSelector('.owl-model [data-do=choose]', { visible: true });
    const bad = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth
      || [...document.querySelectorAll('.owl-model button')].some(e => e.getBoundingClientRect().height < 44));
    assert.equal(bad, false, 'the row fits a 360px phone');
    for (const which of ['e2b', 'e4b']) {
      await page.$eval(`.owl-model [data-model=${which}]`, e => e.click());
      assert.equal(await page.evaluate(() => window.__model.downloaded), which, `${which} can be downloaded`);
    }
    await page.evaluate(() => { window.__model.copyMs = 1500; }); // Long enough to be seen on a busy computer
    await page.$eval('.owl-model [data-do=choose]', e => e.click());
    await page.waitForSelector('.owl-model progress');
    assert.ok(await page.$('.owl-home [data-open=talk]'), 'she keeps working while the file is copied');
    await page.waitForSelector('.owl-home [data-open=desk]', { timeout: 5000 });
    assert.equal(await page.$('.owl-offer'), null);
    await page.tap('.owl-home .owl-tap');
    await page.waitForSelector('.owl-talk');
    assert.equal(await page.evaluate(() => window.__model.asked[0].max_tokens), 1, 'the model loads and reads ahead before the first answer');
    await page.type('.owl-talk-input', 'I cooked dinner');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.owl-talk-line').textContent === 'That sounds lovely. What did you cook?', { timeout: 5000 });
    await until(page, 'idle');
    assert.equal(await page.evaluate(() => window.__model.asked[1].messages.at(-1).content), 'I cooked dinner');
    await page.evaluate(() => { window.AndroidOwlModel.ask = id => setTimeout(() => window.__onOwlModel(id, 'error', 'out of memory'), 50); });
    await page.type('.owl-talk-input', 'I made soup');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /^My head is tired\./.test(document.querySelector('.owl-talk-line').textContent), { timeout: 5000 });
    assert.ok(await page.$('[data-hint]'), 'her own questions take over');
    await page.keyboard.press('Escape');
    await page.$eval('.owl-home [data-open=desk]', e => e.click()); // a toast may lie over it for a few seconds
    await page.waitForSelector('.tutor-form');
    assert.equal(await page.evaluate(() => window.__handleNativeBack()), true);
    await page.waitForSelector('.owl-home');
    return page;
  },
  async 'save talk history, view transcript, resume mid-topic, and delete with 2-tap confirm'(b, base) {
    const page = await open(b, base, { width: 360, height: 800 });
    await until(page, 'idle');
    // Answer 2 steps including a common mistake so the transcript shows <del>/<ins>.
    let before = await line(page);
    await page.type('.owl-talk-input', 'I very like noodles');
    await page.keyboard.press('Enter');
    await settle(page, before);
    before = await line(page);
    await page.tap('[data-hint]');
    await settle(page, before);
    const resumedQuestion = await line(page);
    const expectedStepQuestion = 'What did you learn today?';
    assert.ok(resumedQuestion.endsWith(expectedStepQuestion), `step 3 question expected, got: ${resumedQuestion}`);

    // Open history straight from the 1-on-1 talk bar.
    await page.tap('.owl-talk-bar [data-do=history]');
    await page.waitForSelector('.owl-history-item');
    const meta = await page.$eval('.owl-history-item-meta', e => e.textContent);
    assert.match(meta, /5/); // opening + 2*(learner + owl)
    assert.equal(await page.$eval('.owl-history-item-title', e => e.textContent), 'I very like noodles');

    // Open detail view and verify correction markup is preserved.
    await page.tap('.owl-history-open');
    await page.waitForSelector('.owl-history-detail');
    assert.match(await page.$eval('.owl-history-thread', e => e.innerHTML), /<del>very<\/del>.*<ins>really<\/ins>|<del>very/);

    // Back from detail returns to list, not straight out.
    assert.equal(await page.evaluate(() => window.__handleNativeBack()), true);
    await page.waitForSelector('.owl-history-list');

    // Resume the session and confirm she continues right at step 3 without resetting.
    await page.tap('.owl-history-open');
    await page.waitForSelector('[data-do=resume]');
    await page.tap('[data-do=resume]');
    await page.waitForSelector('.owl-talk');
    assert.equal(await line(page), expectedStepQuestion, 'resumed at the exact next question');
    await page.tap('.owl-talk-bar [data-do=close]');
    await page.waitForSelector('.owl-home [data-do=history]');

    // Open history from Home and delete with 2-tap confirm.
    await page.$eval('.owl-home [data-do=history]', e => e.click());
    await page.waitForSelector('.owl-history-del');
    await page.tap('.owl-history-del');
    assert.ok(await page.$('.owl-history-del.is-armed'), 'first tap arms delete');
    await page.tap('.owl-history-del');
    await page.waitForSelector('.owl-history-empty');
    return page;
  },
  async 'model keeps >7 turns, desk ask sends follow-up context, and talk history jumps to desk'(b, base) {
    const page = await open(b, base, { width: 375, height: 812, phone: true });
    // Activate the fake model directly so we can exercise multi-turn history right away.
    await page.tap('.owl-offer summary');
    await page.$eval('.owl-model [data-do=choose]', e => e.click());
    await page.waitForSelector('.owl-home [data-open=desk]', { timeout: 5000 });

    // Send 5 learner turns in 1-on-1 model talk (10+ total messages > old slice(-7)).
    await page.tap('.owl-home .owl-tap');
    await page.waitForSelector('.owl-talk');
    for (let i = 1; i <= 5; i++) {
      const before = await line(page);
      await page.type('.owl-talk-input', `Message number ${i} about my dog`);
      await page.keyboard.press('Enter');
      await page.waitForFunction(() => document.querySelector('.owl-talk')?.dataset.state !== 'thinking', { timeout: 5000 });
      await wait(700);
      if (i === 1) assert.ok((await line(page)) !== before);
    }
    const lastSent = await page.evaluate(() => window.__model.asked.at(-1).messages.filter(m => m.role !== 'system'));
    assert.ok(lastSent.length >= 9, `expected >7 history turns sent, got ${lastSent.length}`);
    await page.tap('.owl-talk-bar [data-do=close]');
    await page.waitForSelector('.owl-home [data-open=desk]');

    // Open Desk Ask and verify follow-up sends prior Q&A history.
    await page.$eval('.owl-home [data-open=desk]', e => e.click());
    await page.waitForSelector('[data-mode=ask]');
    await page.tap('[data-mode=ask]');
    await page.type('.tutor-input', 'What is a noun?');
    await page.tap('.tutor-send');
    await page.waitForFunction(() => document.querySelectorAll('.tutor-turn.is-owl').length === 1 && document.querySelector('.tutor-send')?.getAttribute('aria-label') === 'Gửi', { timeout: 5000 });
    await page.type('.tutor-input', 'Give me one example');
    await page.tap('.tutor-send');
    await page.waitForFunction(() => document.querySelectorAll('.tutor-turn.is-owl').length === 2 && document.querySelector('.tutor-send')?.getAttribute('aria-label') === 'Gửi', { timeout: 5000 });
    const askSent = await page.evaluate(() => window.__model.asked.at(-1).messages.filter(m => m.role !== 'system'));
    assert.equal(askSent.length, 3, 'ask follow-up sends previous learner + owl + new question');

    // Jump into 1-on-1 talk, open history, and reopen the saved Desk Ask session straight into Desk.
    await page.tap('.tutor-back');
    await page.waitForSelector('.owl-home');
    await page.tap('.owl-home .owl-tap');
    await page.waitForSelector('.owl-talk');
    await page.tap('.owl-talk-bar [data-do=history]');
    await page.waitForSelector('.owl-history-item');
    // Older days start folded; a day opened by hand stays open; the filter keeps one kind of chat.
    await page.tap('.owl-history [data-do=back]');
    await page.waitForFunction(() => !document.querySelector('.owl-history'));
    await page.evaluate(() => {
      const all = JSON.parse(localStorage.getItem('eng_owl_sessions_v1'));
      const old = new Date(2026, 0, 5, 9, 30).getTime();
      all.push({ ...all.find(s => s.kind === 'talk'), id: 'old-talk', title: 'Old talk', startedAt: old, updatedAt: old });
      localStorage.setItem('eng_owl_sessions_v1', JSON.stringify(all));
    });
    await page.tap('.owl-talk-bar [data-do=history]');
    await page.waitForSelector('.day-group');
    const daysOpen = () => page.$$eval('.day-group', els => els.map(el => el.open));
    assert.deepEqual(await daysOpen(), [true, false]);
    assert.match(await page.$eval('.day-group:last-of-type summary', el => el.textContent), /5 tháng 1/);
    await page.tap('.day-group:last-of-type summary');
    assert.deepEqual(await daysOpen(), [true, true]);
    if (process.env.HISTORY_SHOT) await page.screenshot({ path: process.env.HISTORY_SHOT });
    await page.tap('[data-filter=talk]');
    assert.deepEqual(await daysOpen(), [true, true]);
    await page.tap('[data-filter=desk-ask]');
    assert.equal(await page.$$eval('.owl-history-item', els => els.length), 1, 'only the Ask chat is left');
    await page.$$eval('.owl-history-open', els => els.find(el => el.textContent.includes('What is a noun?')).click());
    await page.waitForSelector('[data-do=resume]');
    await page.tap('[data-do=resume]');
    await page.waitForSelector('.tutor-thread');
    assert.equal(await page.$$eval('.tutor-turn.is-learner', els => els.length), 2, 'desk ask thread restored');
    return page;
  },
};
for (const view of [
  { width: 360, height: 800, skin: 'slash', theme: 'light' }, { width: 375, height: 667, skin: 'metro', theme: 'dark' },
  { width: 375, height: 812, skin: 'halo', theme: 'light', locale: 'en' }, { width: 360, height: 420, skin: 'slash', theme: 'dark' },
  { width: 360, height: 800, zoom: 2 }, { width: 360, height: 800, zoom: 2, activity: 'fix' },
  { width: 375, height: 667, skin: 'slash', theme: 'dark', activity: 'fix' }, { width: 360, height: 800, skin: 'metro', theme: 'light', activity: 'ask' },
]) {
  checks[`layout ${view.activity ?? 'talk'} ${view.width}x${view.height} ${view.skin ?? 'halo'} ${view.theme ?? 'dark'}${view.zoom ? ' at 200% text' : ''}`] = async (b, base) => {
    const page = await open(b, base, view);
    await wait(700);
    const bad = await page.evaluate(() => {
      const root = document.querySelector('.owl-talk');
      const out = [];
      if (root.scrollWidth > innerWidth || document.documentElement.scrollWidth > innerWidth) out.push('sideways scroll');
      for (const el of root.querySelectorAll('button, textarea, p')) {
        if (el.offsetParent === null || !el.textContent && el.tagName === 'P') continue;
        const r = el.getBoundingClientRect();
        if (r.left < -0.5 || r.right > innerWidth + 0.5) out.push(`outside: ${el.className || el.textContent}`);
        if (el.tagName !== 'P' && (r.width < 44 || r.height < 44)) out.push(`small: ${el.className || el.textContent} ${r.width}x${r.height}`);
      }
      const dock = root.querySelector('.owl-talk-dock').getBoundingClientRect();
      if (dock.bottom > innerHeight + 0.5) out.push('answer box below the screen');
      const main = root.querySelector('.owl-talk-main').getBoundingClientRect();
      if (!main.width) return out; // nothing to type here
      const top = document.elementFromPoint(main.x + main.width / 2, main.y + main.height / 2);
      if (!top?.closest('.owl-talk-main')) out.push(`answer button covered by ${top?.className}`);
      return out;
    });
    assert.deepEqual(bad, []);
    return page;
  };
}
for (const view of [
  { width: 360, height: 800, skin: 'halo', theme: 'dark', locale: 'vi' },
  { width: 360, height: 800, skin: 'slash', theme: 'light', locale: 'vi' },
  { width: 375, height: 667, skin: 'metro', theme: 'dark', locale: 'en' },
  { width: 360, height: 800, zoom: 2, locale: 'vi' },
]) {
  checks[`history layout ${view.width}x${view.height} ${view.skin ?? 'halo'} ${view.theme ?? 'dark'} ${view.locale}${view.zoom ? ' at 200% text' : ''}`] = async (b, base) => {
    const page = await open(b, base, { ...view, activity: '' });
    await page.evaluate(() => {
      localStorage.setItem('eng_owl_sessions_v1', JSON.stringify([{
        id: 'seed_1', kind: 'talk', mode: 'script', title: 'I very like noodles and rice every single morning',
        topicId: 'day', step: 1, done: false, startedAt: Date.now() - 300000, updatedAt: Date.now() - 60000,
        messages: [
          { who: 'owl', text: 'How was your day?', vi: 'Hôm nay của em thế nào?', at: Date.now() - 300000 },
          { who: 'learner', text: 'I very like noodles', fixed: 'I really like noodles', at: Date.now() - 200000 },
          { who: 'owl', text: 'Yummy! What did you eat today?', vi: 'Ngon ghê! Hôm nay em ăn gì?', at: Date.now() - 100000 },
        ],
      }]));
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('.owl-home [data-do=history]');
    if (view.zoom) {
      await page.evaluate(z => { window.__zoomText = root => {
        const sizes = [...root.querySelectorAll('*')].map(el => [el, parseFloat(getComputedStyle(el).fontSize)]);
        sizes.forEach(([el, px]) => el.style.setProperty('font-size', `${px * z}px`, 'important'));
      }; }, view.zoom);
    }
    await page.$eval('.owl-home [data-do=history]', e => e.click());
    await page.waitForSelector('.owl-history-item');
    if (view.zoom) await page.evaluate(() => window.__zoomText(document.querySelector('.owl-history')));
    const checkBox = async label => {
      const bad = await page.evaluate(() => {
        const root = document.querySelector('.owl-history');
        const out = [];
        if (root.scrollWidth > innerWidth || document.documentElement.scrollWidth > innerWidth) out.push('sideways scroll');
        for (const el of root.querySelectorAll('button')) {
          if (el.offsetParent === null) continue;
          const r = el.getBoundingClientRect();
          if (r.left < -0.5 || r.right > innerWidth + 0.5) out.push(`outside: ${el.className}`);
          if (r.width < 44 || r.height < 44) out.push(`small: ${el.className} ${r.width}x${r.height}`);
        }
        return out;
      });
      assert.deepEqual(bad, [], label);
    };
    await checkBox('list');
    await page.tap('.owl-history-open');
    await page.waitForSelector('.owl-history-detail');
    if (view.zoom) await page.evaluate(() => window.__zoomText(document.querySelector('.owl-history-detail')));
    await checkBox('detail');
    const footer = await page.$eval('.owl-history-footer', e => {
      const r = e.getBoundingClientRect();
      return { bottom: r.bottom, height: r.height };
    });
    assert.ok(footer.height >= 52 && footer.bottom <= view.height + 0.5, 'pinned footer visible');
    return page;
  };
}

(async () => {
  const server = await startStaticServer(path.join(__dirname, '..', 'dist'));
  const browser = await puppeteer.launch({ executablePath: resolveBrowserExecutable(), headless: 'new' });
  const results = await Promise.all(Object.entries(checks).map(async ([name, run]) => {
    const own = { createBrowserContext: () => browser.createBrowserContext(), current: null };
    try {
      const page = await run(own, server.baseUrl);
      assert.deepEqual(page.errors, []);
      return [true, name];
    } catch (e) {
      // What the learner would see at that moment
      const seen = await own.current?.evaluate(() => {
        const talk = document.querySelector('.owl-talk');
        return JSON.stringify({ state: talk?.dataset.state, line: talk?.querySelector('.owl-talk-line').textContent,
          mine: talk?.querySelector('.owl-talk-mine').textContent, typed: talk?.querySelector('textarea').value,
          focus: document.activeElement?.className, visible: document.visibilityState, said: window.__said?.length });
      }).catch(() => '');
      return [false, `${name}\n   ${e.message}\n   ${seen}`];
    }
  }));
  results.forEach(([ok, text]) => console.log(`${ok ? 'PASS' : 'FAIL'} ${text}`));
  await browser.close();
  await server.close();
  process.exit(results.every(r => r[0]) ? 0 : 1);
})();
