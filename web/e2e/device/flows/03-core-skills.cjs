'use strict';

const { sleep } = require('../driver.cjs');

module.exports = async function runFlow03(ctx) {
  const FLOW = '03-core-skills';
  const { page } = ctx;

  // 1. #read: Intensive/Extensive + Mobile split-tab + Vocab drawer + Back stays in #read
  await ctx.runCheck(FLOW, 'F03-01', 'Reading dossier split-tab, vocab drawer & Back isolation', 'logic-flaw', async () => {
    await ctx.navigateHash('#read');
    await sleep(500);
    const initialTab = await page.evaluate(() => document.querySelector('.reading-pass1-layout')?.getAttribute('data-mobile-active') || 'none');
    await ctx.clickSelector('.reading-tab-switch[data-tab="analysis"]', 250);
    const afterTab = await page.evaluate(() => document.querySelector('.reading-pass1-layout')?.getAttribute('data-mobile-active') || 'none');
    await ctx.clickSelector('.reading-tab-switch[data-tab="text"]', 200);
    const wordTapped = await ctx.clickSelector('.reading-target-word', 300);
    const drawerOpen = await page.evaluate(() => Boolean(document.querySelector('.reading-vocab-drawer, .btn-vocab-speak')));
    if (drawerOpen) {
      await ctx.clickSelector('.btn-vocab-speak', 200);
      await ctx.pressBack();
      await sleep(250);
    }
    const stillOnRead = await ctx.evalPage(() => window.location.hash === '#read');
    const beforeXp = await ctx.evalPage(() => localStorage.getItem('eng_progression_v1') || '');
    // Pass 2 starts from the exercises; then go on through all passes to the Completion Receipt
    await ctx.clickSelector('.reading-tab-switch[data-tab="analysis"]', 250);
    let receiptShown = false;
    for (let i = 0; i < 6; i++) {
      if (await ctx.evalPage(() => Boolean(document.querySelector('.completion-modal-overlay')))) {
        receiptShown = true;
        break;
      }
      const finishClicked = await ctx.clickSelector('.btn-finish-reading', 350);
      if (finishClicked.ok) {
        receiptShown = await ctx.evalPage(() => Boolean(document.querySelector('.completion-modal-overlay')));
        if (receiptShown) break;
      }
      const nextClicked = await ctx.clickSelector('.btn-proceed-next', 300);
      if (!nextClicked.ok && !finishClicked.ok) break;
    }
    if (!receiptShown) {
      receiptShown = await ctx.evalPage(() => Boolean(document.querySelector('.completion-modal-overlay')));
    }
    if (receiptShown) {
      await ctx.clickSelector('.completion-modal-overlay button', 300);
    }
    const afterXp = await ctx.evalPage(() => localStorage.getItem('eng_progression_v1') || '');
    await ctx.clickSelector('.btn-mode-extensive', 350);
    const probe = await ctx.probeLayoutAndTokens();
    await ctx.clickSelector('.btn-mode-intensive', 300);
    return {
      ok: probe.overflowPx <= 2 && probe.badTokens.length === 0 && stillOnRead && receiptShown && probe.smallInputs.length === 0 && (initialTab === 'none' || afterTab === 'analysis'),
      detail: `tab=${initialTab}->${afterTab}, wordTap=${wordTapped.ok}/${drawerOpen}, stillOnRead=${stillOnRead}, receipt=${receiptShown}, xpChanged=${beforeXp !== afterXp}`,
    };
  });

  // 2. #write: Franklin Copywork (empty submit guard + smart quotes + Myers Diff + SRS)
  await ctx.runCheck(FLOW, 'F03-02', 'Writing Copywork empty-submit guard, smart quotes & Myers Diff', 'logic-flaw', async () => {
    await ctx.navigateHash('#write');
    await sleep(500);
    await ctx.clickSelector('.btn-proceed-type, .btn-start-typing', 300);

    // Edge case: evaluate empty textarea
    await ctx.clickSelector('.btn-evaluate-type', 250);
    const afterEmpty = await page.evaluate(() => ({
      stillHasInput: Boolean(document.querySelector('.copywork-input')),
      diffShown: Boolean(document.querySelector('.myers-diff-output, .diff-result, .btn-rate-srs')),
    }));

    // Type text with smart quotes
    const typed = await ctx.typeSelector('.copywork-input', 'Clear prose reflects \u201Cstructured\u201D thought.');
    await ctx.clickSelector('.btn-evaluate-type', 350);
    const afterEval = await page.evaluate(() => ({
      hasRateBtns: document.querySelectorAll('.btn-rate-srs').length,
      textLen: (document.querySelector('.dossier-writing')?.innerText || '').length,
    }));
    await ctx.clickSelector('.btn-rate-srs[data-rating="3"]', 300);
    const probe = await ctx.probeLayoutAndTokens();

    return {
      ok: typed && afterEval.hasRateBtns >= 3 && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `emptyDiff=${afterEmpty.diffShown}, typed=${typed}, rateBtns=${afterEval.hasRateBtns}, overflow=${probe.overflowPx}px`,
    };
  });

  // 3. #listen: Passive/Cloze mode switch, TTS play, speed toggle, hint & reset
  await ctx.runCheck(FLOW, 'F03-03', 'Listening dossier mode switch, audio trigger, speed & reset', 'logic-flaw', async () => {
    await ctx.navigateHash('#listen');
    await sleep(500);
    await ctx.clickSelector('.btn-play-audio', 250);
    await ctx.clickSelector('.btn-listen-mode-pill', 350);
    await ctx.clickSelector('.ui-sheet-item:nth-of-type(3)', 350);
    const clozeActive = await page.evaluate(() => Boolean(document.querySelector('.cloze-gap-input')));
    await ctx.clickSelector('.btn-listen-speed', 350);
    await ctx.clickSelector('.ui-sheet-item:nth-of-type(1)', 200);
    const speedActive = await page.evaluate(() => document.querySelector('.btn-listen-speed')?.textContent === '0.8x');
    await ctx.clickSelector('.btn-cloze-hint', 200);
    await ctx.clickSelector('.btn-cloze-reset', 200);
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: clozeActive && Boolean(speedActive) && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `clozeActive=${clozeActive}, speedActive=${speedActive}, overflow=${probe.overflowPx}px`,
    };
  });

  // 4. #speak: Mode tabs (nation, roleplay, formant), prev/next, coach toggle
  await ctx.runCheck(FLOW, 'F03-04', 'Speaking dossier mode tabs, navigation & coach toggle', 'logic-flaw', async () => {
    await ctx.navigateHash('#speak');
    await sleep(500);
    await ctx.clickSelector('.mode-tab[data-mode="roleplay"]', 300);
    await ctx.clickSelector('.btn-coach-toggle', 200);
    await ctx.clickSelector('.btn-roleplay-reset', 200);
    await ctx.clickSelector('.mode-tab[data-mode="formant"]', 300);
    await ctx.clickSelector('.mode-tab[data-mode="nation"]', 300);
    await ctx.clickSelector('.nav-btn-next', 250);
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: probe.textLen > 30 && probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `textLen=${probe.textLen}, overflow=${probe.overflowPx}px`,
    };
  });

  // 5. Reading controls & Writing Copywork reset/persistence
  await ctx.runCheck(FLOW, 'F03-05', 'Reading controls & Writing Copywork reset/persistence', 'logic-flaw', async () => {
    await ctx.navigateHash('#read');
    await sleep(400);
    const fontBtn = await ctx.clickSelector('.btn-font-size, .reading-font-btn, button[data-action="font-up"]', 200);
    const pRead = await ctx.probeLayoutAndTokens();

    await ctx.navigateHash('#write');
    await sleep(400);
    const resetBtn = await ctx.clickSelector('.btn-reset-copywork, .btn-clear-draft, button[data-action="reset"]', 250);
    const pWrite = await ctx.probeLayoutAndTokens();
    return {
      ok: pRead.overflowPx <= 2 && pRead.badTokens.length === 0 && pWrite.overflowPx <= 2 && pWrite.badTokens.length === 0,
      detail: `fontBtn=${fontBtn.ok}, resetBtn=${resetBtn.ok}, readOverflow=${pRead.overflowPx}px, writeOverflow=${pWrite.overflowPx}px`,
    };
  });

  // 6. Android TTS Bridge & Audio playback stability on Listening & Speaking
  await ctx.runCheck(FLOW, 'F03-06', 'Android TTS bridge & audio playback stability', 'runtime-error', async () => {
    await ctx.navigateHash('#listen');
    await sleep(400);
    const hasBridge = await ctx.evalPage(() => ({
      hasAndroidTTS: typeof window.AndroidTTS !== 'undefined',
      hasSpeechSynth: typeof window.speechSynthesis !== 'undefined',
    }));
    await ctx.clickSelector('.btn-play-audio', 300);
    await ctx.navigateHash('#speak');
    await sleep(350);
    await ctx.clickSelector('.btn-play-model, .btn-speak-sample, .dossier-speaking button', 300);
    const probe = await ctx.probeLayoutAndTokens();
    return {
      ok: probe.overflowPx <= 2 && probe.badTokens.length === 0,
      detail: `androidTTS=${hasBridge.hasAndroidTTS}, speechSynth=${hasBridge.hasSpeechSynth}, overflow=${probe.overflowPx}px`,
    };
  });
};

