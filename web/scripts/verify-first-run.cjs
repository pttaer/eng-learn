/**
 * Opens the built app on a blank phone, the way a stranger would, and checks that they reach the first
 * question fast, meet nothing above their level and see no invented numbers.
 * FIRST_RUN_DIST tests a build folder other than web/dist; FIRST_RUN_SHOTS saves a picture of every screen.
 */
const assert = require('assert');
const path = require('path');
const puppeteer = require('puppeteer-core');
const { resolveBrowserExecutable } = require('../e2e/routes-manifest.cjs');
const { startStaticServer } = require('../e2e/server.cjs');

const DIST = path.resolve(process.env.FIRST_RUN_DIST || path.join(__dirname, '../dist'));
const SHOTS = process.env.FIRST_RUN_SHOTS;
const wait = ms => new Promise(r => setTimeout(r, ms));
const VIETNAMESE = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;

async function newcomer(browser, base, cfg) {
  const { level, goal, lang, width, height, theme, text = 100 } = cfg;
  const name = `${level}-${goal}-${lang}-${width}-${theme}-${text}`;
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((language, th, size) => {
    Object.defineProperty(navigator, 'language', { get: () => language });
    Object.defineProperty(navigator, 'languages', { get: () => [language] });
    window.__micAsked = false;
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => { window.__micAsked = true; return Promise.reject(new Error('no mic')); };
    if (th === 'light' && !localStorage.getItem('eng_theme')) localStorage.setItem('eng_theme', 'light');
    if (size !== 100) document.addEventListener('DOMContentLoaded', () => { document.head.insertAdjacentHTML('beforeend', `<style>html, body { -webkit-text-size-adjust: ${size}% !important; }</style>`); });
  }, lang, theme, text);

  let n = 0;
  const look = async label => {
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}-${String(n++).padStart(2, '0')}-${label}.png` });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert(over <= 0, `${name} ${label}: ${over}px too wide`);
    const small = await page.evaluate(() => [...document.querySelectorAll('.first-run button, .tip-screen button')]
      .map(b => [b.className, Math.round(b.getBoundingClientRect().height)]).filter(([, h]) => h > 0 && h < 44));
    assert.deepStrictEqual(small, [], `${name} ${label}: buttons under 44px`);
  };
  let taps = 0;
  const tap = async selector => { taps++; await page.$eval(selector, el => el.click()); await wait(350); };
  const go = async hash => { await page.evaluate(h => { location.hash = h; }, hash); await wait(1100); };
  const body = () => page.evaluate(() => document.body.innerText);

  // 1. Two questions, in the language of the phone, with nothing chosen for the learner
  await page.goto(base, { waitUntil: 'load' });
  await page.waitForSelector('.first-run-option[data-level]', { timeout: 40000 });
  await wait(500);
  const first = await page.$eval('.first-run h1', el => el.textContent);
  assert.strictEqual(VIETNAMESE.test(first), lang.startsWith('vi'), `${name}: first words are "${first}"`);
  assert.strictEqual(await page.$('.first-run-option[aria-pressed="true"]'), null, `${name}: an answer is chosen in advance`);
  await look('level');
  await tap(`.first-run-option[data-level="${level}"]`);
  await look('goal');
  await tap(`.first-run-option[data-goal="${goal}"]`);
  await look('goal-chosen');
  await tap('.onboard-finish-btn');

  // 2. Straight into the first lesson
  await page.waitForSelector('.starter-lesson [data-do="pick"]', { timeout: 4000 });
  assert(taps <= 3, `${name}: ${taps} taps before the first question`);
  assert.strictEqual(await page.$('.starter-lesson :is(input, textarea, [role="timer"], .timer-display-text)'), null, `${name}: the first lesson has typing or a timer`);
  // Closed in the middle, on a muted phone: the lesson comes back, and a listening question can be read
  await tap('.starter-lesson [data-do="pick"]');
  await tap('.starter-lesson [data-do="next"]');
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.starter-lesson [data-do="pick"]', { timeout: 40000 });
  await wait(500);
  if (await page.$('.starter-lesson [data-do="play"]')) {
    await tap('.starter-lesson [data-do="text"]');
    assert((await page.$eval('.starter-heard', el => el.textContent)).length > 5, `${name}: a muted learner cannot read the question`);
    await look('muted');
  }
  for (let i = 0; i < 5; i++) {
    if (i < 2) await look(`question-${i + 1}`);
    await tap('.starter-lesson [data-do="pick"]');
    const said = await page.$eval('.starter-feedback', el => el.innerText.trim());
    assert(said.split('\n').filter(Boolean).length >= 2, `${name}: question ${i + 1} explains nothing`);
    if (i < 2) await look(`answer-${i + 1}`);
    await tap('.starter-lesson [data-do="next"]');
  }
  await page.waitForSelector('.tip-screen', { timeout: 4000 });
  await wait(700);
  await look('result');
  assert.strictEqual(await page.evaluate(() => window.__micAsked), false, `${name}: asked for the microphone`);
  await tap('.tip-screen .ios-hub-help-ok');
  await wait(900);

  // 3. Today
  assert.strictEqual(await page.$('.tip-screen, .first-run, .tour-overlay.is-active'), null, `${name}: something else opens over Today`);
  await look('today');
  const ring = await page.$eval('.today-ring strong', el => el.textContent).catch(() => null);
  assert.notStrictEqual(ring, '0', `${name}: Today opens on a big 0`);
  assert(await page.$('.bnav-tutor'), `${name}: Miss Owl is not there on the first day`);
  const beginner = level === 'A1' || level === 'A2';
  if (goal === 'speaking') {
    await tap('.btn-continue-workout');
    const next = await page.evaluate(() => location.hash);
    assert.strictEqual(next, beginner ? '#sounds' : '#speak', `${name}: first daily task`);
  }

  // 4. Honest numbers before any lesson
  await go('#analytics');
  await page.evaluate(() => document.querySelector('.tip-screen .ios-hub-help-ok')?.click());
  await wait(400);
  await look('analytics');
  const percents = (await page.$eval('.radar-card', el => el.innerText)).match(/[1-9]\d*\s?%/g);
  assert.strictEqual(percents, null, `${name}: numbers before any lesson: ${percents}`);
  await go('#me');
  await look('me');
  assert(!/(^|\D)0\s?d\b/.test(await body()), `${name}: shows "0d"`);
  await go('#settings');
  await look('settings');
  assert.match(await body(), /10 (min|phút)/, `${name}: daily minutes do not follow the light pace`);

  // 5. Later lessons stay near the level, once everything is unlocked
  await page.evaluate(() => {
    const guide = JSON.parse(localStorage.getItem('eng_guide_state_v1') || '{}');
    localStorage.setItem('eng_guide_state_v1', JSON.stringify({ ...guide, unlockAll: true }));
  });
  await page.goto(`${base}#skills`, { waitUntil: 'load' });
  await page.reload({ waitUntil: 'load' });
  await wait(1200);
  assert.strictEqual(Boolean(await page.$('[data-row-id="escape"]')), !beginner, `${name}: word-for-word lab in Skills`);
  for (const route of ['mediate', 'tenses', 'speak']) {
    await page.goto(`${base}?open=${route}#${route}`, { waitUntil: 'load' });
    await wait(1300);
    assert.strictEqual(await page.evaluate(() => location.hash), `#${route}`, `${name}: ${route} does not open`);
    await page.evaluate(() => document.querySelector('.tip-screen .ios-hub-help-ok')?.click());
    await wait(500);
    await look(route);
    if (route === 'mediate' && beginner) {
      const levels = (await page.$eval('.mediation-dossier-shell', el => `${el.innerText} ${el.querySelector('[data-level]').dataset.level}`)).match(/\b[ABC][12]\b/g) || [];
      assert.deepStrictEqual(levels.filter(l => /B|C/.test(l)), [], `${name}: a beginner is shown ${levels}`);
    }
    if (route === 'speak') {
      const drills = require('../src/assets/data/drills.json').speaking;
      const prompt = await page.$eval('.dossier-speaking .card-main-text', el => el.textContent.trim());
      assert.strictEqual(drills.find(d => d.prompt === prompt)?.cefrLevel, level, `${name}: speaking opens on "${prompt}"`);
      assert.strictEqual(await page.$('.speaking-waveform-canvas, .timer-display-text'), null, `${name}: speaking opens with a timer or a graph`);
      const covered = await page.evaluate(() => {
        const start = document.querySelector('.speaking-front .btn-timer-toggle');
        start.scrollIntoView({ block: 'center' });
        const r = start.getBoundingClientRect();
        return !start.contains(document.elementFromPoint(r.left + r.width / 2, r.bottom - 4));
      });
      assert.strictEqual(covered, false, `${name}: Start is covered`);
      // The microphone is refused in this check, so nothing may be measured
      await tap('.speaking-front .btn-timer-toggle');
      await wait(1300);
      await tap('.btn-take-complete');
      await page.waitForSelector('.post-take-strip', { timeout: 5000 });
      await look('no-microphone');
      assert.strictEqual(await page.$('.post-take-metrics, .btn-play-take'), null, `${name}: results without a recording`);
      assert(await page.$('.speaking-no-voice'), `${name}: does not say the microphone is off`);
    }
  }
  assert.deepStrictEqual(errors, [], `${name}: page errors`);
  await context.close();
  console.log(`  ok ${name} (${taps} taps in all)`);
}

