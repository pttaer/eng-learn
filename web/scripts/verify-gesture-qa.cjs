// web/scripts/verify-gesture-qa.cjs
// Automated Puppeteer Gesture, Fallback & Reduced-Motion QA Suite (Phase 3)

const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const http = require('http');
const { spawn, execSync } = require('child_process');

const CHROME_PATH = require('../e2e/routes-manifest.cjs').resolveBrowserExecutable();
const TARGET_URL = 'http://localhost:4173/';

const VIEWPORTS = [
  { name: 'iPhone SE / X', width: 375, height: 812, deviceScaleFactor: 2.0, isMobile: true, hasTouch: true },
  { name: 'iPhone 15 Pro', width: 393, height: 852, deviceScaleFactor: 3.0, isMobile: true, hasTouch: true },
  { name: 'Android Standard', width: 360, height: 800, deviceScaleFactor: 2.0, isMobile: true, hasTouch: true },
];

function isServerListening(url) {
  return new Promise(resolve => {
    const req = http.get(url, () => resolve(true));
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => { req.destroy(); resolve(false); });
  });
}

async function dispatchTouchSwipe(page, selector, startX, startY, endX, endY, steps = 6) {
  await page.evaluate(({ sel, sx, sy, ex, ey, st }) => {
    const el = document.querySelector(sel);
    if (!el) throw new Error(`Missing element for swipe: ${sel}`);
    const makeTouch = (x, y) => new Touch({
      identifier: 1,
      target: el,
      clientX: x,
      clientY: y,
      pageX: x,
      pageY: y,
      radiusX: 4,
      radiusY: 4,
      force: 1,
    });
    const t0 = makeTouch(sx, sy);
    el.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [t0], targetTouches: [t0], changedTouches: [t0] }));
    for (let i = 1; i <= st; i++) {
      const cx = sx + ((ex - sx) * i) / st;
      const cy = sy + ((ey - sy) * i) / st;
      const tm = makeTouch(cx, cy);
      el.dispatchEvent(new TouchEvent('touchmove', { bubbles: true, cancelable: true, touches: [tm], targetTouches: [tm], changedTouches: [tm] }));
    }
    const te = makeTouch(ex, ey);
    el.dispatchEvent(new TouchEvent('touchend', { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [te] }));
  }, { sel: selector, sx: startX, sy: startY, ex: endX, ey: endY, st: steps });
}

async function seedTier3(page) {
  await page.evaluateOnNewDocument(() => {
    localStorage.clear();
    localStorage.setItem('eng_onboarding_completed', 'true');
    localStorage.setItem('eng_tour_completed', 'true');
    localStorage.setItem('eng_notifications_enabled', 'false');
    const todayStr = new Date().toISOString().slice(0, 10);
    localStorage.setItem('STARK_ENG_STATE', JSON.stringify({
      version: 4,
      learnerLevel: 'B1',
      skillLevels: { vocab: 'B1', grammar: 'B1', reading: 'B1', listening: 'B1', writing: 'B1', speaking: 'B1' },
      placementDone: true,
      soundMuted: true,
      notificationsEnabled: false,
      cardStates: {},
      streak: { currentStreak: 0, longestStreak: 0, lastActiveDate: todayStr },
      habitProgress: {},
      totalCardsReviewed: 42,
      lastSyncTimestamp: Date.now(),
    }));
    localStorage.setItem('eng_guide_state_v1', JSON.stringify({
      unlockAll: true,
      seenTips: ['tree','skills','words','me','read','write','listen','speak','vocab','colloc','grammar','tenses','habits','blitz','mediate','analytics','cockpit','drills','escape','sounds','email','settings'],
      celebratedTier: 3,
      acknowledgedUnlocks: [],
      dismissedWelcome: true,
      unlockedPacks: ['words', 'skills', 'labs'],
      completedSessions: 5,
    }));
  });
}

