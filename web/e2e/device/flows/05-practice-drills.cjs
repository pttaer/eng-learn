'use strict';

const { sleep } = require('../driver.cjs');

module.exports = async function runFlow05(ctx) {
  const FLOW = '05-practice-drills';
  const { page } = ctx;

  // 1. #habits: Mission Log / Habits toggle & persistence
  await ctx.runCheck(FLOW, 'F05-01', 'Habits mission log render & interaction', 'logic-flaw', async () => {
    await ctx.navigateHash('#habits');
    await sleep(500);
    await ctx.clickSelector('#workspace-mount button, #workspace-mount input[type="checkbox"]', 250);
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: probe.textLen > 20 && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `textLen=${probe.textLen}, overflow=${probe.overflowPx}px`,
    };
  });

  // 2. #blitz: 60-Second Blitz start, answer flow & clean exit
  await ctx.runCheck(FLOW, 'F05-02', 'Blitz dossier start, answer & exit guard', 'logic-flaw', async () => {
    await ctx.navigateHash('#blitz');
    await sleep(500);
    await ctx.clickSelector('.blitz-dossier-shell button', 300);
    const probe = await ctx.probeLayoutAndTokens();
    // Exit blitz cleanly so exit-guard modal does not block subsequent flows
    await ctx.pressBack();
    await sleep(250);
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const exitBtn = btns.find((b) => /^exit$/i.test((b.innerText || '').trim()));
      if (exitBtn) exitBtn.click();
    });
    await sleep(300);
    return {
      ok: probe.textLen > 20 && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `textLen=${probe.textLen}, overflow=${probe.overflowPx}px`,
    };
  });

  // 3. #mediate: Mediation empty submit guard, exemplar toggle, draft eval
  await ctx.runCheck(FLOW, 'F05-03', 'Mediation empty-submit guard, exemplar & evaluation', 'logic-flaw', async () => {
    await ctx.navigateHash('#mediate');
    await sleep(500);
    await ctx.clickSelector('#btn-evaluate', 250);
    await ctx.clickSelector('#btn-exemplar', 250);
    await ctx.typeSelector('#mediation-textarea', 'In summary, the proposal balances cost efficiency with long-term sustainability for the team.');
    await ctx.clickSelector('#btn-evaluate', 350);
    const feedbackText = await page.evaluate(() => (document.querySelector('#mediation-feedback-console')?.innerText || '').trim());
    await ctx.clickSelector('#btn-reset', 200);
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: feedbackText.length > 0 && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `feedbackLen=${feedbackText.length}, overflow=${probe.overflowPx}px`,
    };
  });

  // 4. #drills: Empty check guard + pick option + check + back to sets
  await ctx.runCheck(FLOW, 'F05-04', 'Drills empty-check guard, pick option, check & back', 'logic-flaw', async () => {
    await ctx.navigateHash('#drills');
    await sleep(500);
    await ctx.clickSelector('.drill-card[data-action="open"]', 350);
    // Edge case: check with 0 answers selected
    await ctx.clickSelector('[data-action="check"]', 250);
    const afterEmptyCheck = await page.evaluate(() => Boolean(document.querySelector('[data-action="reset"]')));
    await ctx.clickSelector('.drill-option', 200);
    await ctx.clickSelector('[data-action="check"]', 300);
    await ctx.clickSelector('[data-action="reset"]', 250);
    await ctx.clickSelector('[data-action="back"]', 250);
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: probe.textLen > 30 && probe.overflowPx <= 2 && probe.badTokens.length === 0 && probe.smallTouchTargets.length === 0,
      detail: `emptyCheckScored=${afterEmptyCheck}, overflow=${probe.overflowPx}px, smallTargets=${probe.smallTouchTargets.slice(0, 5).join(', ')}`,
    };
  });

  await ctx.runCheck(FLOW, 'F05-05', 'Escape Path, Sounds & Email Builder deep interactions & UI health', 'ui-bug', async () => {
    const subResults = [];

    // #escape
    await ctx.navigateHash('#escape');
    await sleep(450);
    await ctx.typeSelector('#deslop-textarea', 'Empirical evidence demonstrates substantial systemic impact.');
    await ctx.clickSelector('.drills-dossier button[data-action], .btn-evaluate-deslop, .drills-dossier button', 250);
    const pEsc = await ctx.probeLayoutAndTokens();
    subResults.push({ h: '#escape', ok: pEsc.overflowPx <= 2 && pEsc.badTokens.length === 0 && pEsc.smallInputs.length === 0, smallTargets: pEsc.smallTouchTargets.slice(0, 4) });

    // #sounds
    await ctx.navigateHash('#sounds');
    await sleep(450);
    await ctx.clickSelector('.sound-tile', 200);
    await ctx.clickSelector('[data-word]', 200);
    const pSnd = await ctx.probeLayoutAndTokens();
    subResults.push({ h: '#sounds', ok: pSnd.overflowPx <= 2 && pSnd.badTokens.length === 0, smallTargets: pSnd.smallTouchTargets.slice(0, 4) });

    // #email
    await ctx.navigateHash('#email');
    await sleep(450);
    await ctx.typeSelector('#email-draft', 'Dear Team, please find the updated schedule attached.');
    await ctx.clickSelector('[data-clear]', 200);
    const draftCleared = await page.evaluate(() => (document.querySelector('#email-draft')?.value || '') === '');
    const pEm = await ctx.probeLayoutAndTokens();
    subResults.push({ h: '#email', ok: draftCleared && pEm.overflowPx <= 2 && pEm.badTokens.length === 0 && pEm.smallInputs.length === 0, smallTargets: pEm.smallTouchTargets.slice(0, 4) });

    const allOk = subResults.every((r) => r.ok && r.smallTargets.length === 0);
    return {
      ok: allOk,
      detail: JSON.stringify(subResults),
    };
  });

  // 6. Blitz/Drills Android Back exit cleanup (no stuck modal/overlay)
  await ctx.runCheck(FLOW, 'F05-06', 'Blitz/Drills Back exit cleanup & no stuck overlays', 'logic-flaw', async () => {
    await ctx.navigateHash('#blitz');
    await sleep(400);
    await ctx.clickSelector('.btn-start-blitz, .blitz-start-btn', 350);
    await ctx.pressBack();
    await sleep(300);
    await ctx.clickSelector('#hud-confirm-dialog .btn-confirm-proceed', 300);
    await ctx.navigateHash('#tree');
    await sleep(350);
    const stuckBackdrop = await ctx.evalPage(() => {
      const els = Array.from(document.querySelectorAll('.modal-backdrop, .completion-modal-overlay, .ios-hub-help-overlay, #hud-confirm-dialog, #hud-status-dialog'));
      return els.filter((el) => {
        const st = window.getComputedStyle(el);
        return st.display !== 'none' && st.visibility !== 'hidden';
      }).length;
    });
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: stuckBackdrop === 0 && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `stuckBackdrop=${stuckBackdrop}, overflow=${probe.overflowPx}px`,
    };
  });
};

