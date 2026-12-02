'use strict';

const { VIEWPORTS } = require('./routes-manifest.cjs');
const { createConfiguredPage, navigateToRoute } = require('./browser-pool.cjs');

async function runTier4(ctx) {
  const { baseUrl, browser, filter } = ctx;
  const mobileVp = VIEWPORTS[2]; // 375x812
  const desktopVp = VIEWPORTS[5]; // 1280x800
  const results = [];

  const scenarios = [
    {
      id: 'S1',
      areaId: 'FA-03/FA-07',
      name: 'Skill Deck CTA -> Vocab Atomic Card Flip & SRS Rating',
      vp: mobileVp,
      run: async (page) => {
        await navigateToRoute(page, baseUrl, 'index.html', '#tree', { readySelector: '.mobile-skill-deck, .skill-tree-view' });
        const ctaSize = await page.evaluate(() => {
          const btn = document.querySelector('.deck-branch-card .btn-enter-dossier');
          if (!btn) return { found: false, w: 0, h: 0 };
          const r = btn.getBoundingClientRect();
          return { found: true, w: r.width, h: r.height };
        });
        await navigateToRoute(page, baseUrl, 'index.html', '#vocab', { readySelector: '.dossier-vocabulary' });
        const cardFlow = await page.evaluate(() => {
          const flipBtn = document.querySelector('.btn-flip-trigger');
          const beforeText = (document.querySelector('.atomic-card')?.innerText || '').trim();
          if (flipBtn) flipBtn.click();
          const rateGood = document.querySelector('.btn-rate-good');
          const hasRate = Boolean(rateGood);
          if (rateGood) rateGood.click();
          return { hasFlip: Boolean(flipBtn), hasRate, hadCard: beforeText.length > 0 };
        });
        return [
          { name: 'skill-deck-cta-44px-touch', ok: ctaSize.found && ctaSize.w >= 43.9 && ctaSize.h >= 43.9, detail: `found=${ctaSize.found}, size=${Math.round(ctaSize.w)}x${Math.round(ctaSize.h)}` },
          { name: 'vocab-card-flip-and-rate', ok: cardFlow.hadCard && cardFlow.hasFlip && cardFlow.hasRate, detail: JSON.stringify(cardFlow) },
          { name: 'zero-errors', ok: page.__e2eErrors.pageErrors.length === 0 && page.__e2eErrors.consoleErrors.length === 0, detail: `${page.__e2eErrors.consoleErrors.length} console errors` },
        ];
      },
    },
    {
      id: 'S2',
      areaId: 'FA-04',
      name: 'Reading Dossier Mobile Split-Tab Toggle & Prose Overflow Check',
      vp: mobileVp,
      run: async (page) => {
        await navigateToRoute(page, baseUrl, 'index.html', '#read', { readySelector: '.dossier-reading' });
        const initialTab = await page.evaluate(() => document.querySelector('.reading-pass1-layout')?.getAttribute('data-mobile-active') || 'none');
        await page.click('.reading-mobile-tab-btn[data-tab="analysis"]').catch(() => {});
        await new Promise((r) => setTimeout(r, 200));
        const switchedTab = await page.evaluate(() => ({
          active: document.querySelector('.reading-pass1-layout')?.getAttribute('data-mobile-active') || 'none',
          sw: document.documentElement.scrollWidth,
          vw: window.innerWidth,
        }));
        return [
          { name: 'split-tab-switches-to-analysis', ok: switchedTab.active === 'analysis', detail: `initial=${initialTab}, after=${switchedTab.active}` },
          { name: 'reading-zero-overflow', ok: switchedTab.sw <= switchedTab.vw + 1, detail: `scrollWidth=${switchedTab.sw}/${switchedTab.vw}` },
        ];
      },
    },
    {
      id: 'S3',
      areaId: 'FA-05',
      name: 'Writing Franklin Copywork Typing & Myers Diff Evaluation',
      vp: desktopVp,
      run: async (page) => {
        await navigateToRoute(page, baseUrl, 'index.html', '#write', { readySelector: '.dossier-writing' });
        await page.click('.btn-proceed-type, .btn-start-typing').catch(() => {});
        await new Promise((r) => setTimeout(r, 200));
        const hasInput = await page.$('.copywork-input');
        if (hasInput) {
          await page.type('.copywork-input', 'Clear prose reflects \u201Cstructured\u201D thought.');
          await page.click('.btn-evaluate-type').catch(() => {});
          await new Promise((r) => setTimeout(r, 250));
        }
        const diffRes = await page.evaluate(() => ({
          hasInput: Boolean(document.querySelector('.copywork-input')),
          textLen: (document.querySelector('.dossier-writing')?.innerText || '').length,
          sw: document.documentElement.scrollWidth,
          vw: window.innerWidth,
        }));
        return [
          { name: 'copywork-input-and-eval', ok: Boolean(hasInput) && diffRes.textLen > 40, detail: `hasInput=${Boolean(hasInput)}, len=${diffRes.textLen}` },
          { name: 'writing-zero-overflow', ok: diffRes.sw <= diffRes.vw + 1, detail: `sw=${diffRes.sw}/${diffRes.vw}` },
        ];
      },
    },
    {
      id: 'S4',
      areaId: 'FA-10',
      name: 'Settings Theme & Locale Persistence Across Full Reload',
      vp: desktopVp,
      run: async (page) => {
        await navigateToRoute(page, baseUrl, 'index.html', '#settings', { readySelector: '.settings-dossier' });
        const toggled = await page.evaluate(() => {
          const themeBtn = document.querySelector('.btn-theme-toggle, [data-action="toggle-theme"]');
          if (themeBtn) themeBtn.click();
          const viBtn = document.querySelector('[data-locale="vi"], .btn-locale-toggle');
          if (viBtn) viBtn.click();
          return {
            themeAfterClick: document.documentElement.dataset.theme,
            lsTheme: localStorage.getItem('eng_theme'),
            lsLocale: localStorage.getItem('eng_locale'),
          };
        });
        await page.reload({ waitUntil: 'domcontentloaded' });
        await new Promise((r) => setTimeout(r, 400));
        const afterReload = await page.evaluate(() => ({
          theme: document.documentElement.dataset.theme,
          lang: document.documentElement.lang,
          lsTheme: localStorage.getItem('eng_theme'),
          lsLocale: localStorage.getItem('eng_locale'),
        }));
        return [
          { name: 'theme-persisted-after-reload', ok: afterReload.theme === toggled.lsTheme && afterReload.theme === 'light', detail: `clicked=${toggled.themeAfterClick}, reloaded=${afterReload.theme}` },
          { name: 'locale-persisted-after-reload', ok: afterReload.lsLocale === toggled.lsLocale && afterReload.lsLocale === 'vi', detail: `lsLocale=${afterReload.lsLocale}, htmlLang=${afterReload.lang}` },
        ];
      },
    },
    {
      id: 'S5',
      areaId: 'FA-07/FA-09',
      name: '12 Tenses Switch & Main Exam Cockpit Mobile Split-Tab Flow',
      vp: mobileVp,
      run: async (page) => {
        await navigateToRoute(page, baseUrl, 'index.html', '#tenses', { readySelector: '.dossier-tenses' });
        await page.click('.view-toggle-btn[data-view="gauntlet"]').catch(() => {});
        await new Promise((r) => setTimeout(r, 200));
        const tensesOk = await page.evaluate(() => Boolean(document.querySelector('.dossier-tenses')));

        await navigateToRoute(page, baseUrl, 'index.html', '#cockpit', { readySelector: '.cd-cockpit-shell' });
        await page.click('#btn-start-selected-exam').catch(() => {});
        await new Promise((r) => setTimeout(r, 350));
        const cockpit = await page.evaluate(() => {
          const tab = document.querySelector('.cd-mobile-tab-btn[data-tab="questions"]');
          if (tab) tab.click();
          const active = document.querySelector('#cd-split-arena')?.getAttribute('data-mobile-active') || 'none';
          const pauseBtn = document.querySelector('.cd-btn-pause-inline');
          const pr = pauseBtn ? pauseBtn.getBoundingClientRect() : { width: 0, height: 0 };
          return { active, pauseOk: Boolean(pauseBtn) && pr.width >= 43.9 && pr.height >= 43.9, pauseSize: `${Math.round(pr.width)}x${Math.round(pr.height)}` };
        });
        return [
          { name: 'tenses-gauntlet-render', ok: tensesOk, detail: `tensesOk=${tensesOk}` },
          { name: 'cockpit-arena-mobile-tab-switch', ok: cockpit.active === 'questions', detail: `active=${cockpit.active}` },
          { name: 'cockpit-pause-btn-44px', ok: cockpit.pauseOk, detail: `pauseBtn=${cockpit.pauseSize}` },
        ];
      },
    },
    {
      id: 'S6',
      areaId: 'FA-12',
      name: 'IELTS Home -> Diagnostic Evaluation -> Daily Workout Flow',
      vp: desktopVp,
      run: async (page) => {
        await navigateToRoute(page, baseUrl, 'ielts.html', '#home', { readySelector: '.ie-title' });
        await navigateToRoute(page, baseUrl, 'ielts.html', '#diagnostic', { readySelector: '.ie-diagnostic-view' });
        const diag = await page.evaluate(() => {
          const opt = document.querySelector('.ie-diag-opt');
          if (opt) opt.click();
          const finish = document.querySelector('#btn-finish-eval, #btn-view-cached');
          if (finish) finish.click();
          const txt = document.body.innerText || '';
          return { hasNaN: /\bNaN%?\b|\bundefined\b/.test(txt), len: txt.length };
        });
        await navigateToRoute(page, baseUrl, 'ielts.html', '#workout', { readySelector: '.ie-workout-container' });
        const workoutOk = await page.evaluate(() => Boolean(document.querySelector('.ie-workout-container')));
        return [
          { name: 'ielts-diagnostic-finite-telemetry', ok: !diag.hasNaN && diag.len > 50, detail: `hasNaN=${diag.hasNaN}, len=${diag.len}` },
          { name: 'ielts-daily-workout-mounts', ok: workoutOk, detail: `workoutOk=${workoutOk}` },
        ];
      },
    },
    {
      id: 'S7',
      areaId: 'FA-15',
      name: 'IELTS Writing Pre-Flight Check & Writing Studio Model + Diff Flow',
      vp: desktopVp,
      run: async (page) => {
        await navigateToRoute(page, baseUrl, 'ielts.html', '#writing-studio', { readySelector: '.ie-formula-tabs' });
        await page.click('.ie-load-t2-model').catch(() => {});
        await new Promise((r) => setTimeout(r, 200));
        await page.click('.ie-run-diff').catch(() => {});
        await new Promise((r) => setTimeout(r, 200));
        const studio = await page.evaluate(() => {
          const txt = document.body.innerText || '';
          return {
            hasRawChartKey: /\bchart\.Task\s*1\b/.test(txt),
            sw: document.documentElement.scrollWidth,
            vw: window.innerWidth,
          };
        });
        return [
          { name: 'writing-studio-no-raw-chart-keys', ok: !studio.hasRawChartKey, detail: `rawKey=${studio.hasRawChartKey}` },
          { name: 'writing-studio-zero-overflow', ok: studio.sw <= studio.vw + 1, detail: `sw=${studio.sw}/${studio.vw}` },
        ];
      },
    },
    {
      id: 'S8',
      areaId: 'FA-16',
      name: 'IELTS #mock Launch Exam Cockpit -> Q-Matrix & Style Parity',
      vp: mobileVp,
      run: async (page) => {
        await navigateToRoute(page, baseUrl, 'ielts.html', '#mock', { readySelector: '.btn-launch-cockpit-mock' });
        await page.click('.btn-launch-cockpit-mock').catch(() => {});
        await new Promise((r) => setTimeout(r, 350));
        const mockState = await page.evaluate(() => {
          const shell = document.querySelector('.cd-cockpit-shell');
          if (!shell) return { launched: false, styled: false, qBtnSize: '0x0', qBtnOk: false };
          const startBtn = document.querySelector('#btn-start-selected-exam');
          if (startBtn) startBtn.click();
          const tabBar = document.querySelector('.cd-mobile-tab-bar');
          const tabDisp = tabBar ? getComputedStyle(tabBar).display : 'none';
          const shellCs = getComputedStyle(shell);
          const qBtn = document.querySelector('.cd-q-matrix-btn');
          const qr = qBtn ? qBtn.getBoundingClientRect() : { width: 0, height: 0 };
          const styled = tabDisp === 'flex' || tabDisp === 'grid' || shellCs.display === 'flex' || shellCs.display === 'grid';
          return {
            launched: true,
            styled,
            qBtnSize: `${Math.round(qr.width)}x${Math.round(qr.height)}`,
            qBtnOk: Boolean(qBtn) && qr.width >= 43.9 && qr.height >= 43.9,
          };
        });
        return [
          { name: 'ielts-mock-launches-cockpit', ok: mockState.launched, detail: `launched=${mockState.launched}` },
          { name: 'ielts-mock-cockpit-css-loaded', ok: mockState.styled, detail: `styled=${mockState.styled}` },
          { name: 'ielts-mock-matrix-btn-44px', ok: mockState.qBtnOk, detail: `qBtn=${mockState.qBtnSize}` },
        ];
      },
    },
  ];

  for (const sc of scenarios) {
    if (filter && !sc.id.toLowerCase().includes(filter) && !sc.name.toLowerCase().includes(filter)) {
      continue;
    }
    const page = await createConfiguredPage(browser, { viewport: sc.vp, theme: 'dark', locale: 'en' });
    try {
      const checks = await sc.run(page);
      results.push({
        areaId: sc.areaId,
        target: `${sc.id}: ${sc.name}`,
        passed: checks.every((c) => c.ok),
        checks,
      });
    } catch (err) {
      results.push({
        areaId: sc.areaId,
        target: `${sc.id}: ${sc.name}`,
        passed: false,
        checks: [{ name: 'scenario-execution', ok: false, detail: err.message }],
      });
    } finally {
      await page.close();
    }
  }

  const passed = results.filter((r) => r.passed).length;
  const totalChecks = results.reduce((acc, r) => acc + r.checks.length, 0);
  const passedChecks = results.reduce((acc, r) => acc + r.checks.filter((c) => c.ok).length, 0);
  return {
    tier: 4,
    name: 'Tier 4 — Real-World Multi-Step User Scenarios (S1-S8)',
    totalTargets: results.length,
    passedTargets: passed,
    failedTargets: results.length - passed,
    totalChecks,
    passedChecks,
    failedChecks: totalChecks - passedChecks,
    results,
  };
}

module.exports = { runTier4 };
