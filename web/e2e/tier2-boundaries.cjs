'use strict';

const {
  VIEWPORTS,
  MAIN_ROUTES,
  IELTS_ROUTES,
} = require('./routes-manifest.cjs');
const {
  createConfiguredPage,
  navigateToRoute,
} = require('./browser-pool.cjs');
const {
  runCoreDomScan,
  checkDockClearance,
  summarizeProbeChecks,
} = require('./dom-probes.cjs');

// Representative route per Feature Area (16 areas) for deep multi-viewport boundary matrix
const AREA_REPRESENTATIVES = [
  { areaId: 'FA-01', entry: 'index.html', hash: '#tree', readySelector: '.hud-header' },
  { areaId: 'FA-02', entry: 'index.html', hash: '#settings', readySelector: '.settings-dossier' },
  { areaId: 'FA-03', entry: 'index.html', hash: '#tree', readySelector: '.skill-tree-view, .skill-tree-shell' },
  { areaId: 'FA-04', entry: 'index.html', hash: '#read', readySelector: '.dossier-reading' },
  { areaId: 'FA-05', entry: 'index.html', hash: '#write', readySelector: '.dossier-writing' },
  { areaId: 'FA-06', entry: 'index.html', hash: '#speak', readySelector: '.dossier-speaking' },
  { areaId: 'FA-07', entry: 'index.html', hash: '#tenses', readySelector: '.dossier-tenses' },
  { areaId: 'FA-08', entry: 'index.html', hash: '#drills', readySelector: '.drills-dossier' },
  { areaId: 'FA-09', entry: 'index.html', hash: '#cockpit', readySelector: '.cd-cockpit-shell' },
  { areaId: 'FA-10', entry: 'index.html', hash: '#settings', readySelector: '.settings-dossier' },
  { areaId: 'FA-11', entry: 'ielts.html', hash: '#home', readySelector: '#ie-header' },
  { areaId: 'FA-12', entry: 'ielts.html', hash: '#path', readySelector: '.ie-path-card, .ie-path-steps' },
  { areaId: 'FA-13', entry: 'ielts.html', hash: '#reading-drills', readySelector: '.ie-drill-tab, .ie-title' },
  { areaId: 'FA-14', entry: 'ielts.html', hash: '#listening-traps', readySelector: '.ie-traps-tracker, .ie-traps-stage' },
  { areaId: 'FA-15', entry: 'ielts.html', hash: '#writing-studio', readySelector: '.ie-formula-tabs, .ie-tab' },
  { areaId: 'FA-16', entry: 'ielts.html', hash: '#vocab', readySelector: '.ie-vocab-controls, .ie-vstage' },
];

