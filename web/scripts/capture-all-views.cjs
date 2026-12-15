// web/scripts/capture-all-views.cjs
// Mobile-first whole-app screenshot capture for English Singularity (375x812).
'use strict';

const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const { MAIN_ROUTES, resolveBrowserExecutable } = require('../e2e/routes-manifest.cjs');
const { startStaticServer } = require('../e2e/server.cjs');

const DIST_DIR = path.resolve(__dirname, '../dist');
const OUTPUT_DIR = path.resolve('E:/Eng/screenshots');

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function captureAllViews() {
  const browserPath = resolveBrowserExecutable();
  const srv = await startStaticServer(DIST_DIR);

  console.log('=== SINGULARITY MOBILE VISUAL CAPTURE (375x812) ===');
  console.log(`Browser: ${browserPath}`);
  console.log(`Serving: ${srv.baseUrl}`);
  console.log(`Output:  ${OUTPUT_DIR}\n`);

  const browser = await puppeteer.launch({
    executablePath: browserPath,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });

  const captured = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 375, height: 812, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

    page.on('pageerror', err => console.error(`  [PAGE ERROR] ${err.toString()}`));

    const shot = async (filename, description) => {
      const targetPath = path.join(OUTPUT_DIR, filename);
      await page.screenshot({ path: targetPath, fullPage: false });
      captured.push({ filename, path: targetPath, description });
      console.log(`[CAPTURED] ${filename} — ${description}`);
    };

    // ------------------------------------------------------------------------
    // PART 1: TIER 1 & GOAL-DRIVEN DISCOVERY RECEIPT (FRESH LEARNER)
    // ------------------------------------------------------------------------
    await page.goto(`${srv.baseUrl}index.html#tree`, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem('eng_theme', 'dark');
    });
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForSelector('.ios-welcome-card', { timeout: 6000 }).catch(() => {});
    await sleep(500);
    await shot('00-tier1-today-starter.png', 'Tier 1 Fresh Learner: Today + Me tabs & Starter Card');

    // Trigger Goal-Driven Discovery Receipt after 1st session
    await page.evaluate(() => {
      const stateRaw = localStorage.getItem('eng_singularity_state_v1');
      const st = stateRaw ? JSON.parse(stateRaw) : {};
      st.totalCardsReviewed = 3;
      localStorage.setItem('eng_singularity_state_v1', JSON.stringify(st));
    });
    await page.goto(`${srv.baseUrl}index.html#vocab`, { waitUntil: 'domcontentloaded', timeout: 25000 });
    await page.waitForSelector('.dossier-vocabulary', { timeout: 6000 }).catch(() => {});
    await page.evaluate(() => {
      const app = window.__singularityApp || window.app;
      if (app && typeof app.showCompletionReceipt === 'function') {
        app.showCompletionReceipt('SMART VOCABULARY', { accuracyPct: 90 });
      }
    });
    await sleep(400);
    if (await page.$('.ios-discovery-choice-card')) {
      await shot('00b-tier-discovery-receipt.png', 'Completion Receipt with Goal-Driven 3-Pack Choice');
    }

    // ------------------------------------------------------------------------
    // PART 2: ALL 23 MAIN SINGULARITY ROUTES (FULL MODE UNLOCKED)
    // ------------------------------------------------------------------------
    await page.evaluate(() => {
      localStorage.setItem('eng_theme', 'dark');
      localStorage.setItem('eng_onboarding_completed', 'true');
      localStorage.setItem('eng_placement_done', 'true');
      localStorage.setItem('eng_level', 'B2');
      localStorage.setItem('eng_guide_state_v1', JSON.stringify({
        unlockAll: true,
        seenTips: [],
        celebratedTier: 3,
        acknowledgedUnlocks: [],
        dismissedWelcome: true,
        unlockedPacks: ['words', 'skills', 'labs'],
        completedSessions: 5,
      }));
    });

    for (let i = 0; i < MAIN_ROUTES.length; i++) {
      const route = MAIN_ROUTES[i];
      const idx = String(i + 1).padStart(2, '0');
      const url = `${srv.baseUrl}${route.entry}${route.hash}`;
      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
        await page.waitForSelector(route.readySelector, { timeout: 8000 });
        await sleep(500);
        await shot(`${idx}-${route.id}.png`, `${route.areaId} ${route.hash} (${route.id})`);
      } catch (err) {
        console.warn(`[WARN] Route ${route.hash} failed: ${err.message}`);
      }
    }
  } finally {
    await browser.close();
    await srv.close();
  }

  const indexMd = [
    '# Visual Showcase — English Singularity (Mobile 375x812)',
    '',
    `Captured: ${new Date().toISOString()}`,
    `Total Views Captured: ${captured.length}`,
    '',
    ...captured.map(c => `- [${c.filename}](${c.filename}) — **${c.description}**`),
    '',
  ].join('\n');

  fs.writeFileSync(path.join(OUTPUT_DIR, 'README.md'), indexMd, 'utf8');
  console.log(`\n[COMPLETE] Captured ${captured.length} mobile views into ${OUTPUT_DIR}`);
}

captureAllViews().catch(err => {
  console.error('[ERROR] Screenshot capture failed:', err);
  process.exit(1);
});
