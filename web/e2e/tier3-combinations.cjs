'use strict';

const { VIEWPORTS, BANNED_PATTERNS } = require('./routes-manifest.cjs');
const { createConfiguredPage, navigateToRoute } = require('./browser-pool.cjs');
const {
  runCoreDomScan,
  inspectModalLayer,
  inspectKeyboardFocus,
  summarizeProbeChecks,
} = require('./dom-probes.cjs');

async function triggerAndCheckOverlay(page, { name, areaId, entry, hash, theme, locale, viewport, triggerFn, modalSelector, closeSelector, testEscape, isFloatingWidget }) {
  await navigateToRoute(page, page.__e2eBaseUrl, entry, hash, { cleanReload: true });
  await triggerFn(page);
  await new Promise((r) => setTimeout(r, 350));

  const isTouch = Boolean(viewport.hasTouch || viewport.width <= 768);
  const modalAudit = await inspectModalLayer(page, { locale, theme, modalSelector, isTouch, isFloatingWidget });
  const focusCheck = await inspectKeyboardFocus(page, 3);

  let escapeClosed = true;
  if (testEscape) {
    await page.keyboard.press('Escape');
    await new Promise((r) => setTimeout(r, 250));
    const stillOpen = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const cs = getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0;
    }, modalSelector);
    escapeClosed = !stillOpen;
    if (stillOpen && closeSelector) {
      await page.click(closeSelector).catch(() => {});
    }
  } else if (closeSelector) {
    await page.click(closeSelector).catch(() => {});
  }

  const checks = [
    ...modalAudit.checks,
    { name: 'keyboard-tab-focus-visible', ok: focusCheck.ok, detail: focusCheck.detail },
  ];
  if (testEscape) {
    checks.push({ name: 'escape-dismisses-overlay', ok: escapeClosed, detail: `escapeClosed=${escapeClosed}` });
  }

  return {
    areaId,
    target: `${name} (${theme}+${locale}@${viewport.id})`,
    passed: checks.every((c) => c.ok),
    checks,
  };
}