async function runTier2(ctx) {
  const { baseUrl, browser, filter } = ctx;
  const results = [];

  const mobileSweepVps = [VIEWPORTS[0], VIEWPORTS[1], VIEWPORTS[2], VIEWPORTS[3], VIEWPORTS[4]]; // 360, 375x667, 375x812, 393x852, 768
  const desktopSweepVps = [VIEWPORTS[5], VIEWPORTS[6], VIEWPORTS[7]]; // 1280, 1440, 1920

  // 1. All 16 Feature Areas x 11 Boundary Checks on iPhone 6 (375x667) + Reduced Motion + 200% Zoom (640x400 CSS viewport)
  const iphone6Page = await createConfiguredPage(browser, { viewport: VIEWPORTS[1], theme: 'dark', locale: 'en', reducedMotion: true });
  const zoom200Page = await createConfiguredPage(browser, {
    viewport: { width: 640, height: 400, deviceScaleFactor: 2, isMobile: false, hasTouch: false },
    theme: 'dark',
    locale: 'en',
  });

  try {
    for (const rep of AREA_REPRESENTATIVES) {
      if (filter && !rep.areaId.toLowerCase().includes(filter) && !rep.hash.toLowerCase().includes(filter)) {
        continue;
      }

      await navigateToRoute(iphone6Page, baseUrl, rep.entry, rep.hash, { readySelector: rep.readySelector });
      const scan = await runCoreDomScan(iphone6Page, { viewport: VIEWPORTS[1], theme: 'dark', locale: 'en', reducedMotion: true });
      const dock = await checkDockClearance(iphone6Page);
      const s = summarizeProbeChecks(scan, rep, iphone6Page.__e2eErrors);

      // 200% browser zoom on 1280x800 screen => 640x400 effective CSS viewport
      await navigateToRoute(zoom200Page, baseUrl, rep.entry, rep.hash, { readySelector: rep.readySelector });
      const zoomCheck = await zoom200Page.evaluate(() => {
        const sw = document.documentElement.scrollWidth;
        const vw = window.innerWidth;
        return { ok: sw <= vw + 2, detail: `200% zoom (640px) scrollWidth=${sw}/${vw}` };
      });

      const checks = [
        s.overflow,
        s.touchTargets,
        s.inputZoom,
        { name: 'iphone6-375x667-dock-clearance-16px', ok: dock.ok, detail: dock.detail },
        s.fontFloor,
        s.btnTokens,
        s.doubleBorders,
        s.zScale,
        s.containAndTables,
        s.motion,
        { name: 'desktop-200pct-zoom-no-overflow', ok: zoomCheck.ok, detail: zoomCheck.detail },
      ];

      results.push({
        areaId: rep.areaId,
        target: `${rep.entry}${rep.hash}@375x667+200%zoom`,
        passed: checks.every((c) => c.ok),
        checks,
      });
    }

    // 2. Full 8-Viewport Matrix Sweep (360, 375x667, 375x812, 393, 768, 1280, 1440, 1920) on critical hubs + 768px breakpoint check
    const matrixTargets = [
      { areaId: 'FA-03', entry: 'index.html', hash: '#tree', readySelector: '.skill-tree-view, .skill-tree-shell' },
      { areaId: 'FA-07', entry: 'index.html', hash: '#vocab', readySelector: '.dossier-vocabulary' },
      { areaId: 'FA-09', entry: 'index.html', hash: '#cockpit', readySelector: '.cd-cockpit-shell' },
      { areaId: 'FA-12', entry: 'ielts.html', hash: '#home', readySelector: '.ie-title' },
      { areaId: 'FA-15', entry: 'ielts.html', hash: '#writing-studio', readySelector: '.ie-formula-tabs' },
    ];

    for (const vp of [...mobileSweepVps, ...desktopSweepVps]) {
      const vpPage = await createConfiguredPage(browser, { viewport: vp, theme: 'dark', locale: 'en' });
      try {
        for (const t of matrixTargets) {
          if (filter && !t.areaId.toLowerCase().includes(filter) && !vp.id.toLowerCase().includes(filter)) {
            continue;
          }
          await navigateToRoute(vpPage, baseUrl, t.entry, t.hash, { readySelector: t.readySelector });
          const scan = await runCoreDomScan(vpPage, { viewport: vp, theme: 'dark', locale: 'en' });
          const s = summarizeProbeChecks(scan, t, vpPage.__e2eErrors);

          const checks = [s.overflow, s.touchTargets, s.fontFloor, s.errors];
          if (t.hash !== '#cockpit') {
            const expectedNavVis = vp.width <= 768;
            checks.push({
              name: '768px-breakpoint-nav-switch',
              ok: scan.navVisible === expectedNavVis,
              detail: `width=${vp.width}, navVisible=${scan.navVisible} (expected=${expectedNavVis})`,
            });
          }
          results.push({
            areaId: t.areaId,
            target: `${t.entry}${t.hash}@${vp.id}`,
            passed: checks.every((c) => c.ok),
            checks,
          });
        }
      } finally {
        await vpPage.close();
      }
    }
  } finally {
    await Promise.allSettled([iphone6Page.close(), zoom200Page.close()]);
  }

  const passed = results.filter((r) => r.passed).length;
  const totalChecks = results.reduce((acc, r) => acc + r.checks.length, 0);
  const passedChecks = results.reduce((acc, r) => acc + r.checks.filter((c) => c.ok).length, 0);
  return {
    tier: 2,
    name: 'Tier 2 — Boundary & Corner Cases (16 Areas x 8 Viewports + 200% Zoom + Reduced Motion)',
    totalTargets: results.length,
    passedTargets: passed,
    failedTargets: results.length - passed,
    totalChecks,
    passedChecks,
    failedChecks: totalChecks - passedChecks,
    results,
  };
}

module.exports = { runTier2 };
