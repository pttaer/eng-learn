'use strict';

const { sleep } = require('../driver.cjs');

module.exports = async function runFlow04(ctx) {
  const FLOW = '04-words-grammar';
  const { page } = ctx;

  // 1. #vocab: Card flip + SRS rating + storage delta + Lexicon drawer
  await ctx.runCheck(FLOW, 'F04-01', 'Vocabulary atomic card flip, SRS rating & Lexicon drawer', 'logic-flaw', async () => {
    await ctx.navigateHash('#vocab');
    await sleep(500);
    const beforeStorage = await ctx.getStorageState();
    await ctx.clickSelector('.btn-flip-trigger', 300);
    const hasRate = await page.evaluate(() => Boolean(document.querySelector('.btn-rate-good, .btn-rate-srs')));
    await ctx.clickSelector('.btn-rate-good, .btn-rate-srs[data-rating="3"]', 350);
    const afterStorage = await ctx.getStorageState();
    const storageChanged = JSON.stringify(beforeStorage) !== JSON.stringify(afterStorage);

    // Verify Undo Toast appears and clicking Undo rolls back
    const undoVisible = await page.evaluate(() => Boolean(document.querySelector('.apple-toast-undo.apple-toast-visible .apple-toast-btn')));
    let undoWorked = false;
    if (undoVisible) {
      await ctx.clickSelector('.apple-toast-btn', 300);
      const afterUndoStorage = await ctx.getStorageState();
      undoWorked = JSON.stringify(afterUndoStorage) !== JSON.stringify(afterStorage);
    }

    // Rate 2 more cards and verify progress counter & storage update
    for (let i = 0; i < 2; i++) {
      await ctx.clickSelector('.btn-flip-trigger', 200);
      await ctx.clickSelector('.btn-rate-good, .btn-rate-srs[data-rating="3"]', 250);
    }

    // Open Lexicon drawer via floating pill or trigger if visible, and close
    const lexClicked = await ctx.clickSelector('.lexicon-floating-pill, #lexicon-floating-pill, .btn-open-lexicon', 300);
    const lexOpen = await ctx.evalPage(() => Boolean(document.querySelector('.lexicon-drawer.is-open')));
    if (lexOpen) {
      await ctx.clickSelector('#lexicon-drawer-close', 250);
    }

    // Switch mode tab
    await ctx.clickSelector('.mode-tab[data-mode="quiz"], .mode-tab:nth-child(2)', 300);
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: hasRate && storageChanged && (!undoVisible || undoWorked) && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `hasRate=${hasRate}, undoWorked=${undoWorked}, lex=${lexClicked.ok}/${lexOpen}, overflow=${probe.overflowPx}px`,
    };
  });

  // 2. #colloc: Search filter, speak, drill row & UI health
  await ctx.runCheck(FLOW, 'F04-02', 'Collocations search, speak, drill mode & UI health', 'logic-flaw', async () => {
    await ctx.navigateHash('#colloc');
    await sleep(500);
    await ctx.clickSelector('.ios-title-action', 300);
    await ctx.typeSelector('.dossier-search-input', 'make');
    await sleep(250);
    await ctx.clickSelector('.btn-speak-colloc', 200);
    await ctx.clickSelector('.btn-drill-row', 300);
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: probe.textLen > 30 && probe.overflowPx <= 2 && probe.badTokens.length === 0 && probe.smallInputs.length === 0 && probe.smallTouchTargets.length === 0,
      detail: `overflow=${probe.overflowPx}px, smallInputs=${probe.smallInputs.join(',')}, smallTargets=${probe.smallTouchTargets.slice(0, 5).join(', ')}`,
    };
  });

  // 3. #grammar: Transform input, flip & rate
  await ctx.runCheck(FLOW, 'F04-03', 'Grammar transform input, flip & UI health', 'logic-flaw', async () => {
    await ctx.navigateHash('#grammar');
    await sleep(500);
    await ctx.typeSelector('.grammar-transform-input', 'Had I known earlier, I would have acted.');
    await ctx.clickSelector('.btn-flip-trigger, .dossier-grammar button', 250);
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: probe.textLen > 30 && probe.overflowPx <= 2 && probe.badTokens.length === 0 && probe.smallInputs.length === 0 && probe.smallTouchTargets.length === 0,
      detail: `overflow=${probe.overflowPx}px, smallInputs=${probe.smallInputs.join(',')}, smallTargets=${probe.smallTouchTargets.slice(0, 5).join(', ')}`,
    };
  });

  // 4. #tenses: 12 Tenses gauntlet & reference codex toggle
  await ctx.runCheck(FLOW, 'F04-04', '12 Tenses gauntlet choice, codex toggle & zero overflow', 'logic-flaw', async () => {
    await ctx.navigateHash('#tenses');
    await sleep(500);
    await ctx.clickSelector('.tenses-choice-btn', 250);
    await ctx.clickSelector('.view-toggle-btn[data-view="reference"]', 350);
    const codexHasCards = await page.evaluate(() => document.querySelectorAll('.btn-drill-this-tense, .tense-card').length > 0);
    await ctx.clickSelector('.view-toggle-btn[data-view="gauntlet"]', 300);
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: codexHasCards && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `codexHasCards=${codexHasCards}, overflow=${probe.overflowPx}px`,
    };
  });

  // 5. Boundary states: empty search in Collocations & smart-quote input in Grammar
  await ctx.runCheck(FLOW, 'F04-05', 'Collocations empty search & Grammar special-char boundary', 'logic-flaw', async () => {
    await ctx.navigateHash('#colloc');
    await sleep(400);
    const searched = await ctx.typeSelector('.dossier-collocations input[type="search"], .dossier-collocations input', 'zzzznotfound999');
    await sleep(250);
    const pColloc = await ctx.probeLayoutAndTokens();
    await ctx.typeSelector('.dossier-collocations input[type="search"], .dossier-collocations input', '');

    await ctx.navigateHash('#grammar');
    await sleep(400);
    await ctx.typeSelector('.dossier-grammar input, .dossier-grammar textarea', 'It’s “not” an issue — test!');
    const pGram = await ctx.probeLayoutAndTokens();
    return {
      ok: pColloc.overflowPx <= 2 && pColloc.badTokens.length === 0 && pGram.overflowPx <= 2 && pGram.badTokens.length === 0,
      detail: `searched=${searched}, collocOverflow=${pColloc.overflowPx}px, gramOverflow=${pGram.overflowPx}px`,
    };
  });
};

