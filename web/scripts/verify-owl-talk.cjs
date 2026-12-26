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
  return Object.fromEntries([...talkLines(), ...practiceLines()].flatMap(x => [
    [hashAudioText(`owl-en: ${x.en}`), x.en], [hashAudioText(`owl-vi: ${x.vi}`), x.vi]]));
})();

/** Her clips, the phone's voice and the microphone, faked: each line "plays" for 300 ms, and tests decide what is heard. */
function fakeSpeech(mic, clips) {
  window.__said = [];
  HTMLMediaElement.prototype.play = function () {
    const text = clips[this.src.split('/').pop().split('.')[0]];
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
  const m = window.__model = { name: '', importing: -1, asked: [], warmed: 0 };
  const send = (...a) => window.__onOwlModel(...a);
  window.AndroidOwlModel = {
    status: () => JSON.stringify({ supported: true, name: m.name, bytes: 2620370976, importing: m.importing }),
    choose() {
      m.importing = 40; send('import', 'progress', '40');
      setTimeout(() => { m.importing = -1; m.name = 'gemma-4-E2B-it-qat-UD-Q4_K_XL.gguf'; send('import', 'done', ''); }, 500);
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

async function open(browser, base, { width = 375, height = 812, skin = 'halo', theme = 'dark', locale = 'vi', route = 'tutor', mic = true, zoom = 1, phone = false, tier = 3, activity = 'talk' } = {}) {
  const page = await (await browser.createBrowserContext()).newPage();
  page.errors = [];
  browser.current = page;
  page.on('pageerror', e => page.errors.push(e.message));
  await page.setViewport({ width, height, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument(fakeSpeech, mic, clips);
  if (phone) await page.evaluateOnNewDocument(fakePhoneModel);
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
    for (const [tier, tabs, want] of [[1, 3, ['talk']], [2, 4, ['talk', 'fix', 'ask']]]) {
      const page = await open(b, base, { tier, activity: '' });
      assert.deepEqual(await offers(page), want, `tier ${tier}`);
      assert.equal((await page.$$('.hud-bottom-nav button')).length, tabs, `tier ${tier}: tabs`);
      assert.equal(await page.$('.owl-offer'), null, `tier ${tier}: no talk about AI files yet`);
      assert.equal(await page.$('.owl-home :is(input, textarea)'), null, 'no box she cannot answer');
      assert.deepEqual(page.errors, []);
    }
    const page = await open(b, base, { phone: true });
    assert.deepEqual(await offers(page), ['talk', 'fix', 'ask']);
    assert.ok(await page.$('.owl-offer'), 'the AI file is offered to a regular learner whose phone can run it');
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
  async 'choose a model file, then she answers with it; a broken model does not end the talk'(b, base) {
    const page = await open(b, base, { width: 360, height: 800, phone: true });
    await page.tap('.owl-offer summary');
    await page.waitForSelector('.owl-model [data-do=choose]', { visible: true });
    const bad = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth
      || [...document.querySelectorAll('.owl-model button')].some(e => e.getBoundingClientRect().height < 44));
    assert.equal(bad, false, 'the row fits a 360px phone');
    await page.$eval('.owl-model [data-do=choose]', e => e.click());
    await page.waitForSelector('.owl-model progress');
    assert.ok(await page.$('.owl-home [data-open=talk]'), 'she keeps working while the file is copied');
    await page.waitForSelector('.owl-home [data-open=desk]', { timeout: 5000 });
    assert.equal(await page.$('.owl-offer'), null);
    await page.tap('.owl-home .owl-tap');
    await page.waitForSelector('.owl-talk');
    assert.ok(await page.evaluate(() => window.__model.warmed) > 0, 'the model loads before the first answer');
    await page.type('.owl-talk-input', 'I cooked dinner');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.owl-talk-line').textContent === 'That sounds lovely. What did you cook?', { timeout: 5000 });
    await until(page, 'idle');
    assert.equal(await page.evaluate(() => window.__model.asked[0].messages.at(-1).content), 'I cooked dinner');
    await page.evaluate(() => { window.AndroidOwlModel.ask = id => setTimeout(() => window.__onOwlModel(id, 'error', 'out of memory'), 50); });
    await page.type('.owl-talk-input', 'I made soup');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /^My head is tired\./.test(document.querySelector('.owl-talk-line').textContent), { timeout: 5000 });
    assert.ok(await page.$('[data-hint]'), 'her own questions take over');
    await page.keyboard.press('Escape');
    await page.tap('.owl-home [data-open=desk]');
    await page.waitForSelector('.tutor-form');
    assert.equal(await page.evaluate(() => window.__handleNativeBack()), true);
    await page.waitForSelector('.owl-home');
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
