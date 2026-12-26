'use strict';

const { sleep } = require('../driver.cjs');

module.exports = async function runFlow06(ctx) {
  const FLOW = '06-analytics-cockpit-settings';
  const { page } = ctx;

  // 1. #analytics: Zero NaN%/undefined telemetry & SERL drill launch
  await ctx.runCheck(FLOW, 'F06-01', 'Analytics telemetry (no NaN/undefined) & SERL drill', 'logic-flaw', async () => {
    await ctx.navigateHash('#analytics');
    await sleep(500);
    const probe = await ctx.probeLayoutAndTokens();
    await ctx.clickSelector('.btn-launch-drill', 300);
    const afterProbe = await ctx.probeLayoutAndTokens();
    return {
      ok: probe.badTokens.length === 0 && afterProbe.badTokens.length === 0 && afterProbe.overflowPx <= 2,
      detail: `badTokens=${probe.badTokens.join(',')}, overflow=${afterProbe.overflowPx}px`,
    };
  });

  // 2. #cockpit: Full Exam flow — start, answer questions, test Back Continue, Submit & check score/XP
  await ctx.runCheck(FLOW, 'F06-02', 'Exam Cockpit full test: answer, Back guard, submit & score', 'logic-flaw', async () => {
    await ctx.navigateHash('#cockpit');
    await sleep(500);
    const beforeXp = await ctx.evalPage(() => localStorage.getItem('eng_progression_v1') || '');
    const started = await ctx.clickSelector('#btn-start-selected-exam', 450);

    // Answer multiple questions in the active exam
    let answeredCount = 0;
    for (let q = 0; q < 5; q++) {
      const picked = await ctx.clickSelector('.cd-option-label', 200);
      if (picked.ok) answeredCount++;
      const nextBtn = await ctx.clickSelector('.cd-btn-next-q, #btn-next-question', 200);
      if (!nextBtn.ok) break;
    }

    // Test Back exit guard -> Continue keeps us in exam
    await ctx.pressBack();
    await sleep(250);
    await ctx.clickSelector('#hud-confirm-dialog .btn-confirm-cancel', 250);
    const stayedInExam = await ctx.evalPage(() => Boolean(document.querySelector('#btn-submit-exam')));

    // Now Submit the exam -> confirm -> verify score/band result & XP delta
    await ctx.clickSelector('#btn-submit-exam', 350);
    const submitModalOpen = await ctx.evalPage(() => Boolean(document.querySelector('.cd-submit-modal-card, .btn-confirm-submit')));
    if (submitModalOpen) {
      await ctx.clickSelector('.btn-confirm-submit', 450);
    }
    const resultShown = await ctx.evalPage(() => Boolean(document.querySelector('.cd-results-shell, .cd-band-score, .btn-close-report, .completion-modal-overlay')));
    const afterXp = await ctx.evalPage(() => localStorage.getItem('eng_progression_v1') || '');
    // Close Score Report modal and any completion receipt cleanly
    await ctx.clickSelector('.btn-close-report', 300);
    await ctx.clickSelector('.completion-modal-overlay button', 250);
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: started.ok && answeredCount >= 1 && stayedInExam && submitModalOpen && resultShown && probe.overflowPx <= 2 && probe.badTokens.length === 0 && probe.smallTouchTargets.length === 0,
      detail: `started=${started.ok}, answered=${answeredCount}, stayedInExam=${stayedInExam}, submitModal=${submitModalOpen}, resultShown=${resultShown}, xpChanged=${beforeXp !== afterXp}, smallTargets=${probe.smallTouchTargets.slice(0, 4).join(', ')}`,
    };
  });

  // 3. #settings: CEFR pill, Theme toggle & Persistence across full reload
  await ctx.runCheck(FLOW, 'F06-03', 'Settings CEFR/theme/locale update & reload persistence', 'logic-flaw', async () => {
    await ctx.navigateHash('#settings');
    await sleep(500);
    const beforeTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    await ctx.clickSelector('.btn-pick-cefr', 250);
    await ctx.clickSelector('.ui-sheet-item:nth-child(4)', 250); // A1, A2, B1, B2
    await ctx.clickSelector('.btn-pick-xp', 250);
    await ctx.clickSelector('.ui-sheet-item:nth-child(2)', 250);
    await ctx.clickSelector('.btn-toggle-theme, [data-action="toggle-theme"]', 300);
    const afterTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));

    await ctx.reload();
    await ctx.navigateHash('#settings');
    await sleep(500);
    const persisted = await page.evaluate(() => ({
      theme: document.documentElement.getAttribute('data-theme'),
      b2Active: document.querySelector('.btn-pick-cefr .set-row-value')?.textContent === 'B2',
    }));
    const probe = await ctx.probeLayoutAndTokens();

    return {
      ok: persisted.b2Active && (beforeTheme === afterTheme || persisted.theme === afterTheme) && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `theme=${beforeTheme}->${afterTheme}(persisted=${persisted.theme}), b2Active=${persisted.b2Active}, overflow=${probe.overflowPx}px`,
    };
  });

  // 4. Vietnamese (vi) locale full-view audit
  await ctx.runCheck(FLOW, 'F06-04', 'Vietnamese (VI) locale switch & key views UI health', 'ui-bug', async () => {
    await page.evaluate(() => {
      localStorage.setItem('eng_locale', 'vi');
    });
    await ctx.reload();
    const viIssues = [];
    for (const h of ['#tree', '#skills', '#words', '#me', '#vocab', '#write', '#settings']) {
      await ctx.navigateHash(h);
      await sleep(450);
      const p = await ctx.probeLayoutAndTokens();
      if (p.overflowPx > 2 || p.badTokens.length > 0 || p.smallInputs.length > 0 || p.smallTouchTargets.length > 0 || p.brokenImages > 0) {
        viIssues.push({ h, overflow: p.overflowPx, bad: p.badTokens, smallInputs: p.smallInputs, smallTargets: p.smallTouchTargets.slice(0, 4), brokenImg: p.brokenImages });
      }
    }
    return {
      ok: viIssues.length === 0,
      detail: viIssues.length === 0 ? 'All 7 VI views clean' : JSON.stringify(viIssues),
    };
  });

  // 5. Settings & Notification Popups
  await ctx.runCheck(FLOW, 'F06-05', 'Settings & Notification popups open, interact & dismiss', 'ui-bug', async () => {
    await ctx.navigateHash('#settings');
    await sleep(450);

    // 1. Test Notification Now & Scheduled Reminder buttons (dispatches notification without throwing)
    const notifNow = await ctx.clickSelector('.btn-test-notif-now', 350);
    const notifSched = await ctx.clickSelector('.btn-test-notif-schedule', 250);
    const clearLogs = await ctx.clickSelector('.btn-clear-notif-logs', 250);

    // 2. Test Reset Progress first-click confirm state (.btn-reset-data.active)
    const resetClick = await ctx.clickSelector('.btn-reset-data', 300);
    const resetConfirmActive = await ctx.evalPage(() => Boolean(document.querySelector('.btn-reset-data.active')));

    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: notifNow.ok && notifSched.ok && resetClick.ok && resetConfirmActive && probe.overflowPx <= 2 && probe.badTokens.length === 0 && probe.smallTouchTargets.length === 0,
      detail: `notifNow=${notifNow.ok}, notifSched=${notifSched.ok}, clearLogs=${clearLogs.ok}, resetActive=${resetConfirmActive}, smallTargets=${probe.smallTouchTargets.slice(0, 4).join(', ')}`,
    };
  });

  // 6. Reload persistence of user profile, locale & settings
  await ctx.runCheck(FLOW, 'F06-06', 'Reload persistence of profile, locale & settings', 'logic-flaw', async () => {
    const before = await ctx.getStorageState();
    await ctx.reload();
    await ctx.navigateHash('#me');
    await sleep(450);
    const after = await ctx.getStorageState();
    const probe = await ctx.probeLayoutAndTokens();
    const sameKeys = Object.keys(before).length > 0 && Object.keys(after).length >= Object.keys(before).length - 1;
    return {
      ok: sameKeys && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `keysBefore=${Object.keys(before).length}, keysAfter=${Object.keys(after).length}, overflow=${probe.overflowPx}px`,
    };
  });

  // 7. Full-route scroll up/down integrity + Back-button presence audit (split into 2 batches for Wi-Fi CDP)
  const auditRouteBatch = async (routes) => {
    const rootRoutes = new Set(['#tree', '#skills', '#words', '#me']);
    const issues = [];
    for (const r of routes) {
      await ctx.navigateHash(r);
      await sleep(160);
      const res = await ctx.scrollAndAudit();
      const missingBack = !rootRoutes.has(r) && await ctx.evalPage((routeHash) => {
        if (routeHash === '#cockpit') {
          return !document.querySelector('#btn-close-test-hub, .ios-back-btn, #btn-exit-exam');
        }
        return !document.querySelector('.ios-back-bar .ios-back-btn');
      }, r);
      if (res.maxOverflow > 2 || res.overlapCount > 0 || res.bottomOccluded || missingBack) {
        issues.push({ r, ...res, missingBack });
      }
    }
    return {
      ok: issues.length === 0,
      detail: issues.length === 0 ? `All ${routes.length} routes clean across full scroll & have Back nav` : JSON.stringify(issues),
    };
  };

  await ctx.runCheck(FLOW, 'F06-07', 'Scroll up/down, overlap, occlusion & Back audit (Hubs + Core)', 'ui-bug', () =>
    auditRouteBatch(['#tree', '#skills', '#words', '#me', '#singularity', '#read', '#write', '#listen', '#speak', '#vocab', '#colloc', '#grammar'])
  );

  await ctx.runCheck(FLOW, 'F06-08', 'Scroll up/down, overlap, occlusion & Back audit (Labs + Me)', 'ui-bug', () =>
    auditRouteBatch(['#tenses', '#habits', '#blitz', '#mediate', '#drills', '#escape', '#sounds', '#email', '#analytics', '#cockpit', '#settings'])
  );
};

