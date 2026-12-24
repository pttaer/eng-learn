'use strict';

const {
  VIEWPORTS,
  MAIN_ROUTES,
  FEATURE_AREAS,
} = require('./routes-manifest.cjs');
const {
  createConfiguredPage,
  navigateToRoute,
} = require('./browser-pool.cjs');
const {
  runCoreDomScan,
  summarizeProbeChecks,
} = require('./dom-probes.cjs');

function makeResult(areaId, target, checks) {
  return {
    areaId,
    target,
    passed: checks.every((c) => c.ok),
    checks,
  };
}

async function runTier1(ctx) {
  const { baseUrl, browser, filter } = ctx;
  const mobileVp = VIEWPORTS[2]; // 375x812
  const desktopVp = VIEWPORTS[5]; // 1280x800
  const results = [];

  const mobileMainPage = await createConfiguredPage(browser, { viewport: mobileVp, theme: 'dark', locale: 'en' });
  const desktopMainPage = await createConfiguredPage(browser, { viewport: desktopVp, theme: 'dark', locale: 'en' });

  try {
    // FA-01: Main Shell, HUD & 4-Tab iOS Bottom/Desktop Nav
    if (!filter || 'FA-01'.toLowerCase().includes(filter)) {
      await navigateToRoute(mobileMainPage, baseUrl, 'index.html', '#tree', { readySelector: '.hud-header' });
      const mShell = await mobileMainPage.evaluate(() => {
        const hdr = document.querySelector('.hud-header');
        const visBtns = Array.from(document.querySelectorAll('.hud-actions button')).filter((b) => getComputedStyle(b).display !== 'none').length;
        const bnav = document.querySelector('.hud-bottom-nav');
        const bnavVis = Boolean(bnav && getComputedStyle(bnav).display !== 'none');
        const bnavTabs = document.querySelectorAll('.hud-bottom-nav .bnav-btn').length;
        const dnav = document.querySelector('.hud-desktop-nav');
        const dnavHidden = !dnav || getComputedStyle(dnav).display === 'none';
        const bnavZ = bnav ? (parseInt(getComputedStyle(bnav).zIndex, 10) || 0) : 0;
        return { hdrVis: Boolean(hdr), visBtns, bnavVis, bnavTabs, dnavHidden, bnavZ };
      });
      await navigateToRoute(desktopMainPage, baseUrl, 'index.html', '#vocab', { readySelector: '.dossier-vocabulary' });
      const dShell = await desktopMainPage.evaluate(() => {
        const bnav = document.querySelector('.hud-bottom-nav');
        const bnavHidden = !bnav || getComputedStyle(bnav).display === 'none';
        const dnav = document.querySelector('.hud-desktop-nav');
        const dnavTabs = document.querySelectorAll('.hud-desktop-nav .hud-nav-tab').length;
        const dnavVis = Boolean(dnav && getComputedStyle(dnav).display !== 'none');
        return { bnavHidden, dnavVis, dnavTabs };
      });
      results.push(makeResult('FA-01', 'main-shell-chrome', [
        { name: 'hud-header-visible', ok: mShell.hdrVis, detail: `header=${mShell.hdrVis}` },
        { name: 'mobile-header-compact-actions', ok: mShell.visBtns <= 2, detail: `visibleActionButtons=${mShell.visBtns}` },
        { name: 'mobile-bottom-nav-4-tabs', ok: mShell.bnavVis && mShell.bnavTabs === 4, detail: `visible=${mShell.bnavVis}, tabs=${mShell.bnavTabs}` },
        { name: 'desktop-4-tab-nav-visible', ok: mShell.dnavHidden && dShell.dnavVis && dShell.dnavTabs === 4, detail: `mobileHidden=${mShell.dnavHidden}, desktopVis=${dShell.dnavVis}, desktopTabs=${dShell.dnavTabs}` },
        { name: 'bottom-nav-hidden-desktop', ok: dShell.bnavHidden, detail: `desktopNavHidden=${dShell.bnavHidden}` },
        { name: 'bottom-nav-z-scale', ok: mShell.bnavZ <= 400, detail: `zIndex=${mShell.bnavZ} (expected <=400)` },
      ]));
    }

    // FA-02: Main Overlays & iOS Hub-to-Push Back Bar smoke check
    if (!filter || 'FA-02'.toLowerCase().includes(filter)) {
      await mobileMainPage.bringToFront();
      await navigateToRoute(mobileMainPage, baseUrl, 'index.html', '#skills', { readySelector: '.ios-hub-shell' });
      await mobileMainPage.evaluate(() => document.querySelector('.ios-grouped-row[data-row-id="read"]')?.click());
      await mobileMainPage.waitForSelector('.ios-back-bar .ios-back-btn', { timeout: 3000 });
      const backBarPresent = await mobileMainPage.evaluate(() => Boolean(document.querySelector('.ios-back-bar .ios-back-btn')));
      await mobileMainPage.evaluate(() => document.querySelector('.ios-back-bar .ios-back-btn')?.click());
      await mobileMainPage.waitForSelector('.ios-hub-shell', { timeout: 3000 });
      const bubbleCheck = await mobileMainPage.evaluate(() => {
        const bubble = document.querySelector('#floating-note-bubble');
        const bubbleText = bubble ? bubble.textContent || '' : '';
        return { hasBubble: Boolean(bubble), bubbleHasSparkle: /✨/.test(bubbleText), hubRestored: Boolean(document.querySelector('.ios-hub-shell')) };
      });
      const scan = await runCoreDomScan(mobileMainPage, { viewport: mobileVp, theme: 'dark', locale: 'en' });
      const s = summarizeProbeChecks(scan, { id: 'overlays' }, mobileMainPage.__e2eErrors);
      results.push(makeResult('FA-02', 'main-overlays-and-hubs-smoke', [
        s.errors,
        { name: 'ios-hub-push-and-back', ok: backBarPresent && bubbleCheck.hubRestored, detail: `backBar=${backBarPresent}, hubRestored=${bubbleCheck.hubRestored}` },
        { name: 'floating-note-bubble-present', ok: bubbleCheck.hasBubble, detail: `hasBubble=${bubbleCheck.hasBubble}` },
        { name: 'no-sparkle-ornaments', ok: !bubbleCheck.bubbleHasSparkle, detail: `sparkle=${bubbleCheck.bubbleHasSparkle}` },
        s.zScale,
        s.telemetryAndOrnaments,
      ]));
    }

    // All main routes (6 checks per route on mobile 375x812 + desktop overflow check)
    for (const route of MAIN_ROUTES) {
      if (filter && !route.id.toLowerCase().includes(filter) && !route.areaId.toLowerCase().includes(filter)) {
        continue;
      }
      if (process.env.E2E_TRACE === '1') console.log(`[T1] ${route.entry}${route.hash}...`);
      const mPage = mobileMainPage;
      const dPage = desktopMainPage;

      await navigateToRoute(mPage, baseUrl, route.entry, route.hash, { readySelector: route.readySelector });
      const mScan = await runCoreDomScan(mPage, { viewport: mobileVp, theme: 'dark', locale: 'en' });
      const mChecks = summarizeProbeChecks(mScan, route, mPage.__e2eErrors);

      await navigateToRoute(dPage, baseUrl, route.entry, route.hash, { readySelector: route.readySelector });
      const dOverflow = await dPage.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        vw: window.innerWidth,
      }));

      const routeChecks = [
        mChecks.errors,
        mChecks.landmarks,
        {
          name: 'route-ready-selector',
          ok: await mPage.evaluate((sel) => Boolean(document.querySelector(sel)), route.readySelector),
          detail: `selector=${route.readySelector}`,
        },
        {
          name: 'zero-horizontal-overflow-mobile-desktop',
          ok: mChecks.overflow.ok && dOverflow.sw <= dOverflow.vw + 1,
          detail: `mobile=${mScan.scrollWidth}/${mScan.vw}, desktop=${dOverflow.sw}/${dOverflow.vw}`,
        },
        mChecks.telemetryAndOrnaments,
        mChecks.containAndTables,
      ];

      results.push(makeResult(route.areaId, `${route.entry}${route.hash}`, routeChecks));
    }
  } finally {
    await Promise.allSettled([
      mobileMainPage.close(),
      desktopMainPage.close(),
    ]);
  }

  const passed = results.filter((r) => r.passed).length;
  const totalChecks = results.reduce((acc, r) => acc + r.checks.length, 0);
  const passedChecks = results.reduce((acc, r) => acc + r.checks.filter((c) => c.ok).length, 0);
  return {
    tier: 1,
    name: 'Tier 1 — Full Feature & Route Coverage (All Main Routes + Shell)',
    areasCovered: FEATURE_AREAS.length,
    totalTargets: results.length,
    passedTargets: passed,
    failedTargets: results.length - passed,
    totalChecks,
    passedChecks,
    failedChecks: totalChecks - passedChecks,
    results,
  };
}

module.exports = { runTier1 };