async function runTier3(ctx) {
  const { baseUrl, browser, filter } = ctx;
  const mobileVp = VIEWPORTS[2]; // 375x812
  const desktopVp = VIEWPORTS[5]; // 1280x800
  const results = [];

  // C01-C04: Main App #settings across Theme (dark/light) x Locale (en/vi)
  const mainMatrix = [
    { id: 'C01', theme: 'dark', locale: 'en', vp: desktopVp },
    { id: 'C02', theme: 'light', locale: 'en', vp: desktopVp },
    { id: 'C03', theme: 'dark', locale: 'vi', vp: mobileVp },
    { id: 'C04', theme: 'light', locale: 'vi', vp: mobileVp },
  ];

  for (const cfg of mainMatrix) {
    if (filter && !cfg.id.toLowerCase().includes(filter) && !'settings'.includes(filter)) continue;
    const page = await createConfiguredPage(browser, { viewport: cfg.vp, theme: cfg.theme, locale: cfg.locale });
    try {
      await navigateToRoute(page, baseUrl, 'index.html', '#settings', { readySelector: '.settings-dossier' });
      const scan = await runCoreDomScan(page, { viewport: cfg.vp, theme: cfg.theme, locale: cfg.locale });
      const s = summarizeProbeChecks(scan, { id: 'settings' }, page.__e2eErrors);
      const themeMatch = scan.actualTheme === cfg.theme;
      const lumOk = cfg.theme === 'light' ? scan.bgLuminance > 0.6 : scan.bgLuminance < 0.25;
      const langLeak = cfg.locale === 'en' ? scan.bodyText.match(BANNED_PATTERNS.viLeaksInEn) : scan.bodyText.match(BANNED_PATTERNS.enLeaksInViChrome);
      const focus = await inspectKeyboardFocus(page, 4);
      const checks = [
        s.errors,
        { name: 'theme-parity-and-luminance', ok: themeMatch && lumOk, detail: `dataset=${scan.actualTheme}/${cfg.theme}, lum=${scan.bgLuminance.toFixed(2)}` },
        s.contrast,
        { name: 'locale-parity-no-leaks', ok: !langLeak, detail: langLeak ? `Leak: ${langLeak[0]}` : `Clean (${cfg.locale})` },
        { name: 'keyboard-tab-focus-visible', ok: focus.ok, detail: focus.detail },
        s.fontFloor,
      ];
      results.push({ areaId: 'FA-10', target: `${cfg.id}: Main #settings (${cfg.theme}+${cfg.locale})`, passed: checks.every((c) => c.ok), checks });
    } finally {
      await page.close();
    }
  }

  // C05-C08: IELTS #home across Theme (dark/light) x Locale (en/vi)
  const ieltsMatrix = [
    { id: 'C05', theme: 'dark', locale: 'en', vp: desktopVp },
    { id: 'C06', theme: 'light', locale: 'en', vp: desktopVp },
    { id: 'C07', theme: 'dark', locale: 'vi', vp: mobileVp },
    { id: 'C08', theme: 'light', locale: 'vi', vp: mobileVp },
  ];

  for (const cfg of ieltsMatrix) {
    if (filter && !cfg.id.toLowerCase().includes(filter) && !'ielts'.includes(filter)) continue;
    const page = await createConfiguredPage(browser, { viewport: cfg.vp, theme: cfg.theme, locale: cfg.locale });
    try {
      await navigateToRoute(page, baseUrl, 'ielts.html', '#home', { readySelector: '.ie-title' });
      const scan = await runCoreDomScan(page, { viewport: cfg.vp, theme: cfg.theme, locale: cfg.locale });
      const s = summarizeProbeChecks(scan, { id: 'ielts-home' }, page.__e2eErrors);
      const themeMatch = scan.actualTheme === cfg.theme;
      const lumOk = cfg.theme === 'light' ? scan.bgLuminance > 0.6 : scan.bgLuminance < 0.25;
      const langLeak = cfg.locale === 'en' ? scan.bodyText.match(BANNED_PATTERNS.viLeaksInEn) : scan.bodyText.match(BANNED_PATTERNS.enLeaksInViChrome);
      const checks = [
        s.errors,
        { name: 'ielts-theme-parity-and-luminance', ok: themeMatch && lumOk, detail: `dataset=${scan.actualTheme}/${cfg.theme}, lum=${scan.bgLuminance.toFixed(2)}` },
        s.contrast,
        { name: 'ielts-locale-parity', ok: !langLeak, detail: langLeak ? `Leak: ${langLeak[0]}` : `Clean (${cfg.locale})` },
        s.doubleBorders,
        s.touchTargets,
      ];
      results.push({ areaId: 'FA-11', target: `${cfg.id}: IELTS #home (${cfg.theme}+${cfg.locale})`, passed: checks.every((c) => c.ok), checks });
    } finally {
      await page.close();
    }
  }

  // C09-C20: Pairwise Overlays / Modals / Drawers x Theme x Locale x Keyboard
  const overlayCases = [
    {
      id: 'C09', name: 'Settings Modal', areaId: 'FA-02', entry: 'index.html', hash: '#tree',
      theme: 'light', locale: 'en', viewport: desktopVp,
      triggerFn: (p) => p.evaluate(() => { window.HeaderHUD?.openSettingsModal?.(); }),
      modalSelector: '#settings-modal, #settings-dialog, .settings-modal-card', closeSelector: '.btn-modal-close', testEscape: true,
    },
    {
      id: 'C10', name: 'Settings Modal', areaId: 'FA-02', entry: 'index.html', hash: '#tree',
      theme: 'dark', locale: 'vi', viewport: mobileVp,
      triggerFn: (p) => p.evaluate(() => { window.HeaderHUD?.openSettingsModal?.(); }),
      modalSelector: '#settings-modal, #settings-dialog, .settings-modal-card', closeSelector: '.btn-modal-close', testEscape: true,
    },
    {
      id: 'C11', name: 'Lexicon Drawer', areaId: 'FA-02', entry: 'index.html', hash: '#vocab',
      theme: 'dark', locale: 'en', viewport: desktopVp,
      triggerFn: (p) => p.evaluate(() => { window.LexiconDrawer?.open?.('serendipity'); }),
      modalSelector: '#lexicon-drawer', closeSelector: '#lexicon-drawer-close', testEscape: true,
    },
    {
      id: 'C12', name: 'Lexicon Drawer', areaId: 'FA-02', entry: 'index.html', hash: '#vocab',
      theme: 'light', locale: 'vi', viewport: mobileVp,
      triggerFn: (p) => p.evaluate(() => { window.LexiconDrawer?.open?.('ephemeral'); }),
      modalSelector: '#lexicon-drawer', closeSelector: '#lexicon-drawer-close', testEscape: true,
    },
    {
      id: 'C13', name: 'Floating Note', areaId: 'FA-02', entry: 'index.html', hash: '#tree',
      theme: 'dark', locale: 'en', viewport: desktopVp, isFloatingWidget: true,
      triggerFn: (p) => p.click('#floating-note-bubble').catch(() => {}),
      modalSelector: '#floating-note-window', closeSelector: '#fn-btn-minimize', testEscape: false,
    },
    {
      id: 'C14', name: 'Floating Note', areaId: 'FA-02', entry: 'index.html', hash: '#tree',
      theme: 'light', locale: 'vi', viewport: mobileVp, isFloatingWidget: true,
      triggerFn: (p) => p.click('#floating-note-bubble').catch(() => {}),
      modalSelector: '#floating-note-window', closeSelector: '#fn-btn-minimize', testEscape: false,
    },
    {
      id: 'C15', name: 'Mistake Vault', areaId: 'FA-02', entry: 'index.html', hash: '#tree',
      theme: 'dark', locale: 'en', viewport: mobileVp,
      triggerFn: async (p) => {
        await p.click('.btn-mobile-menu-drawer, .bnav-me').catch(() => {});
        await new Promise((r) => setTimeout(r, 200));
        await p.click('.sheet-btn-mistake-vault').catch(() => {});
      },
      modalSelector: '.mistake-vault-modal-overlay, .mistake-vault-sheet', closeSelector: '.vault-btn-close', testEscape: true,
    },
    {
      id: 'C16', name: 'Mistake Vault', areaId: 'FA-02', entry: 'ielts.html', hash: '#home',
      theme: 'light', locale: 'vi', viewport: desktopVp,
      triggerFn: (p) => p.click('.ie-btn-vault').catch(() => {}),
      modalSelector: '.mistake-vault-modal-overlay, .mistake-vault-sheet', closeSelector: '.vault-btn-close', testEscape: true,
    },
    {
      id: 'C17', name: 'Progression Modal', areaId: 'FA-02', entry: 'index.html', hash: '#tree',
      theme: 'dark', locale: 'en', viewport: desktopVp,
      triggerFn: (p) => p.click('.btn-progression-pill').catch(() => {}),
      modalSelector: '#progression-modal, .progression-modal-card', closeSelector: '.progression-btn-close', testEscape: true,
    },
    {
      id: 'C18', name: 'Spotlight Tour', areaId: 'FA-02', entry: 'index.html', hash: '#tree',
      theme: 'dark', locale: 'vi', viewport: mobileVp,
      triggerFn: async (p) => {
        await p.click('.btn-mobile-menu-drawer, .bnav-me').catch(() => {});
        await new Promise((r) => setTimeout(r, 200));
        await p.click('.sheet-btn-tour').catch(() => {});
      },
      modalSelector: '#tourOverlay.open, #tourCard', closeSelector: '#tourCloseBtn, #tourSkipBtn', testEscape: true,
    },
    {
      id: 'C19', name: 'IELTS Pre-Flight Modal', areaId: 'FA-15', entry: 'ielts.html', hash: '#writing',
      theme: 'dark', locale: 'en', viewport: mobileVp,
      triggerFn: async (p) => {
        await p.waitForSelector('.ie-prompt-card', { timeout: 3000 }).catch(() => {});
        await p.click('.ie-prompt-card').catch(() => {});
        await p.waitForSelector('.btn-pick-rules', { timeout: 3000 }).catch(() => {});
        await p.evaluate(() => {
          const btn = document.querySelector('.btn-pick-rules');
          if (btn) btn.click();
        });
      },
      modalSelector: '#preflight-rules-modal', closeSelector: '.btn-modal-cancel, .btn-modal-save', testEscape: true,
    },
    {
      id: 'C20', name: 'Level Picker / Multi-Skill Radar', areaId: 'FA-02', entry: 'index.html', hash: '#tree',
      theme: 'light', locale: 'en', viewport: desktopVp,
      triggerFn: (p) => p.click('.btn-skill-radar').catch(() => {}),
      modalSelector: '#multi-skill-quiz-modal, .multi-skill-card', closeSelector: '.multi-skill-card-close-btn', testEscape: true,
    },
  ];

  for (const oc of overlayCases) {
    if (filter && !oc.id.toLowerCase().includes(filter) && !oc.name.toLowerCase().includes(filter)) continue;
    const page = await createConfiguredPage(browser, { viewport: oc.viewport, theme: oc.theme, locale: oc.locale });
    page.__e2eBaseUrl = baseUrl;
    try {
      results.push(await triggerAndCheckOverlay(page, oc));
    } finally {
      await page.close();
    }
  }

  const passed = results.filter((r) => r.passed).length;
  const totalChecks = results.reduce((acc, r) => acc + r.checks.length, 0);
  const passedChecks = results.reduce((acc, r) => acc + r.checks.filter((c) => c.ok).length, 0);
  return {
    tier: 3,
    name: 'Tier 3 — Cross-Feature Pairwise Combinations (Theme x Locale x Modals + Keyboard)',
    totalTargets: results.length,
    passedTargets: passed,
    failedTargets: results.length - passed,
    totalChecks,
    passedChecks,
    failedChecks: totalChecks - passedChecks,
    results,
  };
}

module.exports = { runTier3 };
