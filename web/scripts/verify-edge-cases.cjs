/**
 * Regression checks for damaged saves, date changes, lost drafts and backups, run in a real browser
 * against dist/. Build first: npm run build:fast
 */
const path = require('path');
const { launchBrowser } = require('../e2e/browser-pool.cjs');
const { startServer } = require('../e2e/server.cjs');

const wait = ms => new Promise(r => setTimeout(r, ms));
const day = n => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const STATE = o => JSON.stringify({ version: 4, learnerLevel: 'B2', placementDone: true, soundMuted: true, ...o });
const CARD = { cardId: 'colloc-1', dueDate: 1, repetitions: 1, interval: 1, easeFactor: 2.5, totalReviews: 1 };
const PROG = o => JSON.stringify({ xp: 10, streak: 30, lastActiveDate: day(0), lastQuestDate: day(0), quests: [], ...o });
const booted = () => !document.getElementById('boot');

const CASES = {
  'damaged notes and positions do not stop start-up': {
    seed: { eng_floating_bubble_pos: 'null', eng_floating_window_pos: '5', eng_floating_notes_v1: '[null,{"id":"a","content":"kept"}]' },
    run: async p => (await p.evaluate(booted)) && p.evaluate(() => FloatingNote.getInstance().notes.some(n => n.content === 'kept'))
  },
  'one bad record does not wipe progress': {
    seed: { STARK_ENG_STATE: STATE({ cardStates: { 'colloc-1': CARD, bad: null }, errorLedger: { records: { a: null } }, totalCardsReviewed: 77 }) },
    run: p => p.evaluate(() => { const s = StorageManager.loadState(); return s.totalCardsReviewed === 77 && !!s.cardStates['colloc-1']; })
  },
  'unreadable save falls back to the last good copy': {
    seed: { STARK_ENG_STATE: '{oops', STARK_ENG_STATE_LAST_GOOD: STATE({ totalCardsReviewed: 77 }) },
    run: p => p.evaluate(() => StorageManager.loadState().totalCardsReviewed === 77 && localStorage.STARK_ENG_STATE_DAMAGED === '{oops')
  },
  'damaged escape and log data open their screens': {
    seed: { eng_escape_path_progress_v1: '{}', eng_notification_logs: '{}' },
    run: async p => {
      for (const h of ['escape', 'settings']) {
        await p.evaluate(x => { location.hash = '#' + x; }, h);
        await wait(500);
        if (!(await p.evaluate(() => document.querySelector('#workspace-mount').innerText.trim().length > 40))) return false;
      }
      return true;
    }
  },
  'clock moved back keeps the streak': {
    seed: { eng_progression_v1: PROG({ lastActiveDate: day(1) }) },
    run: p => p.evaluate(() => { ProgressionEngine.addXP(5); return ProgressionEngine.getState().streak === 30; })
  },
  'broken streak shows 0': {
    seed: { eng_progression_v1: PROG({ lastActiveDate: day(-12) }) },
    run: p => p.evaluate(() => ProgressionEngine.getState().streak === 0)
  },
  'one missed day is forgiven': {
    seed: { eng_progression_v1: PROG({ lastActiveDate: day(-2) }) },
    run: p => p.evaluate(() => { ProgressionEngine.addXP(5); return ProgressionEngine.getState().streak === 31; })
  },
  'quests roll over while the app stays open': {
    run: p => p.evaluate(() => {
      const s = ProgressionEngine.getInstance().state;
      s.quests.forEach(q => { q.completed = true; });
      s.lastQuestDate = '2020-01-01';
      return ProgressionEngine.getState().quests.every(q => !q.completed);
    })
  },
  'a two-quest day survives a reload': {
    seed: { eng_progression_v1: PROG({ quests: [1, 2].map(i => ({ id: 'q' + i, title: 't', description: '', current: 1, target: 1, xpReward: 5, completed: true, category: 'srs' })) }) },
    run: p => p.evaluate(() => { const q = ProgressionEngine.getState().quests; return q.length === 2 && q[0].completed; })
  },
  'notification switch reaches the engine': {
    run: p => p.evaluate(() => { StorageManager.setNotificationsEnabled(false); return NotificationEngine.isEnabled() === false; })
  },
  'writing draft survives leaving, a level event and a reload': {
    hash: 'write',
    run: async p => {
      await p.evaluate(() => {
        document.querySelector('.btn-proceed-type').click();
        const e = document.querySelector('.copywork-input');
        e.value = 'half </textarea> done';
        e.dispatchEvent(new Event('input', { bubbles: true }));
        window.dispatchEvent(new CustomEvent('learner-level-change'));
      });
      const read = () => p.evaluate(() => {
        if (!document.querySelector('.copywork-input')) document.querySelector('.btn-proceed-type')?.click();
        return document.querySelector('.copywork-input')?.value;
      });
      const a = await read();
      await p.evaluate(() => { location.hash = '#tree'; });
      await wait(400);
      await p.evaluate(() => { location.hash = '#write'; });
      await wait(500);
      const b = await read();
      await p.reload();
      await wait(1000);
      return [a, b, await read()].every(v => v === 'half </textarea> done');
    }
  },
  'backup restores everything, and the import can be undone': {
    seed: { eng_progression_v1: PROG({ xp: 900 }), STARK_ENG_STATE: STATE({ cardStates: { 'colloc-1': CARD }, treeProgress: { n1: 60 } }) },
    run: p => p.evaluate(() => {
      const json = ProfileSyncEngine.exportProfile(false);
      localStorage.setItem('eng_progression_v1', '{"xp":1}');
      StorageManager.resetAll();
      const xp = () => JSON.parse(localStorage.eng_progression_v1).xp;
      const ok = StorageManager.importUnifiedProfile(json).success;
      const restored = xp() === 900 && StorageManager.loadState().treeProgress.n1 === 60;
      return ok && restored && ProfileSyncEngine.undoImport() && xp() === 1;
    })
  },
  'names and toasts are shown as text': {
    seed: { eng_user_name: '<IMG SRC=X ID=P>' },
    run: p => p.evaluate(() => {
      __singularityApp.showCompletionReceipt('x');
      NotificationEngine.showToast('<img id=q>', '<img id=q>');
      return !document.querySelector('#P,#p,#q');
    })
  },
  'high contrast applies before first paint': {
    seed: { eng_high_contrast: 'true' },
    run: p => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ink-primary').trim() === '#ffffff')
  },
  'failed start-up offers a repair that keeps progress': {
    seed: { eng_font: 'x', STARK_ENG_STATE: STATE({ totalCardsReviewed: 77 }) },
    breakBoot: true,
    run: async p => {
      if (!(await p.evaluate(() => !!document.querySelector('.boot-repair')))) return false;
      await p.evaluate(() => { sessionStorage.setItem('ok', '1'); document.querySelector('.boot-repair').click(); });
      await wait(1500);
      return (await p.evaluate(booted)) && p.evaluate(() => StorageManager.loadState().totalCardsReviewed === 77 && localStorage['rescued:eng_font'] === 'x');
    }
  }
};