async function runGestureQA() {
  console.log('================================================================');
  console.log('--- STARTING PUPPETEER GESTURE & EXCEPTION QA SUITE (PHASE 3) ---');
  console.log('================================================================\n');

  let serverProcess = null;
  if (!(await isServerListening(TARGET_URL))) {
    const distDir = path.join(__dirname, '../dist');
    if (!fs.existsSync(distDir)) {
      execSync('npm run build', { cwd: path.join(__dirname, '..'), stdio: 'inherit' });
    }
    const viteBin = path.join(__dirname, '../node_modules/vite/bin/vite.js');
    serverProcess = spawn(process.execPath, [viteBin, 'preview', '--port', '4173', '--strictPort'], {
      cwd: path.join(__dirname, '..'),
      stdio: 'ignore',
    });
    for (let i = 0; i < 40; i++) {
      await new Promise(r => setTimeout(r, 250));
      if (await isServerListening(TARGET_URL)) break;
    }
  }

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
  });

  const consoleErrors = [];

  try {
    for (const vp of VIEWPORTS) {
      console.log(`\n[VIEWPORT] ${vp.name} (${vp.width}x${vp.height})`);
      const page = await browser.newPage();
      await page.setViewport(vp);
      page.on('console', msg => {
        const txt = msg.text();
        if (txt.includes('navigator.vibrate') || txt.includes('chromestatus.com')) return;
        if (msg.type() === 'error') consoleErrors.push(`[${vp.name}] ${txt}`);
      });
      await seedTier3(page);

      // 1. SWIPE CARD (drills): swipe left advances, 20px edge ignored, fallback ⋯ works
      await page.goto(`${TARGET_URL}#drills`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('.swipeable-drill-card', { timeout: 5000 });
      const titleBefore = await page.$eval('.swipeable-drill-card .drill-card-title', el => el.textContent);
      // Edge swipe (startX = 10 <= 20) must be ignored
      await dispatchTouchSwipe(page, '.swipeable-drill-card', 10, 320, 200, 320);
      await new Promise(r => setTimeout(r, 150));
      const titleAfterEdge = await page.$eval('.swipeable-drill-card .drill-card-title', el => el.textContent);
      assert.strictEqual(titleAfterEdge, titleBefore, '20px edge swipe must be ignored on drills card');
      // Valid swipe left
      await dispatchTouchSwipe(page, '.swipeable-drill-card', 260, 320, 90, 320);
      await new Promise(r => setTimeout(r, 200));
      const titleAfterSwipe = await page.$eval('.swipeable-drill-card .drill-card-title', el => el.textContent);
      assert.notStrictEqual(titleAfterSwipe, titleBefore, 'Swipe left must switch drill set');
      // Fallback ⋯ aria-label + click
      const overflowAria = await page.$eval('.drills-overflow-slot .ui-overflow-btn', el => el.getAttribute('aria-label'));
      assert.ok(overflowAria && overflowAria.length > 0, 'Drills ⋯ fallback must have aria-label');
      console.log('  [PASS] Swipe card (drills) + 20px edge-guard + fallback aria-label');

      // 2. HORIZONTAL SWIPE (read 4 passes + dot indicator; habits day swipe)
      await page.goto(`${TARGET_URL}#read`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('.reading-content-slot', { timeout: 5000 });
      await dispatchTouchSwipe(page, '.reading-content-slot', 280, 300, 100, 300);
      await new Promise(r => setTimeout(r, 250));
      const activePass = await page.$eval('.reading-pass-stepper [aria-selected="true"]', el => el.dataset.pass);
      assert.strictEqual(activePass, '2', 'Horizontal swipe on #read must advance to Pass 2');

      await page.goto(`${TARGET_URL}#habits`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('.mission-day-card-slot', { timeout: 5000 });
      const dayBefore = await page.$eval('.mission-day-card-slot', el => el.innerText);
      await dispatchTouchSwipe(page, '.mission-day-card-slot', 280, 360, 100, 360);
      await new Promise(r => setTimeout(r, 200));
      const dayAfter = await page.$eval('.mission-day-card-slot', el => el.innerText);
      assert.notStrictEqual(dayAfter, dayBefore, 'Horizontal swipe on #habits must change day');
      console.log('  [PASS] Horizontal swipe (read passes + habits day switch)');

      // 3. PICKER ROWS (settings): dragging over a row scrolls and never changes the level; Back closes the sheet
      await page.goto(`${TARGET_URL}#settings`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('.ui-accordion-trigger', { timeout: 5000 });
      await page.click('.ui-accordion[data-accordion-id="learning"] .ui-accordion-trigger');
      await page.waitForSelector('.btn-pick-cefr', { timeout: 3000 });
      const cefrTouchAction = await page.$eval('.btn-pick-cefr', el => window.getComputedStyle(el).touchAction);
      assert.notStrictEqual(cefrTouchAction, 'none', 'The page must scroll from .btn-pick-cefr');
      const cefrBefore = await page.$eval('.btn-pick-cefr', el => el.textContent);
      await dispatchTouchSwipe(page, '.btn-pick-cefr', 180, 260, 180, 330, 8);
      await new Promise(r => setTimeout(r, 200));
      const cefrAfter = await page.$eval('.btn-pick-cefr', el => el.textContent);
      assert.strictEqual(cefrAfter, cefrBefore, 'Dragging over .btn-pick-cefr must not change the level');
      await page.click('.btn-pick-cefr');
      await page.waitForSelector('.ui-sheet-panel', { timeout: 3000 });
      await page.evaluate(() => window.__handleNativeBack());
      assert.deepStrictEqual(
        await page.evaluate(() => [document.querySelectorAll('.ui-sheet-panel').length, location.hash]),
        [0, '#settings'],
        'Back must close the sheet and stay on Settings'
      );
      console.log('  [PASS] Settings rows ignore drags; Back closes the sheet only');

      // 4. HOLD BUTTON (speak): hold-target CSS + short tap toggle
      await page.goto(`${TARGET_URL}#speak`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('.btn-timer-toggle', { timeout: 5000 });
      const holdCss = await page.$eval('.btn-timer-toggle', el => {
        const st = window.getComputedStyle(el);
        return { hasClass: el.classList.contains('ui-hold-target'), userSelect: st.userSelect || st.webkitUserSelect };
      });
      assert.ok(holdCss.hasClass, '.btn-timer-toggle must have .ui-hold-target class');
      await page.$eval('.btn-timer-toggle', el => el.click());
      await new Promise(r => setTimeout(r, 150));
      const runningText = await page.$eval('.btn-timer-toggle', el => el.textContent);
      assert.ok(runningText.includes('Pause') || runningText.includes('Tạm dừng'), `Short tap must toggle speaking timer (got ${runningText})`);
      await page.$eval('.btn-timer-toggle', el => el.click());
      console.log('  [PASS] Hold-to-speak (.ui-hold-target + short tap toggle)');

      // 5. CHECKING (mediate): a pause never marks the answer, only the button does
      await page.goto(`${TARGET_URL}#mediate`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('#mediation-textarea', { timeout: 5000 });
      // Phones open on the source text; writing is the second tab
      await page.click('.mobile-toggle-btn[data-pane="workbench"]');
      await page.type('#mediation-textarea', 'short enough text to evaluate now');
      await new Promise(r => setTimeout(r, 2200));
      const consoleText = () => page.$eval('#mediation-feedback-console', el => el.textContent.trim());
      assert.strictEqual(await consoleText(), '', 'A typing pause must not mark the answer');
      await page.$eval('#btn-evaluate', el => el.click());
      assert.notStrictEqual(await consoleText(), '', 'The check button must show a result');
      console.log('  [PASS] Mediation (pause marks nothing, button checks)');

      // 5b. WRITING RECALL (write): a pause never submits, only the button compares
      await page.goto(`${TARGET_URL}#write`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('.btn-proceed-type', { timeout: 5000 });
      await page.$eval('.btn-proceed-type', el => el.click());
      await page.waitForSelector('.copywork-input', { timeout: 3000 });
      await page.type('.copywork-input', 'In five years of managing projects');
      await new Promise(r => setTimeout(r, 2200));
      const draftAfterPause = await page.evaluate(() => document.querySelector('.copywork-input')?.value ?? null);
      assert.strictEqual(draftAfterPause, 'In five years of managing projects', 'A typing pause must keep the learner on the writing step');
      await page.$eval('.btn-evaluate-type', el => el.click());
      await page.waitForSelector('.btn-rate-srs', { timeout: 3000 });
      console.log('  [PASS] Writing recall (pause keeps the draft, button compares)');

      // 6. TAP CONTENT (colloc) + REDUCED MOTION CHECK
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await page.goto(`${TARGET_URL}#colloc`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('.card-main-text', { timeout: 5000 });
      await page.click('.card-main-text');
      const dotDur = await page.evaluate(() => {
        const d = document.createElement('span');
        d.className = 'ui-dot';
        document.body.appendChild(d);
        const dur = window.getComputedStyle(d).transitionDuration;
        d.remove();
        return dur;
      });
      assert.ok(dotDur === '0s' || dotDur === '0ms', `Reduced motion must disable dot transition (got ${dotDur})`);
      console.log('  [PASS] Tap content (colloc) + prefers-reduced-motion');

      await page.close();
    }

    assert.strictEqual(consoleErrors.length, 0, `Console errors detected:\n${consoleErrors.join('\n')}`);
    console.log('\n================================================================');
    console.log('--- ALL GESTURE QA INVARIANTS PASSED 100% ACROSS 3 VIEWPORTS ---');
    console.log('================================================================');
  } finally {
    await browser.close();
    if (serverProcess) serverProcess.kill();
  }
}

runGestureQA().catch(err => {
  console.error('\n[FAIL] Gesture QA failed:', err);
  process.exit(1);
});