(async () => {
  const srv = await startStaticServer(DIST);
  const browser = await puppeteer.launch({ executablePath: resolveBrowserExecutable(), headless: 'new', args: ['--no-sandbox', '--mute-audio'] });
  const failed = [];
  const people = [
    { level: 'A1', goal: 'speaking', lang: 'vi-VN', width: 360, height: 800, theme: 'dark' },
    { level: 'B1', goal: 'listening', lang: 'vi-VN', width: 375, height: 667, theme: 'light' },
    { level: 'C1', goal: 'vocab', lang: 'en-US', width: 375, height: 667, theme: 'dark' },
    { level: 'A1', goal: 'listening', lang: 'vi-VN', width: 360, height: 800, theme: 'light', text: 200 },
  ];
  try {
    await Promise.all(people.map(p => newcomer(browser, srv.baseUrl, p).catch(e => { console.log(`  FAIL ${e.message}`); failed.push(e.message); })));
  } finally {
    await browser.close();
    srv.close?.();
  }
  if (failed.length) { console.error('verify-first-run: FAIL\n  ' + `${failed.length} of ${people.length} newcomers`); process.exit(1); }
  console.log('verify-first-run: OK');
  process.exit(0);
})().catch(e => { console.error('verify-first-run: FAIL\n  ' + e.message); process.exit(1); });
