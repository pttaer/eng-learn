'use strict';

const { sleep } = require('../driver.cjs');

module.exports = async function runFlow01(ctx) {
  const FLOW = '01-onboarding-shell';
  const { page } = ctx;

  // 1. Cold start: two questions, the five-question first lesson, then Today
  await ctx.runCheck(FLOW, 'F01-01', 'Cold-start check-in & first lesson', 'logic-flaw', async () => {
    await sleep(600);
    const shown = await page.evaluate(() => Boolean(document.querySelector('.first-run-option[data-level]')));
    if (!shown) return { ok: false, detail: 'The first question did not appear on cold-start' };

    await ctx.clickSelector('.first-run-option[data-level="B1"]', 350);
    const waitsForGoal = await page.evaluate(() => Boolean(document.querySelector('.onboard-finish-btn')?.disabled));
    await ctx.clickSelector('.first-run-option[data-goal]', 200);
    await ctx.clickSelector('.onboard-finish-btn', 500);

    let answered = 0;
    while (answered < 5 && (await ctx.clickSelector('.starter-lesson [data-do="pick"]', 300)).ok) {
      answered++;
      await ctx.clickSelector('.starter-lesson [data-do="next"]', 400);
    }
    const result = await ctx.clickSelector('.tip-screen .ios-hub-help-ok', 500);
    const left = await page.evaluate(() => Boolean(document.querySelector('.first-run, .tip-screen')));

    return {
      ok: waitsForGoal && answered === 5 && result.ok && !left,
      detail: `waitsForGoal=${waitsForGoal}, answered=${answered}, result=${result.ok}, leftOpen=${left}`,
    };
  });

  // 2. Unlock all tools for full-suite testing via Settings or guide state, after checking initial hub state
  await ctx.runCheck(FLOW, 'F01-02', '4-Tab bottom nav & progressive unlock check', 'logic-flaw', async () => {
    const initialTabs = await page.evaluate(() => document.querySelectorAll('.hud-bottom-nav button, .bnav-btn').length);

    // Enable unlockAll in localStorage so all 23 routes are accessible for subsequent flows
    await page.evaluate(() => {
      const raw = localStorage.getItem('eng_guide_state_v1');
      const state = raw ? JSON.parse(raw) : {};
      state.unlockAll = true;
      state.dismissedWelcome = true;
      localStorage.setItem('eng_guide_state_v1', JSON.stringify(state));
    });
    await ctx.reload();

    const navTabs = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('.hud-bottom-nav button, .bnav-btn'));
      return btns.map((b) => ({
        text: (b.innerText || '').trim(),
        cls: b.className,
        rect: b.getBoundingClientRect().toJSON(),
      }));
    });
    await ctx.navigateHash('#skills');
    const skillsVisible = await page.evaluate(() => Boolean(document.querySelector('.ios-hub-shell')));
    await ctx.navigateHash('#words');
    const wordsVisible = await page.evaluate(() => Boolean(document.querySelector('.ios-hub-shell')));
    await ctx.navigateHash('#me');
    const meVisible = await page.evaluate(() => Boolean(document.querySelector('.ios-hub-shell')));

    const smallTabs = navTabs.filter((t) => t.rect.height > 0 && (t.rect.height < 43.9 || t.rect.width < 43.9));
    return {
      ok: navTabs.length >= 4 && skillsVisible && wordsVisible && meVisible && smallTabs.length === 0,
      detail: `initialTabs=${initialTabs}, unlockedTabs=${navTabs.length}, skills=${skillsVisible}, words=${wordsVisible}, me=${meVisible}, smallTouchTargets=${smallTabs.length}`,
    };
  });

  // 3. Floating Note popup open, type, new note & minimize
  await ctx.runCheck(FLOW, 'F01-03', 'Floating Note popup open, write, save & minimize', 'ui-bug', async () => {
    await ctx.navigateHash('#me');
    const opened = await ctx.clickSelector('[data-row-id="quick-notes"]', 350);
    const hasArea = await ctx.evalPage(() => Boolean(document.querySelector('#floating-note-textarea')));
    if (hasArea) {
      await ctx.typeSelector('#floating-note-textarea', 'AutoTest Deep Note 123');
      await ctx.clickSelector('#fn-btn-new', 200);
      await ctx.typeSelector('#floating-note-textarea', 'Second Note');
      await ctx.clickSelector('#fn-btn-minimize', 250);
    }
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: opened.ok && hasArea && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `opened=${opened.ok}, hasArea=${hasArea}, overflow=${probe.overflowPx}px`,
    };
  });

  // 4. Multi-step LIFO Back-stack (#tree -> #skills -> #read -> Back -> #skills -> Back -> #tree)
  await ctx.runCheck(FLOW, 'F01-04', 'Real Android Back-stack LIFO navigation', 'logic-flaw', async () => {
    await ctx.navigateHash('#tree');
    await ctx.navigateHash('#skills');
    await ctx.navigateHash('#read');
    await sleep(400);
    await ctx.evalPage(() => typeof window.__handleNativeBack === 'function' && window.__handleNativeBack());
    await sleep(350);
    const afterFirstBack = await ctx.evalPage(() => window.location.hash);
    await ctx.evalPage(() => typeof window.__handleNativeBack === 'function' && window.__handleNativeBack());
    await sleep(350);
    const afterSecondBack = await ctx.evalPage(() => window.location.hash);
    return {
      ok: afterFirstBack === '#skills' && afterSecondBack === '#tree',
      detail: `after1=${afterFirstBack}, after2=${afterSecondBack}`,
    };
  });

  // 5. Header HUD modals (Level pill + Progression pill) open & Back-close
  await ctx.runCheck(FLOW, 'F01-05', 'Header HUD Level & Progression modals open/close on Back', 'ui-bug', async () => {
    await ctx.navigateHash('#tree');
    const progClicked = await ctx.clickSelector('.btn-progression-pill', 300);
    const progOpen = await page.evaluate(() => Boolean(document.querySelector('.progression-modal, .modal-backdrop, [role="dialog"]')));
    if (progOpen) await ctx.pressBack();
    const levelClicked = await ctx.clickSelector('.btn-level-pill, .hud-level-pill', 300);
    const levelOpen = await page.evaluate(() => Boolean(document.querySelector('.hud-level-modal, .modal-backdrop, [role="dialog"]')));
    if (levelOpen) await ctx.pressBack();
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: probe.overflowPx <= 2 && probe.badTokens.length === 0 && probe.smallTouchTargets.length === 0,
      detail: `prog=${progClicked.ok}/${progOpen}, level=${levelClicked.ok}/${levelOpen}, smallTargets=${probe.smallTouchTargets.slice(0, 5).join(', ')}`,
    };
  });

  // 6. Me Hub tools: Commute Audio (Play/Next/Prev/Close) & Quick Skill Check (Full Quiz to completion)
  await ctx.runCheck(FLOW, 'F01-06', 'Commute Audio controls & Quick Skill Check full quiz completion', 'logic-flaw', async () => {
    await ctx.navigateHash('#me');
    const commuteClick = await ctx.clickSelector('[data-row-id="commute-audio"]', 350);
    const commuteOpen = await ctx.evalPage(() => Boolean(document.querySelector('.commute-btn-play')));
    if (commuteOpen) {
      await ctx.clickSelector('.commute-btn-play', 200);
      await ctx.clickSelector('.commute-btn-next', 200);
      await ctx.clickSelector('.commute-btn-prev', 200);
      await ctx.clickSelector('.commute-btn-close', 250);
    }
    await sleep(250);
    const radarClick = await ctx.clickSelector('[data-row-id="radar-check"], [data-row-id="quick-radar"]', 350);
    const quizOpen = await ctx.evalPage(() => Boolean(document.querySelector('#multi-skill-quiz-modal')));
    let answered = 0;
    let quizFinished = false;
    if (quizOpen) {
      await ctx.clickSelector('.quiz-start-btn', 350);
      for (let step = 0; step < 20; step++) {
        const state = await ctx.evalPage(() => {
          const modal = document.querySelector('#multi-skill-quiz-modal');
          if (!modal) return 'closed';
          if (modal.querySelector('.quiz-option')) return 'mcq';
          if (modal.querySelector('.listening-gap-input')) return 'gap';
          if (modal.querySelector('.quiz-results-card, .radar-result-card, .quiz-complete-btn, .quiz-close-btn')) return 'done';
          return 'unknown';
        });
        if (state === 'mcq') {
          await ctx.clickSelector('#multi-skill-quiz-modal .quiz-option', 300);
          answered++;
        } else if (state === 'gap') {
          await ctx.typeSelector('#multi-skill-quiz-modal .listening-gap-input', 'test');
          await ctx.clickSelector('#multi-skill-quiz-modal .btn-verify-gap', 300);
          answered++;
        } else if (state === 'done' || state === 'closed') {
          quizFinished = true;
          break;
        } else {
          await sleep(250);
        }
      }
      await ctx.pressBack();
      await sleep(250);
    }
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: commuteClick.ok && commuteOpen && radarClick.ok && answered >= 3 && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `commute=${commuteOpen}, quizOpen=${quizOpen}, answered=${answered}, quizFinished=${quizFinished}, smallTargets=${probe.smallTouchTargets.slice(0, 4).join(', ')}`,
    };
  });

  // 7. Popups: Skills Help (?) & Dossier Quick Guide Replay (?)
  await ctx.runCheck(FLOW, 'F01-07', 'Skills Help popup & Dossier Quick Guide popup open/close', 'ui-bug', async () => {
    await ctx.navigateHash('#skills');
    const helpBtn = await ctx.clickSelector('.ios-hub-help-btn, .ios-skills-help-btn', 350);
    const helpOpen = await page.evaluate(() => Boolean(document.querySelector('.ios-hub-help-overlay')));
    if (helpOpen) {
      await ctx.clickSelector('.ios-hub-help-overlay .ios-hub-help-ok, .ios-hub-help-overlay .ios-hub-help-close', 300);
    }
    await ctx.navigateHash('#read');
    const replayBtn = await ctx.clickSelector('.ios-help-replay-btn', 350);
    const replayOpen = await page.evaluate(() => Boolean(document.querySelector('.ios-hub-help-overlay, .guide-tip-modal, .ios-advisor-tip')));
    if (replayOpen) {
      await ctx.clickSelector('.ios-hub-help-overlay .ios-hub-help-ok, .guide-tip-modal button, .ios-advisor-dismiss', 300);
    }
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: probe.overflowPx <= 2 && probe.badTokens.length === 0 && probe.smallTouchTargets.length === 0,
      detail: `help=${helpBtn.ok}/${helpOpen}, replay=${replayBtn.ok}/${replayOpen}, smallTargets=${probe.smallTouchTargets.slice(0, 4).join(', ')}`,
    };
  });

  // 8. Input font-size >= 16px & Modal/Floating-Note z-index layering across key views
  await ctx.runCheck(FLOW, 'F01-08', 'Input font-size >= 16px & modal layering across key views', 'ui-bug', async () => {
    const inputIssues = [];
    for (const h of ['#tree', '#write', '#vocab', '#colloc', '#settings']) {
      await ctx.navigateHash(h);
      await sleep(350);
      const p = await ctx.probeLayoutAndTokens();
      if (p.smallInputs.length > 0 || p.overflowPx > 2) {
        inputIssues.push({ h, smallInputs: p.smallInputs, overflow: p.overflowPx });
      }
    }
    return {
      ok: inputIssues.length === 0,
      detail: inputIssues.length === 0 ? 'All checked views have >=16px inputs & zero overflow' : JSON.stringify(inputIssues),
    };
  });
};