(async () => {
  const server = await startServer({ mode: 'dist', webRoot: path.resolve(__dirname, '..') });
  const browser = await launchBrowser();
  const queue = Object.entries(CASES);
  let failed = 0;
  const worker = async () => {
    let next;
    while ((next = queue.shift())) {
      const [name, c] = next;
      const ctx = await browser.createBrowserContext();
      let ok = false;
      let note = '';
      try {
        const p = await ctx.newPage();
        await p.setViewport({ width: 375, height: 812 });
        const seed = {
          eng_onboarding_completed: 'true', eng_locale: 'en', eng_theme: 'dark', eng_master_muted: 'true',
          eng_guide_state_v1: JSON.stringify({ seenTips: [], unlockAll: true }), STARK_ENG_STATE: STATE({}), ...c.seed
        };
        await p.evaluateOnNewDocument((d, brk) => {
          if (!sessionStorage.seeded) {
            sessionStorage.seeded = '1';
            for (const k in d) localStorage.setItem(k, d[k]);
          }
          if (brk && !sessionStorage.ok) {
            const add = document.addEventListener;
            document.addEventListener = function (type, fn, o) {
              return add.call(this, type, type === 'DOMContentLoaded' ? () => { throw new Error('test: boot failure'); } : fn, o);
            };
          }
        }, seed, !!c.breakBoot);
        await p.goto(server.baseUrl + 'index.html' + (c.hash ? '#' + c.hash : ''), { waitUntil: 'domcontentloaded' });
        await wait(1200);
        ok = !!(await c.run(p));
      } catch (e) {
        note = ' ' + e.message;
      }
      if (!ok) failed++;
      console.log(`${ok ? '✓' : '✗ [FAIL]'} ${name}${note}`);
      await ctx.close();
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  await browser.close();
  await server.close();
  if (failed) process.exit(1);
  console.log('Edge cases verified.');
})();
