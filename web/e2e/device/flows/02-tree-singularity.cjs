'use strict';

const { sleep } = require('../driver.cjs');

module.exports = async function runFlow02(ctx) {
  const FLOW = '02-tree-singularity';
  const { page } = ctx;

  // 1. #tree Skill Deck & Constellation CTA -> Dossier -> Back
  await ctx.runCheck(FLOW, 'F02-01', 'Today/Skill Tree render, CTA touch target & dossier launch', 'logic-flaw', async () => {
    await ctx.navigateHash('#tree');
    await sleep(500);
    const probe = await ctx.probeLayoutAndTokens();
    const innerOverflowY = await page.evaluate(() => {
      const el = document.querySelector('.skill-tree-view');
      return el ? getComputedStyle(el).overflowY : 'none';
    });
    const ctaInfo = await page.evaluate(() => {
      const btn = document.querySelector('.deck-branch-card .btn-enter-dossier, .btn-enter-dossier, .constellation-node');
      if (!btn) return { found: false, w: 0, h: 0 };
      const r = btn.getBoundingClientRect();
      return { found: true, w: Math.round(r.width), h: Math.round(r.height), text: (btn.innerText || '').trim().slice(0, 30) };
    });

    let navigated = false;
    let returned = false;
    let uiBackReturned = false;
    if (ctaInfo.found) {
      await ctx.clickSelector('.deck-branch-card .btn-enter-dossier, .btn-enter-dossier', 500);
      const afterHash = await page.evaluate(() => window.location.hash);
      navigated = afterHash !== '#tree';
      if (navigated) {
        await ctx.clickSelector('.ios-back-bar .ios-back-btn', 400);
        uiBackReturned = (await page.evaluate(() => window.location.hash)) === '#tree';
        await ctx.clickSelector('.deck-branch-card .btn-enter-dossier, .btn-enter-dossier', 500);
        await ctx.pressBack();
        const backHash = await page.evaluate(() => window.location.hash);
        returned = backHash === '#tree';
      }
    }

    return {
      ok: probe.overflowPx <= 2 && probe.badTokens.length === 0 && ctaInfo.found && (!navigated || (returned && uiBackReturned)) && innerOverflowY === 'visible',
      detail: `overflow=${probe.overflowPx}px, innerOverflowY=${innerOverflowY}, cta=${JSON.stringify(ctaInfo)}, navigated=${navigated}, uiBackReturned=${uiBackReturned}, returned=${returned}`,
    };
  });

  // 2. #singularity 2D Canvas view
  await ctx.runCheck(FLOW, 'F02-02', 'Singularity canvas view render & zero overflow', 'ui-bug', async () => {
    await ctx.navigateHash('#singularity');
    await sleep(600);
    const probe = await ctx.probeLayoutAndTokens();
    const innerOverflowY = await page.evaluate(() => {
      const el = document.querySelector('.skill-tree-view');
      return el ? getComputedStyle(el).overflowY : 'none';
    });
    const hasCanvas = await page.evaluate(() => Boolean(document.querySelector('#canvas-2d, #canvas-container, .skill-tree-view')));
    await ctx.pressBack();
    return {
      ok: hasCanvas && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `hasCanvas=${hasCanvas}, overflow=${probe.overflowPx}px, badTokens=${probe.badTokens.join(',')}`,
    };
  });

  // 3. Skill Tree Deck view / node filter & zero NaN/undefined XP
  await ctx.runCheck(FLOW, 'F02-03', 'Skill Tree deck toggle, node interaction & XP telemetry', 'logic-flaw', async () => {
    await ctx.navigateHash('#tree');
    await sleep(450);
    const deckBtn = await ctx.clickSelector('.btn-view-skill-deck, .tree-deck-toggle, button[data-view="deck"]', 350);
    const probeDeck = await ctx.probeLayoutAndTokens();
    const nodeClick = await ctx.clickSelector('.constellation-node, .skill-deck-card, .btn-enter-dossier', 350);
    const probeAfter = await ctx.probeLayoutAndTokens();
    await ctx.navigateHash('#tree');
    return {
      ok: probeDeck.overflowPx <= 2 && probeDeck.badTokens.length === 0 && probeAfter.overflowPx <= 2 && probeAfter.badTokens.length === 0,
      detail: `deckBtn=${deckBtn.ok}, nodeClick=${nodeClick.ok}, overflow=${probeAfter.overflowPx}px, badTokens=${probeAfter.badTokens.join(',')}`,
    };
  });
};

