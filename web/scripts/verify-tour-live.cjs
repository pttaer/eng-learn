/**
 * Opens the built app as a real learner and checks that the guided tour can be seen and followed:
 * every step points at a tab that is on screen, sharp and not covered by the card.
 * Set TOUR_DIST to test a build folder other than web/dist.
 */
const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');

const DIST = path.resolve(process.env.TOUR_DIST || path.join(__dirname, '../dist'));
const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(p => p && fs.existsSync(p));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ogg': 'audio/ogg' };
const wait = ms => new Promise(r => setTimeout(r, ms));

const server = http.createServer((req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(DIST, name === '/' ? 'index.html' : name);
  if (!file.startsWith(DIST) || !fs.existsSync(file)) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

const readStep = page => page.evaluate(() => {
  const box = el => { const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  const tour = window.SpotlightTour;
  const step = tour.getSteps()[tour.getCurrentStepIndex()];
  const target = [...document.querySelectorAll(step.target)].find(el => el.getClientRects().length > 0);
  const overlay = document.getElementById('tourOverlay');
  const buttons = [...overlay.querySelectorAll('button')].filter(b => b.offsetParent || b.getClientRects().length);
  return {
    id: step.id,
    text: document.getElementById('tourTitle').textContent + ' ' + document.getElementById('tourDesc').textContent,
    count: document.getElementById('tourStepCount').textContent,
    target: target && box(target),
    spot: box(document.getElementById('tourSpotlight')),
    card: box(document.getElementById('tourCard')),
    blur: getComputedStyle(overlay).backdropFilter,
    prevShown: document.getElementById('tourPrevBtn').getClientRects().length > 0,
    small: buttons.filter(b => b.getBoundingClientRect().height < 44).map(b => b.id),
    w: innerWidth, h: innerHeight,
  };
});

async function followTour(page, expected, shot) {
  const seen = [];
  for (let i = 0; i < expected.length; i++) {
    await wait(700);
    const s = await readStep(page);
    const at = `step ${i + 1} (${s.id}, ${s.w}x${s.h})`;
    seen.push(s.id);
    assert(s.target, `${at}: nothing to point at`);
    assert(s.target.t >= 0 && s.target.b <= s.h && s.target.l >= 0 && s.target.r <= s.w, `${at}: tab is off screen`);
    assert(s.spot.l <= s.target.l + 6 && s.spot.r >= s.target.r - 6 && s.spot.t <= s.target.t && s.spot.b >= s.target.b - 6, `${at}: spotlight misses the tab ${JSON.stringify(s)}`);
    assert(s.card.b <= s.target.t || s.card.t >= s.target.b, `${at}: card covers the tab`);
    assert(s.card.l >= 0 && s.card.r <= s.w && s.card.t >= 0 && s.card.b <= s.h, `${at}: card is cut off`);
    assert.strictEqual(s.blur, 'none', `${at}: the page behind is blurred`);
    assert.strictEqual(s.prevShown, i > 0, `${at}: Previous button`);
    assert.deepStrictEqual(s.small, [], `${at}: buttons under 44px`);
    assert.strictEqual(s.count, `${i + 1} / ${expected.length}`, at);
    assert(!/IELTS|Phòng thi|Exam/i.test(s.text), `${at}: mentions the archived exam area`);
    if (process.env.TOUR_SHOTS) await page.screenshot({ path: `${process.env.TOUR_SHOTS}/${shot}-${i + 1}.png` });

    // The tab itself must look exactly as it does without the tour
    const m = 4;
    const clip = { x: s.target.l + m, y: s.target.t + m, width: s.target.r - s.target.l - 2 * m, height: s.target.b - s.target.t - 2 * m };
    const during = await page.screenshot({ clip, encoding: 'base64' });
    await page.evaluate(() => { document.getElementById('tourOverlay').style.display = 'none'; });
    const without = await page.screenshot({ clip, encoding: 'base64' });
    await page.evaluate(() => { document.getElementById('tourOverlay').style.display = ''; });
    assert.strictEqual(during, without, `${at}: the tab is dimmed or blurred`);

    await page.click('#tourNextBtn');
  }
  assert.deepStrictEqual(seen, expected);
  await wait(200);
  assert.strictEqual(await page.evaluate(() => window.SpotlightTour.isOpen()), false, 'tour closes after the last step');
}

async function newLearner(browser, { width, height, locale, theme, ai }) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.evaluateOnNewDocument((l, th, model) => {
    try {
      if (!localStorage.getItem('eng_locale')) { localStorage.setItem('eng_locale', l); localStorage.setItem('eng_theme', th); }
      if (model) localStorage.setItem('eng_ai_server', 'http://127.0.0.1:9');
    } catch { }
  }, locale, theme, ai);
  await page.goto(page.base = `http://localhost:${server.address().port}/`, { waitUntil: 'load' });
  // Two questions, then the five of the first lesson
  await page.waitForSelector('.first-run-option[data-level]', { timeout: 15000 });
  const path = ['.first-run-option[data-level="A2"]', '.first-run-option[data-goal="vocab"]', '.onboard-finish-btn'];
  for (let i = 0; i < 5; i++) path.push('.starter-lesson [data-do="pick"]', '.starter-lesson [data-do="next"]');
  for (const selector of path) {
    await page.waitForSelector(selector, { timeout: 4000 });
    await page.$eval(selector, el => el.click());
    await wait(350);
  }
  return { page, errors, context };
}

const offer = page => page.waitForSelector('.tip-screen', { timeout: 4000 }).then(() => true, () => false);

async function check(browser, cfg) {
  const name = `${cfg.locale}-${cfg.theme}-${cfg.width}`;
  const { page, errors, context } = await newLearner(browser, cfg);
  const owl = ['tutor'];

  assert(await offer(page), `${name}: tour is offered after the first lesson`);
  if (process.env.TOUR_SHOTS) { await wait(400); await page.screenshot({ path: `${process.env.TOUR_SHOTS}/${name}-offer.png` }); }

  if (cfg.decline) {
    await page.evaluate(() => document.querySelector('.tip-screen .ios-hub-help-ok').click());
    await wait(600);
    assert.strictEqual(await page.evaluate(() => window.SpotlightTour.isOpen()), false, `${name}: going on to learn does not start the tour`);
  } else {
    await page.evaluate(() => document.querySelector('.tip-screen .tip-later').click());
    // A new learner has only Today and Me, and Miss Owl when there is an AI model; the other tabs open later
    await followTour(page, ['today', ...owl, 'me'], `${name}-new`);
  }

  await page.reload({ waitUntil: 'load' });
  await wait(1800);
  assert.strictEqual(await page.$('.tip-screen'), null, `${name}: the offer comes back after a restart`);

  await page.evaluate(() => {
    const guide = JSON.parse(localStorage.getItem('eng_guide_state_v1') || '{}');
    localStorage.setItem('eng_guide_state_v1', JSON.stringify({ ...guide, unlockAll: true }));
  });
  await page.goto(page.base + '#settings', { waitUntil: 'load' });
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('.btn-rerun-tour', { timeout: 10000 });
  await page.evaluate(() => document.querySelector('.btn-rerun-tour').click());
  await followTour(page, ['today', 'skills', ...owl, 'words', 'me'], `${name}-all`);

  assert.deepStrictEqual(errors, [], `${name}: page errors`);
  await context.close();
  console.log(`  ok ${name}`);
}

(async () => {
  assert(CHROME, 'Chrome or Edge is needed (set CHROME_PATH)');
  assert(fs.existsSync(path.join(DIST, 'index.html')), `No build in ${DIST}: run npm run build first`);
  await new Promise(r => server.listen(0, r));
  const puppeteer = await import('puppeteer-core');
  const browser = await (puppeteer.default || puppeteer).launch({ executablePath: CHROME, headless: 'new' });
  try {
    await Promise.all([
      { width: 360, height: 800, locale: 'vi', theme: 'dark' },
      { width: 375, height: 667, locale: 'vi', theme: 'light', decline: true },
      { width: 375, height: 812, locale: 'en', theme: 'light', ai: true },
    ].map(cfg => check(browser, cfg)));
  } finally {
    await browser.close();
    server.close();
  }
  console.log('verify-tour-live: OK');
})().catch(e => { console.error('verify-tour-live: FAIL\n  ' + e.message); process.exit(1); });
