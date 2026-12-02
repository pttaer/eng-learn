'use strict';

const {
  VIEWPORTS,
  MAIN_ROUTES,
  IELTS_ROUTES,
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
  const mobileIeltsPage = await createConfiguredPage(browser, { viewport: mobileVp, theme: 'dark', locale: 'en' });
  const desktopIeltsPage = await createConfiguredPage(browser, { viewport: desktopVp, theme: 'dark', locale: 'en' });

  try {
    // FA-01: Main Shell, HUD, Bottom Nav & Compass
    if (!filter || 'FA-01'.toLowerCase().includes(filter)) {
      await navigateToRoute(mobileMainPage, baseUrl, 'index.html', '#tree', { readySelector: '.hud-header' });
      const mShell = await mobileMainPage.evaluate(() => {
        const hdr = document.querySelector('.hud-header');
        const visBtns = Array.from(document.querySelectorAll('.hud-actions button')).filter((b) => getComputedStyle(b).display !== 'none').length;
        const bnav = document.querySelector('.hud-bottom-nav');
        const bnavVis = Boolean(bnav && getComputedStyle(bnav).display !== 'none');
        const bnavTabs = document.querySelectorAll('.hud-bottom-nav .bnav-btn').length;
        const compass = document.querySelector('.corner-compass, #compass-mount > *');
        const compassHidden = !compass || getComputedStyle(compass).display === 'none';
        const bnavZ = bnav ? (parseInt(getComputedStyle(bnav).zIndex, 10) || 0) : 0;
        return { hdrVis: Boolean(hdr), visBtns, bnavVis, bnavTabs, compassHidden, bnavZ };
      });
      await navigateToRoute(desktopMainPage, baseUrl, 'index.html', '#vocab', { readySelector: '.dossier-vocabulary' });
      const dShell = await desktopMainPage.evaluate(() => {
        const bnav = document.querySelector('.hud-bottom-nav');
        const bnavHidden = !bnav || getComputedStyle(bnav).display === 'none';
        const compass = document.querySelector('.corner-compass, #compass-mount > *');
        const compassVis = Boolean(compass && getComputedStyle(compass).display !== 'none');
        return { bnavHidden, compassVis };
      });
      results.push(makeResult('FA-01', 'main-shell-chrome', [
        { name: 'hud-header-visible', ok: mShell.hdrVis, detail: `header=${mShell.hdrVis}` },
        { name: 'mobile-header-compact-actions', ok: mShell.visBtns <= 4, detail: `visibleActionButtons=${mShell.visBtns}` },
        { name: 'mobile-bottom-nav-5-tabs', ok: mShell.bnavVis && mShell.bnavTabs >= 5, detail: `visible=${mShell.bnavVis}, tabs=${mShell.bnavTabs}` },
        { name: 'compass-hidden-mobile-visible-desktop', ok: mShell.compassHidden && dShell.compassVis, detail: `mobileHidden=${mShell.compassHidden}, desktopVis=${dShell.compassVis}` },
        { name: 'bottom-nav-hidden-desktop', ok: dShell.bnavHidden, detail: `desktopNavHidden=${dShell.bnavHidden}` },
        { name: 'bottom-nav-z-scale', ok: mShell.bnavZ <= 400, detail: `zIndex=${mShell.bnavZ} (expected <=400)` },
      ]));
    }

    // FA-02: Main Overlays smoke check (Action Sheet + Floating Note)
    if (!filter || 'FA-02'.toLowerCase().includes(filter)) {
      await navigateToRoute(mobileMainPage, baseUrl, 'index.html', '#tree', { readySelector: '.hud-header' });
      const sheetCheck = await mobileMainPage.evaluate(() => {
        const trigger = document.querySelector('.btn-mobile-menu-drawer, .bnav-me');
        if (trigger) trigger.click();
        const sheet = document.querySelector('#mobile-action-sheet, .mobile-action-sheet');
        const close = document.querySelector('.sheet-btn-close');
        const hasSheet = Boolean(sheet);
        const hasClose = Boolean(close);
        if (close) close.click();
        const bubble = document.querySelector('#floating-note-bubble');
        const bubbleText = bubble ? bubble.textContent || '' : '';
        return { hasSheet, hasClose, hasBubble: Boolean(bubble), bubbleHasSparkle: /✨/.test(bubbleText) };
      });
      const scan = await runCoreDomScan(mobileMainPage, { viewport: mobileVp, theme: 'dark', locale: 'en' });
      const s = summarizeProbeChecks(scan, { id: 'overlays' }, mobileMainPage.__e2eErrors);
      results.push(makeResult('FA-02', 'main-overlays-smoke', [
        s.errors,
        { name: 'action-sheet-opens-and-closes', ok: sheetCheck.hasSheet && sheetCheck.hasClose, detail: `sheet=${sheetCheck.hasSheet}, close=${sheetCheck.hasClose}` },
        { name: 'floating-note-bubble-present', ok: sheetCheck.hasBubble, detail: `hasBubble=${sheetCheck.hasBubble}` },
        { name: 'no-sparkle-ornaments', ok: !sheetCheck.bubbleHasSparkle, detail: `sparkle=${sheetCheck.bubbleHasSparkle}` },
        s.zScale,
        s.telemetryAndOrnaments,
      ]));
    }

    // FA-11: IELTS Shell, Theme Parity & Mobile Nav
    if (!filter || 'FA-11'.toLowerCase().includes(filter)) {
      await navigateToRoute(mobileIeltsPage, baseUrl, 'ielts.html', '#home', { readySelector: '#ie-header' });
      const ieShell = await mobileIeltsPage.evaluate(() => {
        const hdr = document.querySelector('#ie-header');
        const nav = document.querySelector('.ie-nav');
        const bnav = document.querySelector('.ie-bottom-nav');
        const bnavVis = Boolean(bnav && getComputedStyle(bnav).display !== 'none');
        const bnavTabs = document.querySelectorAll('.ie-bottom-nav .ie-bnav-btn').length;
        const navZ = bnav ? (parseInt(getComputedStyle(bnav).zIndex, 10) || 0) : 0;
        const langPill = document.querySelector('.ie-lang-pill');
        const langRect = langPill ? langPill.getBoundingClientRect() : { width: 0, height: 0 };
        return {
          hdrVis: Boolean(hdr),
          navVis: Boolean(nav),
          bnavVis,
          bnavTabs,
          navZ,
          langSize: `${Math.round(langRect.width)}x${Math.round(langRect.height)}`,
          langOk: langRect.width >= 43.9 && langRect.height >= 43.9,
        };
      });
      results.push(makeResult('FA-11', 'ielts-shell-chrome', [
        { name: 'ie-header-and-nav-present', ok: ieShell.hdrVis && ieShell.navVis, detail: `hdr=${ieShell.hdrVis}, nav=${ieShell.navVis}` },
        { name: 'ie-bottom-nav-5-tabs', ok: ieShell.bnavVis && ieShell.bnavTabs >= 5, detail: `vis=${ieShell.bnavVis}, tabs=${ieShell.bnavTabs}` },
        { name: 'ie-bottom-nav-z-scale', ok: ieShell.navZ <= 400, detail: `zIndex=${ieShell.navZ} (expected <=400)` },
        { name: 'ie-lang-pill-touch-44px', ok: ieShell.langOk, detail: `size=${ieShell.langSize}` },
        { name: 'ie-zero-runtime-errors', ok: mobileIeltsPage.__e2eErrors.consoleErrors.length === 0 && mobileIeltsPage.__e2eErrors.pageErrors.length === 0, detail: `${mobileIeltsPage.__e2eErrors.consoleErrors.length} errors` },
        { name: 'ie-route-count-15', ok: IELTS_ROUTES.length === 15, detail: `IELTS_ROUTES=${IELTS_ROUTES.length}` },
      ]));
    }

    // All 17 Main Routes + All 15 IELTS Routes (6 checks per route on mobile 375x812 + desktop overflow check)
    const allRoutes = [...MAIN_ROUTES, ...IELTS_ROUTES];
    for (const route of allRoutes) {
      if (filter && !route.id.toLowerCase().includes(filter) && !route.areaId.toLowerCase().includes(filter)) {
        continue;
      }
      if (process.env.E2E_TRACE === '1') console.log(`[T1] ${route.entry}${route.hash}...`);
      const mPage = route.entry === 'index.html' ? mobileMainPage : mobileIeltsPage;
      const dPage = route.entry === 'index.html' ? desktopMainPage : desktopIeltsPage;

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

      // Extra critical check on IELTS #mock: ExamCockpit CSS parity
      if (route.entry === 'ielts.html' && route.id === 'mock') {
        if (process.env.E2E_TRACE === '1') console.log('[T1] #mock clicking launch...');
        await mPage.evaluate(() => {
          const btn = document.querySelector('.btn-launch-cockpit-mock');
          if (btn) btn.click();
        });
        await new Promise((r) => setTimeout(r, 350));
        if (process.env.E2E_TRACE === '1') console.log('[T1] #mock evaluating cockpit...');
        const cockpitCheck = await mPage.evaluate(() => {
          const shell = document.querySelector('.cd-cockpit-shell');
          if (!shell) return { mounted: false, styled: false, detail: '.cd-cockpit-shell missing after launch' };
          const tabBar = document.querySelector('.cd-mobile-tab-bar');
          const tabDisp = tabBar ? getComputedStyle(tabBar).display : 'none';
          const shellCs = getComputedStyle(shell);
          const styled = tabDisp === 'flex' || tabDisp === 'grid' || shellCs.display === 'flex' || shellCs.display === 'grid';
          return { mounted: true, styled, detail: `tabBar=${tabDisp}, shellDisp=${shellCs.display}` };
        });
        routeChecks.push({ name: 'ielts-mock-cockpit-css-styled', ok: cockpitCheck.mounted && cockpitCheck.styled, detail: cockpitCheck.detail });
      }

      results.push(makeResult(route.areaId, `${route.entry}${route.hash}`, routeChecks));
    }
  } finally {
    await Promise.allSettled([
      mobileMainPage.close(),
      desktopMainPage.close(),
      mobileIeltsPage.close(),
      desktopIeltsPage.close(),
    ]);
  }

  const passed = results.filter((r) => r.passed).length;
  const totalChecks = results.reduce((acc, r) => acc + r.checks.length, 0);
  const passedChecks = results.reduce((acc, r) => acc + r.checks.filter((c) => c.ok).length, 0);
  return {
    tier: 1,
    name: 'Tier 1 — Full Feature & Route Coverage (32 Routes + 3 Shells)',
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
