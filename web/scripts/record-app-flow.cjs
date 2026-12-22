// web/scripts/record-app-flow.cjs
// Records a comprehensive automated mobile walkthrough of English Singularity (MP4/WebM)
// covering all active 4-tab hubs, 17 child workspaces, interactive sub-tabs, modals, drawers,
// Beat 1 onboarding/locked states, tip auto-dismiss edge cases, and invalid-hash fallbacks.
//
// Usage:
//   npm run record:flow
//   npm run record:flow -- --mode=full --theme=dark --locale=en --format=mp4
//   npm run record:flow -- --mode=unlocked --theme=light --locale=vi
//   npm run record:flow -- --mode=beat1 --theme=dark --locale=en
//   npm run record:flow -- --width=360 --height=800 --tips=hide --shots=true

const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawnSync } = require('child_process');

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const clean = arg.replace(/^--/, '');
    const [k, v] = clean.split('=');
    return [k, v ?? 'true'];
  })
);

const MODE = ['human', 'full', 'unlocked', 'beat1'].includes(args.mode) ? args.mode : 'human';
const THEME = args.theme === 'light' ? 'light' : 'dark';
const LOCALE = args.locale === 'vi' ? 'vi' : 'en';
const FORMAT = args.format === 'webm' ? 'webm' : 'mp4';
// Even dimensions keep H.264 yuv420p happy; DPR=1 prevents Chrome screencast 2x corner cropping.
const rawW = Math.max(320, Number(args.width) || 376);
const rawH = Math.max(568, Number(args.height) || 812);
const WIDTH = rawW % 2 === 0 ? rawW : rawW + 1;
const HEIGHT = rawH % 2 === 0 ? rawH : rawH + 1;
const DPR = Number(args.dpr) || 1;
const SAVE_SHOTS = args.shots === 'true';
const SHOW_TIPS = args.tips === 'show';
const PORT = Number(args.port) || 4215;

const CHROME_PATH = process.env.PUPPETEER_EXECUTABLE_PATH || [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => fs.existsSync(p)) || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const DIST_DIR = path.join(__dirname, '../dist');
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const OUT_DIR = path.resolve(__dirname, `../recordings/${stamp}-${MODE}-${THEME}-${LOCALE}`);

const ALL_TIP_IDS = [
  'read', 'write', 'listen', 'speak', 'mediate',
  'drills', 'escape', 'sounds', 'email',
  'vocab', 'colloc', 'grammar', 'tenses', 'blitz',
  'analytics', 'habits', 'cockpit', 'srs-flip',
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function createStaticServer() {
  return http.createServer((req, res) => {
    let reqPath = (req.url || '/').split('?')[0];
    if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
    const filePath = path.join(DIST_DIR, reqPath);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
      return;
    }
    const indexFallback = path.join(DIST_DIR, 'index.html');
    if (fs.existsSync(indexFallback)) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(indexFallback).pipe(res);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('dist/ not found. Run npm run build:fast first.');
  });
}

function findFfmpeg() {
  const probe = spawnSync(process.platform === 'win32' ? 'where' : 'which', ['ffmpeg'], { encoding: 'utf8' });
  if (probe.status === 0 && probe.stdout) {
    return probe.stdout.trim().split(/\r?\n/)[0].trim();
  }
  return null;
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function scrollToBottom(page, opts = {}) {
  const {
    selector = null,
    returnToTop = false,
    safetyCap = 4200,
    swipeMs = 520,
    pauseMs = 420,
  } = opts;

  await page.evaluate(async (sel, retTop, cap, sMs, pMs) => {
    const isScrollable = (el) => el && el.scrollHeight > el.clientHeight + 24;
    let scroller = null;
    if (sel) {
      const candidate = document.querySelector(sel);
      if (isScrollable(candidate)) scroller = candidate;
    }
    if (!scroller) {
      scroller = Array.from(document.querySelectorAll('.modal-scroll-body, .progression-modal-card, [role="dialog"] .modal-content, .dossier-workspace, .ios-hub-shell, main, .app-scroll-container'))
        .find((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && getComputedStyle(el).overflowY !== 'hidden' && isScrollable(el);
        }) || document.scrollingElement;
    }
    if (!isScrollable(scroller)) return;

    const maxTarget = Math.min(scroller.scrollHeight - scroller.clientHeight, cap);
    const stepSize = Math.max(260, Math.round(scroller.clientHeight * 0.72));
    const h = window.innerHeight;
    const baseX = Math.round(window.innerWidth * 0.56);

    const doDrag = (toY, dur, label, fy0, fy1, arcX) => new Promise((resolve) => {
      const start = scroller.scrollTop;
      const delta = toY - start;
      if (Math.abs(delta) < 12) { resolve(); return; }
      const drag = window.__recStartDrag?.(baseX, fy0, label);
      setTimeout(() => {
        const t0 = performance.now();
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          const curX = baseX + Math.round(Math.sin(p * Math.PI) * arcX);
          scroller.scrollTop = start + delta * eased;
          window.__recMoveDrag?.(drag, curX, Math.round(fy0 + (fy1 - fy0) * eased));
          if (p < 1) requestAnimationFrame(tick);
          else setTimeout(() => { window.__recEndDrag?.(drag); resolve(); }, 100);
        };
        requestAnimationFrame(tick);
      }, 90);
    });

    let guard = 0;
    while (scroller.scrollTop < maxTarget - 8 && guard < 12) {
      const next = Math.min(maxTarget, scroller.scrollTop + stepSize);
      const pct = Math.round((next / Math.max(1, scroller.scrollHeight - scroller.clientHeight)) * 100);
      await doDrag(next, sMs, `Swipe ↓ (${pct}%)`, Math.round(h * 0.72), Math.round(h * 0.28), -12);
      await new Promise((r) => setTimeout(r, pMs));
      guard++;
    }

    if (retTop && scroller.scrollTop > 12) {
      await doDrag(0, Math.min(680, Math.max(420, Math.round(scroller.scrollTop * 0.45))), 'Swipe ↑ (Top)', Math.round(h * 0.30), Math.round(h * 0.74), 10);
      await new Promise((r) => setTimeout(r, 200));
    }
  }, selector, returnToTop, safetyCap, swipeMs, pauseMs);
}

async function smoothScroll(page, maxPx = 650, downMs = 650, upMs = 450) {
  await scrollToBottom(page, { safetyCap: maxPx, swipeMs: downMs, pauseMs: 260, returnToTop: upMs > 0 });
}

async function waitForRouteSettled(page, expectedHash, maxMs = 900) {
  const prevLen = await page.evaluate(() => (document.body.innerText || '').trim().length);
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    const ok = await page.evaluate((exp, prev) => {
      const h = location.hash || '(root)';
      const hashOk = exp === '' ? (h === '(root)' || h === '#tree') : h === exp;
      const len = (document.body.innerText || '').trim().length;
      return hashOk && len >= 20 && (len !== prev || performance.now() > 0);
    }, expectedHash, prevLen);
    if (ok && Date.now() - t0 >= 140) return;
    await wait(40);
  }
}

async function collectHealthMetrics(page) {
  return page.evaluate(() => {
    const doc = document.documentElement;
    const bodyText = (document.body.innerText || '').trim();

    const buttons = Array.from(document.querySelectorAll('button, a, [role="button"]')).filter((el) => {
      const rect = el.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden';
    });
    const smallTargets = buttons
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          label: (el.innerText || el.getAttribute('aria-label') || el.className || '').toString().trim().slice(0, 32),
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        };
      })
      .filter((b) => b.w < 44 || b.h < 44);

    const smallInputs = Array.from(document.querySelectorAll('input, select, textarea'))
      .filter((el) => {
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && getComputedStyle(el).visibility !== 'hidden';
      })
      .map((el) => ({
        tag: el.tagName,
        fontSize: parseFloat(getComputedStyle(el).fontSize),
      }))
      .filter((i) => i.fontSize < 16);

    const badTokens = [];
    if (/\bNaN\s*%/.test(bodyText)) badTokens.push('NaN%');
    if (/\bundefined\b/.test(bodyText)) badTokens.push('undefined');
    if (bodyText.includes('[object Object]')) badTokens.push('[object Object]');

    const truncatedRows = Array.from(document.querySelectorAll('.ios-row-subtitle, .ios-row-title'))
      .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2)
      .map((el) => (el.textContent || '').trim().slice(0, 36));

    const openOverlays = Array.from(document.querySelectorAll('.ios-advisor-popup, .fb-menu-drawer-overlay, .ios-hub-help-overlay'))
      .filter((el) => getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden')
      .map((el) => el.className.split(' ')[0]);

    return {
      hash: location.hash || '(root)',
      overflow: doc.scrollWidth > doc.clientWidth,
      scrollWidth: doc.scrollWidth,
      clientWidth: doc.clientWidth,
      textLength: bodyText.length,
      smallTargetCount: smallTargets.length,
      smallTargets: smallTargets.slice(0, 5),
      smallInputCount: smallInputs.length,
      smallInputs: smallInputs.slice(0, 5),
      badTokens,
      truncatedRowCount: truncatedRows.length,
      truncatedRows: truncatedRows.slice(0, 5),
      openOverlays,
    };
  });
}

async function dismissOpenOverlays(page) {
  const closed = await page.evaluate(() => {
    const pick = document.querySelector('.ios-hub-help-ok, .ios-hub-help-close, .multi-skill-modal-overlay .btn-close, [role="dialog"] button[aria-label*="Close"], [role="dialog"] button[aria-label*="Đóng"]');
    if (pick && pick.getBoundingClientRect().width > 0) {
      window.__recShowTapEl?.(pick, 'Close');
      return 'btn';
    }
    const drawer = document.querySelector('.fb-menu-drawer-overlay');
    if (drawer) {
      window.__recShowTapAt?.(Math.round(window.innerWidth - 20), Math.round(window.innerHeight * 0.5), 'Tap outside to close');
      return 'drawer';
    }
    return null;
  });
  if (closed) await wait(200);
  await page.evaluate(() => {
    document.querySelectorAll('.ios-hub-help-ok, .ios-hub-help-close').forEach((el) => el.click());
    const drawer = document.querySelector('.fb-menu-drawer-overlay');
    if (drawer) drawer.click();
    document.querySelectorAll('#skill-node-modal, .progression-modal-overlay, .completion-modal-overlay, .mistake-vault-overlay, .commute-audio-overlay, .floating-note-panel .fn-close, .multi-skill-modal-overlay .btn-close').forEach((el) => {
      if (el.classList.contains('fn-close') || el.classList.contains('btn-close')) el.click();
      else el.remove();
    });
  });
}

async function showNavTapForHash(page, hash) {
  const hit = await page.evaluate((h) => {
    const clean = (h || 'tree').replace(/^#/, '');
    const navMap = {
      tree: ['today', 'hôm nay', 'tree'],
      skills: ['skills', 'kỹ năng'],
      words: ['words', 'từ'],
      me: ['profile', 'me', 'cá nhân'],
    };
    const exact = document.querySelector(
      `[data-route="${clean}"], [data-row-id="${clean}"], [data-tab="${clean}"], a[href="#${clean}"]`
    );
    if (exact && exact.getBoundingClientRect().width > 0 && exact.getBoundingClientRect().height > 0) {
      exact.scrollIntoView({ block: 'center', behavior: 'instant' });
      const label = (exact.getAttribute('aria-label') || exact.textContent || clean).replace(/\s+/g, ' ').trim().slice(0, 26);
      window.__recShowTapEl?.(exact, label);
      return label;
    }
    const labels = navMap[clean];
    if (labels) {
      const btn = Array.from(document.querySelectorAll('nav button, .mobile-bottom-nav button, .ios-tab-bar button, .ios-bottom-nav button, button[aria-label]')).find((b) => {
        const r = b.getBoundingClientRect();
        if (r.width === 0 || r.height === 0 || r.top < window.innerHeight * 0.75) return false;
        const txt = ((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')).toLowerCase();
        return labels.some((l) => txt.includes(l));
      });
      if (btn) {
        const label = (btn.textContent || btn.getAttribute('aria-label') || clean).replace(/\s+/g, ' ').trim().slice(0, 24);
        window.__recShowTapEl?.(btn, label);
        return label;
      }
    }
    window.__recShowStep?.(`Open #${clean}`);
    return null;
  }, hash);
  if (hit) await wait(240);
}

async function installTapOverlay(page) {
  await page.evaluateOnNewDocument(() => {
    window.__recStats = { taps: 0, drags: 0 };

    const getRoot = () => {
      let root = document.getElementById('__rec_hud_root__');
      if (!root) {
        root = document.createElement('div');
        root.id = '__rec_hud_root__';
        root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;overflow:hidden;';
        document.documentElement.appendChild(root);
      }
      return root;
    };

    const ensure = () => {
      if (!document.getElementById('__rec_tap_style__')) {
        const style = document.createElement('style');
        style.id = '__rec_tap_style__';
        style.textContent = `
          @keyframes __rec_ripple {
            0% { transform: translate(-50%, -50%) scale(0.45); opacity: 1; }
            100% { transform: translate(-50%, -50%) scale(2.4); opacity: 0; }
          }
          .__rec_tap_dot {
            position: fixed;
            width: 28px;
            height: 28px;
            border-radius: 50%;
            background: rgba(250, 204, 21, 0.95);
            border: 3px solid #0f172a;
            box-shadow: 0 0 0 3px rgba(250, 204, 21, 0.45), 0 4px 14px rgba(0, 0, 0, 0.6);
            transform: translate(-50%, -50%);
            pointer-events: none;
            z-index: 2147483647;
          }
          .__rec_tap_ring {
            position: fixed;
            width: 34px;
            height: 34px;
            border-radius: 50%;
            border: 3px solid #facc15;
            pointer-events: none;
            z-index: 2147483646;
            animation: __rec_ripple 0.58s ease-out forwards;
          }
          .__rec_drag_trail {
            position: fixed;
            border-radius: 999px;
            background: rgba(250, 204, 21, 0.55);
            box-shadow: 0 0 8px rgba(250, 204, 21, 0.45);
            pointer-events: none;
            z-index: 2147483645;
          }
          .__rec_tap_label {
            position: fixed;
            left: 50%;
            top: 8px;
            transform: translateX(-50%);
            padding: 4px 11px;
            border-radius: 999px;
            background: rgba(15, 23, 42, 0.94);
            border: 1px solid rgba(250, 204, 21, 0.85);
            color: #fef08a;
            font: 700 11px/1.2 system-ui, -apple-system, sans-serif;
            letter-spacing: 0.01em;
            white-space: nowrap;
            max-width: 92vw;
            overflow: hidden;
            text-overflow: ellipsis;
            pointer-events: none;
            z-index: 2147483647;
          }
        `;
        (document.head || document.documentElement).appendChild(style);
      }
      return getRoot();
    };

    const showBanner = (text) => {
      const root = ensure();
      let pill = document.getElementById('__rec_tap_label__');
      if (!pill) {
        pill = document.createElement('div');
        pill.id = '__rec_tap_label__';
        pill.className = '__rec_tap_label';
        root.appendChild(pill);
      }
      pill.textContent = text;
    };

    const showTapAt = (x, y, label) => {
      const root = ensure();
      window.__recStats.taps += 1;
      const dot = document.createElement('div');
      dot.className = '__rec_tap_dot';
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      root.appendChild(dot);

      const ring = document.createElement('div');
      ring.className = '__rec_tap_ring';
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      root.appendChild(ring);

      if (label) showBanner(label);
      setTimeout(() => { dot.remove(); ring.remove(); }, 620);
    };

    window.__recShowStep = (stepName) => showBanner(stepName);
    window.__recShowTapAt = (x, y, label) => showTapAt(x, y, label);
    window.__recStartDrag = (x, y, label) => {
      const root = ensure();
      window.__recStats.drags += 1;
      if (label) showBanner(label);
      const trail = document.createElement('div');
      trail.className = '__rec_drag_trail';
      trail.style.left = `${x - 5}px`;
      trail.style.top = `${y - 5}px`;
      trail.style.width = '10px';
      trail.style.height = '10px';
      root.appendChild(trail);

      const dot = document.createElement('div');
      dot.className = '__rec_tap_dot';
      dot.style.left = `${x}px`;
      dot.style.top = `${y}px`;
      root.appendChild(dot);
      return { dot, trail, x0: x, y0: y };
    };
    window.__recMoveDrag = (drag, x, y) => {
      if (!drag) return;
      drag.dot.style.left = `${x}px`;
      drag.dot.style.top = `${y}px`;
      const minX = Math.min(drag.x0, x) - 5;
      const minY = Math.min(drag.y0, y) - 5;
      const w = Math.max(10, Math.abs(x - drag.x0) + 10);
      const h = Math.max(10, Math.abs(y - drag.y0) + 10);
      drag.trail.style.left = `${minX}px`;
      drag.trail.style.top = `${minY}px`;
      drag.trail.style.width = `${w}px`;
      drag.trail.style.height = `${h}px`;
    };
    window.__recEndDrag = (drag) => {
      if (!drag) return;
      drag.dot.style.transition = 'opacity 0.2s ease';
      drag.trail.style.transition = 'opacity 0.25s ease';
      drag.dot.style.opacity = '0';
      drag.trail.style.opacity = '0';
      setTimeout(() => { drag.dot.remove(); drag.trail.remove(); }, 260);
    };
    window.__recShowTapEl = (el, customLabel) => {
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = Math.round(r.left + r.width / 2);
      const y = Math.round(r.top + r.height / 2);
      const text = customLabel || (el.getAttribute('aria-label') || el.textContent || el.className || 'tap').toString().replace(/\s+/g, ' ').trim().slice(0, 34);
      showTapAt(x, y, `Tap: ${text}`);
    };

    document.addEventListener('click', (e) => {
      const target = e.target;
      if (e.clientX > 0 || e.clientY > 0) {
        const text = (target?.getAttribute?.('aria-label') || target?.textContent || '').toString().replace(/\s+/g, ' ').trim().slice(0, 30);
        showTapAt(e.clientX, e.clientY, text ? `Tap: ${text}` : '');
      }
    }, true);
  });
}

async function clickFirstMatch(page, selectors) {
  const found = await page.evaluate((sels) => {
    for (const sel of sels) {
      const el = document.querySelector(sel);
      if (el && el.getBoundingClientRect().width > 0) {
        el.scrollIntoView({ block: 'center', behavior: 'instant' });
        window.__recShowTapEl?.(el);
        return sel;
      }
    }
    return null;
  }, selectors);
  if (!found) return null;
  await wait(280);
  return page.evaluate((sel) => {
    const el = document.querySelector(sel);
    if (el) el.click();
    return sel;
  }, found);
}

async function clickByText(page, selector, pattern) {
  const matched = await page.evaluate((sel, pat) => {
    const re = new RegExp(pat, 'i');
    const el = Array.from(document.querySelectorAll(sel)).find((n) => {
      const r = n.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && re.test((n.textContent || '').trim());
    });
    if (!el) return null;
    el.scrollIntoView({ block: 'center', behavior: 'instant' });
    const label = (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 32);
    window.__recShowTapEl?.(el, label);
    return label;
  }, selector, pattern);
  if (!matched) return null;
  await wait(280);
  await page.evaluate((sel, pat) => {
    const re = new RegExp(pat, 'i');
    const el = Array.from(document.querySelectorAll(sel)).find((n) => {
      const r = n.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && re.test((n.textContent || '').trim());
    });
    if (el) el.click();
  }, selector, pattern);
  return matched;
}

async function seedStorage(page, opts) {
  await page.evaluate((o) => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem('eng_theme', o.theme);
    localStorage.setItem('theme', o.theme);
    localStorage.setItem('eng_locale', o.locale);
    localStorage.setItem('singularity_locale', o.locale);
    localStorage.setItem('eng_notifications_enabled', 'false');
    if (o.onboardingCompleted) {
      localStorage.setItem('eng_onboarding_completed', 'true');
      localStorage.setItem('singularity_onboarding_completed', 'true');
      localStorage.setItem('singularity_tour_completed', 'true');
    }
    if (o.unlocked) {
      localStorage.setItem('eng_guide_state_v1', JSON.stringify({
        unlockAll: true,
        seenTips: o.seenTips || [],
        celebratedTier: 3,
        celebratedPacks: ['words', 'skills', 'labs'],
        acknowledgedUnlocks: [],
        dismissedWelcome: true,
        unlockedPacks: ['words', 'skills', 'labs'],
        completedSessions: 10,
      }));
    } else if (o.seenTips && o.seenTips.length) {
      localStorage.setItem('eng_guide_state_v1', JSON.stringify({
        unlockAll: false,
        seenTips: o.seenTips,
        celebratedTier: 1,
        celebratedPacks: [],
        acknowledgedUnlocks: [],
        dismissedWelcome: false,
        unlockedPacks: [],
        completedSessions: 0,
      }));
    }
    localStorage.setItem('STARK_ENG_STATE', JSON.stringify({
      placementDone: Boolean(o.placementDone),
      soundMuted: true,
      learnerLevel: 'B2',
    }));
  }, opts);
}

async function recordStep(page, results, shotsDir, name, hash, action, scrollOpts) {
  const stepStart = Date.now();
  if (hash !== null) {
    await showNavTapForHash(page, hash);
    await page.evaluate((h) => { window.location.hash = h; }, hash);
    await waitForRouteSettled(page, hash, 900);
    await wait(450);
  }

  await page.evaluate((t, stepName) => {
    document.documentElement.setAttribute('data-theme', t);
    document.documentElement.style.colorScheme = t;
    window.__recShowStep?.(stepName);
  }, THEME, name);

  let note = '';
  let forceWarn = false;
  if (action) {
    const out = await action();
    if (out && typeof out === 'object') {
      note = out.note || '';
      forceWarn = Boolean(out.warn);
    } else if (typeof out === 'string') {
      note = out;
    }
  }

  const metrics = await collectHealthMetrics(page);
  if (SAVE_SHOTS) {
    await page.screenshot({ path: path.join(shotsDir, `${name}.png`), fullPage: false });
  }
  if (scrollOpts) {
    await smoothScroll(page, scrollOpts.maxPx, scrollOpts.downMs || 650, scrollOpts.upMs || 450);
  }

  const expectedRoute = hash === null ? null : (hash === '' ? '(root)' : hash);
  const hashMismatch = expectedRoute !== null
    && !(expectedRoute === '(root)' && (metrics.hash === '(root)' || metrics.hash === '#tree'))
    && metrics.hash !== expectedRoute;
  const hasIssue = forceWarn
    || hashMismatch
    || metrics.overflow
    || metrics.textLength < 20
    || metrics.smallTargetCount > 0
    || metrics.smallInputCount > 0
    || metrics.badTokens.length > 0;
  const status = hasIssue ? 'WARN' : 'PASS';

  const entry = {
    step: name,
    durationMs: Date.now() - stepStart,
    status,
    note,
    hashMismatch,
    ...metrics,
  };
  results.push(entry);

  const flags = [
    hashMismatch ? `HASH_MISMATCH(want=${expectedRoute},got=${metrics.hash})` : '',
    metrics.overflow ? `OVERFLOW(${metrics.scrollWidth}/${metrics.clientWidth})` : '',
    metrics.smallTargetCount ? `smallBtn=${metrics.smallTargetCount}` : '',
    metrics.smallInputCount ? `smallInput=${metrics.smallInputCount}` : '',
    metrics.truncatedRowCount ? `trunc=${metrics.truncatedRowCount}` : '',
    metrics.badTokens.length ? `bad=${metrics.badTokens.join(',')}` : '',
    note,
  ].filter(Boolean).join(' · ');

  console.log(`  [${status}] ${name.padEnd(28)} hash=${metrics.hash.padEnd(11)} text=${String(metrics.textLength).padStart(4)}${flags ? '  ' + flags : ''}`);
  return entry;
}

async function runBeat1Phase(page, baseUrl, results, shotsDir) {
  console.log('\n[phase] Beat 1 — First-run Onboarding & Locked States');
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await seedStorage(page, { theme: THEME, locale: LOCALE, onboardingCompleted: false, placementDone: false, unlocked: false });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await wait(380);

  await recordStep(page, results, shotsDir, 'b1-01-onboarding', null, async () => {
    const hasDialog = await page.evaluate(() => Boolean(document.querySelector('[role="dialog"], .onboarding-checkin-overlay, .onboarding-overlay')));
    return { note: hasDialog ? 'onboarding=shown' : 'onboarding=missing', warn: !hasDialog };
  });

  // Dismiss onboarding cleanly for Beat 1 Today check
  await clickByText(page, 'button', 'Skip|Bỏ qua|Later|Để sau|Close|Đóng|Start|Bắt đầu');
  await wait(500);
  await page.evaluate(() => {
    localStorage.setItem('eng_onboarding_completed', 'true');
    localStorage.setItem('singularity_onboarding_completed', 'true');
    document.querySelectorAll('.onboarding-checkin-overlay, .onboarding-overlay').forEach((el) => el.remove());
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await wait(320);

  await recordStep(page, results, shotsDir, 'b1-02-today-locked', '', async () => {
    const fakePct = await page.evaluate(() => (document.body.innerText || '').includes('24/48'));
    return { note: fakePct ? 'FAKE_24_48_DETECTED' : 'honest_0pct', warn: fakePct };
  });

  await recordStep(page, results, shotsDir, 'b1-03-skills-locked', '#skills', async () => {
    const hasLock = await page.evaluate(() => Boolean(document.querySelector('.ios-locked-card')));
    return { note: hasLock ? 'locked_card=shown' : 'locked_card=missing', warn: !hasLock };
  });

  await recordStep(page, results, shotsDir, 'b1-04-words-locked', '#words', async () => {
    const hasLock = await page.evaluate(() => Boolean(document.querySelector('.ios-locked-card')));
    return { note: hasLock ? 'locked_card=shown' : 'locked_card=missing', warn: !hasLock };
  });

  await recordStep(page, results, shotsDir, 'b1-05-me-locked', '#me');
}

async function runUnlockedPhase(page, baseUrl, results, shotsDir) {
  console.log('\n[phase] Unlocked — Full 4-Tab IA, All 17 Routes, Modals, Drawers & Edge Cases');
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await seedStorage(page, {
    theme: THEME,
    locale: LOCALE,
    onboardingCompleted: true,
    placementDone: true,
    unlocked: true,
    seenTips: SHOW_TIPS ? [] : ALL_TIP_IDS,
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await wait(380);

  // 1. Today (Deck -> Star Map -> Node Modal -> back to Deck)
  await recordStep(page, results, shotsDir, '01-today-deck', '');
  await recordStep(page, results, shotsDir, '02-today-starmap', null, async () => {
    const tab = await clickFirstMatch(page, ['[data-view-mode="map"]', '.btn-view-mode-pill']);
    if (!tab) return 'view-tab=none';
    if (tab === '.btn-view-mode-pill') {
      await wait(350);
      await clickByText(page, 'button', 'Star Map|Bản đồ sao|Map');
    }
    await wait(650);
    const hasSvg = await page.evaluate(() => Boolean(document.querySelector('.skyrim-constellation-stage svg')));
    return { note: hasSvg ? 'starmap=rendered' : 'starmap=missing', warn: !hasSvg };
  });
  await recordStep(page, results, shotsDir, '03-today-node-modal', null, async () => {
    const tapped = await page.evaluate(() => {
      const node = document.querySelector('.constellation-node');
      if (!node) return false;
      window.__recShowTapEl?.(node, 'Star Node');
      return true;
    });
    if (tapped) {
      await wait(280);
      await page.evaluate(() => {
        document.querySelector('.constellation-node')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      });
    }
    await wait(450);
    const modalOpen = await page.evaluate(() => Boolean(document.querySelector('#skill-node-modal')));
    return { note: tapped && modalOpen ? 'node_modal=open' : 'node_modal=skip' };
  });
  await dismissOpenOverlays(page);
  await wait(250);

  // 2. Slide Menu Drawer (open -> inspect -> close via backdrop)
  await recordStep(page, results, shotsDir, '04-slide-menu-drawer', null, async () => {
    const opened = await clickFirstMatch(page, ['.btn-hud-drawer-menu']);
    await wait(400);
    const ok = await page.evaluate(() => Boolean(document.querySelector('.fb-menu-drawer.is-open, .fb-menu-drawer')));
    return { note: opened && ok ? 'drawer=open' : 'drawer=missing', warn: !ok };
  });
  await page.evaluate(() => {
    window.__recShowTapAt?.(Math.round(window.innerWidth - 20), Math.round(window.innerHeight * 0.5), 'Tap outside to close');
  });
  await wait(240);
  await page.evaluate(() => { document.querySelector('.fb-menu-drawer-overlay')?.click(); });
  await wait(350);

  // 3. Skills Hub + ? help popup
  await recordStep(page, results, shotsDir, '05-skills-hub', '#skills', null, { maxPx: 420, downMs: 550, upMs: 350 });
  await recordStep(page, results, shotsDir, '06-skills-help-popup', null, async () => {
    const opened = await clickFirstMatch(page, ['.ios-hub-help-btn']);
    await wait(400);
    const ok = await page.evaluate(() => Boolean(document.querySelector('.ios-hub-help-overlay')));
    return { note: opened && ok ? 'help=open' : 'help=missing', warn: !ok };
  });
  await dismissOpenOverlays(page);
  await wait(250);

  // 4. All 9 Skills & Practice Labs routes + interactive tabs
  await recordStep(page, results, shotsDir, '07-read', '#read', null, { maxPx: 500, downMs: 550, upMs: 350 });
  await recordStep(page, results, shotsDir, '08-read-exercises', null, async () => {
    const label = await clickByText(page, 'button', 'Analysis|Exercises|Phân tích|Bài tập');
    await wait(450);
    return label ? `tab=${label}` : 'tab=none';
  });
  await recordStep(page, results, shotsDir, '09-write', '#write', null, { maxPx: 420, downMs: 500, upMs: 350 });
  await recordStep(page, results, shotsDir, '10-write-rewrite', null, async () => {
    const label = await clickByText(page, 'button, [role="tab"]', '2\\.\\s*Rewrite|Viết lại');
    await wait(450);
    return { note: label ? `tab=${label}` : 'tab=none', warn: !label };
  });
  await recordStep(page, results, shotsDir, '11-listen', '#listen', null, { maxPx: 300, downMs: 400, upMs: 300 });
  await recordStep(page, results, shotsDir, '12-speak', '#speak', null, { maxPx: 400, downMs: 500, upMs: 350 });
  await recordStep(page, results, shotsDir, '13-mediate', '#mediate', null, { maxPx: 380, downMs: 450, upMs: 300 });
  await recordStep(page, results, shotsDir, '14-drills-list', '#drills', null, { maxPx: 320, downMs: 400, upMs: 300 });
  await recordStep(page, results, shotsDir, '15-drills-runner', null, async () => {
    const label = await clickByText(page, 'button', '^Start$|^Bắt đầu$');
    await wait(550);
    return label ? `started=${label}` : 'started=none';
  });
  await recordStep(page, results, shotsDir, '16-escape', '#escape', null, { maxPx: 360, downMs: 450, upMs: 300 });
  await recordStep(page, results, shotsDir, '17-sounds-ipa', '#sounds', null, { maxPx: 480, downMs: 550, upMs: 350 });
  await recordStep(page, results, shotsDir, '18-sounds-world-englishes', null, async () => {
    const label = await clickByText(page, 'button', 'World Englishes|Giọng');
    await wait(450);
    return label ? `tab=${label}` : 'tab=none';
  });
  await recordStep(page, results, shotsDir, '19-email', '#email', async () => {
    await clickFirstMatch(page, ['.phrase-tile', '.email-tile', '[data-tile]']);
    await wait(300);
    return 'tile_checked';
  }, { maxPx: 400, downMs: 450, upMs: 300 });

  // 5. Words Hub + Mistake Vault + all 5 Lexicon/Grammar routes
  await recordStep(page, results, shotsDir, '20-words-hub', '#words');
  await recordStep(page, results, shotsDir, '21-mistake-vault', null, async () => {
    const clicked = await clickFirstMatch(page, ['[data-row-id="mistake-vault"]']);
    await wait(450);
    const ok = await page.evaluate(() => Boolean(document.querySelector('.mistake-vault-overlay, [role="dialog"]')));
    return { note: clicked && ok ? 'vault=open' : 'vault=skip' };
  });
  await dismissOpenOverlays(page);
  await wait(250);

  await recordStep(page, results, shotsDir, '22-vocab', '#vocab', async () => {
    await clickFirstMatch(page, ['.atomic-card', '.flashcard', '.srs-card']);
    await wait(350);
    return 'card_tap';
  });
  await recordStep(page, results, shotsDir, '23-colloc', '#colloc');
  await recordStep(page, results, shotsDir, '24-colloc-lexicon', null, async () => {
    const label = await clickByText(page, 'button', 'Full Lexicon|Từ điển|Toàn bộ');
    await wait(550);
    return label ? `tab=${label}` : 'tab=none';
  });
  await recordStep(page, results, shotsDir, '25-grammar', '#grammar');
  await recordStep(page, results, shotsDir, '26-grammar-12-tenses', '#tenses');
  await recordStep(page, results, shotsDir, '27-blitz-intro', '#blitz');
  await recordStep(page, results, shotsDir, '28-blitz-active', null, async () => {
    const label = await clickByText(page, 'button', 'Start|Bắt đầu');
    await wait(500);
    return { note: label ? `started=${label}` : 'started=none', warn: !label };
  });

  // Verify Blitz exit guard protects active sprint, then explicitly exit to #me
  await recordStep(page, results, shotsDir, '28b-blitz-exit-guard', null, async () => {
    await page.evaluate(() => { window.location.hash = '#me'; });
    await wait(450);
    const guardShown = await page.evaluate(() => /exit speed blitz|thoát/i.test(document.body.innerText || ''));
    return { note: guardShown ? 'exit_guard=shown' : 'exit_guard=missing', warn: !guardShown };
  });
  await clickByText(page, 'button', '^Exit$|^Thoát$');
  await wait(600);

  // 6. Profile / Me Hub + ProgressionModal + Quick Skill Check + Notes + Commute Audio
  await recordStep(page, results, shotsDir, '29-me-hub', '#me', async () => {
    await page.evaluate(async () => {
      const rail = document.querySelector('.ios-quick-rail');
      if (!rail || rail.scrollWidth <= rail.clientWidth + 10) return;
      const rect = rail.getBoundingClientRect();
      const y = Math.round(rect.top + rect.height / 2);
      const dragRail = (targetLeft, dur, label, fx0, fx1) => new Promise((resolve) => {
        const start = rail.scrollLeft;
        const delta = targetLeft - start;
        const t0 = performance.now();
        const dot = window.__recStartDrag?.(fx0, y, label);
        const tick = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          rail.scrollLeft = start + delta * eased;
          window.__recMoveDrag?.(dot, Math.round(fx0 + (fx1 - fx0) * eased), y);
          if (p < 1) requestAnimationFrame(tick);
          else {
            window.__recEndDrag?.(dot);
            resolve();
          }
        };
        requestAnimationFrame(tick);
      });
      await dragRail(rail.scrollWidth, 550, 'Swipe ← Tools', Math.round(rect.right - 36), Math.round(rect.left + 48));
      await new Promise((r) => setTimeout(r, 320));
      await dragRail(0, 450, 'Swipe → Tools', Math.round(rect.left + 48), Math.round(rect.right - 36));
      await new Promise((r) => setTimeout(r, 200));
    });
    return 'rail_scrolled';
  });
  await recordStep(page, results, shotsDir, '30-progression-modal', null, async () => {
    const clicked = await clickFirstMatch(page, ['.ios-profile-hero']);
    await wait(450);
    const ok = await page.evaluate(() => Boolean(document.querySelector('[role="dialog"]')));
    return { note: clicked && ok ? 'progression=open' : 'progression=skip' };
  });
  await dismissOpenOverlays(page);
  await wait(250);

  await recordStep(page, results, shotsDir, '31-quick-skill-check', null, async () => {
    const clicked = await clickFirstMatch(page, ['.me-primary-cta']);
    await wait(450);
    const ok = await page.evaluate(() => Boolean(document.querySelector('[role="dialog"]')));
    return { note: clicked && ok ? 'quiz=open' : 'quiz=skip' };
  });
  await page.evaluate(() => {
    document.querySelectorAll('[role="dialog"] button[aria-label*="Close"], [role="dialog"] button[aria-label*="Đóng"], .multi-skill-modal-overlay .btn-close, .ios-hub-help-close').forEach((el) => el.click());
  });
  await wait(250);
  await dismissOpenOverlays(page);

  await recordStep(page, results, shotsDir, '32-floating-notes', null, async () => {
    const clicked = await clickFirstMatch(page, ['[data-rail-id="quick-notes"]']);
    await wait(450);
    const open = await page.evaluate(() => Boolean(document.querySelector('#fn-btn-turn-off, #floating-note-textarea, .floating-note-panel')));
    return { note: clicked && open ? 'notes=open' : 'notes=skip', warn: !(clicked && open) };
  });
  await clickFirstMatch(page, ['#fn-btn-turn-off']);
  await wait(350);

  await recordStep(page, results, shotsDir, '33-analytics', '#analytics', null, { maxPx: 550, downMs: 550, upMs: 350 });
  await recordStep(page, results, shotsDir, '34-habits', '#habits', async () => {
    const label = await clickByText(page, 'button', '^02$');
    await wait(300);
    return label ? `day=${label}` : 'day=01';
  });
  await recordStep(page, results, shotsDir, '35-cockpit-passage', '#cockpit');
  await recordStep(page, results, shotsDir, '36-cockpit-questions', null, async () => {
    const label = await clickByText(page, 'button', 'Questions|Câu hỏi');
    await wait(450);
    return label ? `tab=${label}` : 'tab=none';
  });
  await recordStep(page, results, shotsDir, '37-settings-hub', '#settings');
  await recordStep(page, results, shotsDir, '38-settings-subpage', null, async () => {
    const clicked = await clickByText(page, '.settings-container button, .ios-grouped-row, [role="button"]', 'Appearance|Giao diện|Level|Trình độ');
    await wait(400);
    return { note: clicked ? `subpage=${clicked.slice(0, 22)}` : 'subpage=skip', warn: !clicked };
  });
  await recordStep(page, results, shotsDir, '39-placement-quiz', '#placement');
  await dismissOpenOverlays(page);

  // 7. Edge Cases: Tip Auto-Dismiss on Scroll, Route-Change Tip Cleanup & Invalid Hash Fallback
  console.log('\n[phase] Edge Cases — Tip Scroll Auto-Dismiss, Route Switch Cleanup & 404 Hash');
  await page.evaluate(() => {
    const raw = JSON.parse(localStorage.getItem('eng_guide_state_v1') || '{}');
    raw.seenTips = [];
    localStorage.setItem('eng_guide_state_v1', JSON.stringify(raw));
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await wait(250);

  await recordStep(page, results, shotsDir, 'edge-01-tip-scroll-dismiss', '#sounds', async () => {
    await wait(350);
    const before = await page.evaluate(() => Boolean(document.querySelector('.ios-advisor-popup')));
    await smoothScroll(page, 260, 420, 220);
    await wait(220);
    const after = await page.evaluate(() => Boolean(document.querySelector('.ios-advisor-popup')));
    const ok = before && !after;
    return { note: `before=${before},after=${after}`, warn: !ok };
  });

  await recordStep(page, results, shotsDir, 'edge-02-tip-route-cleanup', null, async () => {
    await page.evaluate(() => { window.location.hash = '#read'; });
    await wait(650);
    await page.evaluate(() => { window.location.hash = '#write'; });
    await wait(600);
    const tipInfo = await page.evaluate(() => ({
      count: document.querySelectorAll('.ios-advisor-popup').length,
      title: (document.querySelector('.ios-advisor-popup .ios-hub-help-title')?.textContent || '').trim(),
    }));
    const ok = tipInfo.count <= 1 && !/reading/i.test(tipInfo.title);
    return { note: `tips=${tipInfo.count},title=${tipInfo.title.slice(0, 22)}`, warn: !ok };
  });
  await dismissOpenOverlays(page);

  await recordStep(page, results, shotsDir, 'edge-03-invalid-hash', null, async () => {
    await page.evaluate(() => { window.location.hash = '#nonexistent-route-404'; });
    await wait(700);
    const landed = await page.evaluate(() => Boolean(document.querySelector('.skill-tree-view, .workout-banner')));
    return { note: landed ? 'fallback=today' : 'fallback=missing', warn: !landed };
  });
}

async function humanType(page, selector, text, charDelayMs = 45) {
  const ok = await clickFirstMatch(page, [selector]);
  if (!ok) return false;
  await wait(140);
  await page.evaluate((sel, val) => {
    window.__recShowStep?.(`Typing: "${val.slice(0, 26)}${val.length > 26 ? '…' : ''}"`);
    const el = document.querySelector(sel);
    if (el) el.focus();
  }, selector, text);
  await page.type(selector, text, { delay: charDelayMs });
  await wait(260);
  return true;
}

async function tapBottomTab(page, tabName) {
  const patterns = {
    today: ['today', 'hôm nay'],
    skills: ['skills', 'kỹ năng'],
    words: ['words', 'từ'],
    profile: ['profile', 'me', 'cá nhân'],
  };
  const keys = patterns[tabName.toLowerCase()] || [tabName.toLowerCase()];
  const hit = await page.evaluate((ks) => {
    const btn = Array.from(document.querySelectorAll('nav button, .mobile-bottom-nav button, .ios-tab-bar button, .ios-bottom-nav button, button')).find((b) => {
      const r = b.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.top < window.innerHeight * 0.78) return false;
      const txt = ((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')).toLowerCase();
      return ks.some((k) => txt.includes(k));
    });
    if (!btn) return null;
    const label = (btn.textContent || btn.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 20);
    window.__recShowTapEl?.(btn, label);
    return label;
  }, keys);
  if (!hit) return null;
  await wait(260);
  await page.evaluate((ks) => {
    const btn = Array.from(document.querySelectorAll('nav button, .mobile-bottom-nav button, .ios-tab-bar button, .ios-bottom-nav button, button')).find((b) => {
      const r = b.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.top < window.innerHeight * 0.78) return false;
      const txt = ((b.textContent || '') + ' ' + (b.getAttribute('aria-label') || '')).toLowerCase();
      return ks.some((k) => txt.includes(k));
    });
    if (btn) btn.click();
  }, keys);
  await wait(550);
  return hit;
}

async function tapBackBar(page) {
  const clicked = await clickFirstMatch(page, ['.ios-back-btn', '[aria-label^="Back to"]', '[aria-label^="Quay lại"]']);
  if (clicked) await wait(450);
  return Boolean(clicked);
}

async function humanStep(page, results, shotsDir, name, thought, action) {
  const stepStart = Date.now();
  await page.evaluate((label) => window.__recShowStep?.(label), thought);
  let outcome = { note: '', warn: false };
  if (action) {
    const raw = await action();
    if (raw && typeof raw === 'object') outcome = { note: raw.note || '', warn: Boolean(raw.warn) };
    else if (typeof raw === 'string') outcome = { note: raw, warn: false };
  }
  const metrics = await collectHealthMetrics(page);
  if (SAVE_SHOTS) {
    await page.screenshot({ path: path.join(shotsDir, `${name}.png`), fullPage: false });
  }
  const hasIssue = outcome.warn
    || metrics.overflow
    || metrics.textLength < 20
    || metrics.smallTargetCount > 0
    || metrics.smallInputCount > 0
    || metrics.badTokens.length > 0;
  const status = hasIssue ? 'WARN' : 'PASS';
  const entry = { step: name, thought, durationMs: Date.now() - stepStart, status, note: outcome.note, ...metrics };
  results.push(entry);

  const flags = [
    metrics.overflow ? `OVERFLOW(${metrics.scrollWidth}/${metrics.clientWidth})` : '',
    metrics.smallTargetCount ? `smallBtn=${metrics.smallTargetCount}` : '',
    metrics.smallInputCount ? `smallInput=${metrics.smallInputCount}` : '',
    metrics.truncatedRowCount ? `trunc=${metrics.truncatedRowCount}` : '',
    metrics.badTokens.length ? `bad=${metrics.badTokens.join(',')}` : '',
    outcome.note,
  ].filter(Boolean).join(' · ');
  console.log(`  [${status}] ${name.padEnd(26)} hash=${metrics.hash.padEnd(10)} ${thought}${flags ? `  [${flags}]` : ''}`);
  return entry;
}

async function runHumanJourney(page, baseUrl, results, shotsDir) {
  console.log('\n[phase] Human Journey — Real thumb taps, typing, reading & mind-changes (no hash teleports)');
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await seedStorage(page, {
    theme: THEME,
    locale: LOCALE,
    onboardingCompleted: true,
    placementDone: true,
    unlocked: true,
    seenTips: SHOW_TIPS ? [] : ALL_TIP_IDS,
  });
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 25000 }).catch(() => {});
  await wait(700);
  await page.evaluate((t) => {
    document.documentElement.setAttribute('data-theme', t);
    document.documentElement.style.colorScheme = t;
  }, THEME);

  // 1. Land on Today, read goal, explore Star Map FULLY (scroll to bottom + rotate constellation + tap a star)
  await humanStep(page, results, shotsDir, 'h-01-today-check', 'Check Today goal', async () => {
    await wait(850);
    await scrollToBottom(page, { returnToTop: true, swipeMs: 460, pauseMs: 300 });
    return 'read_daily_plan';
  });
  await humanStep(page, results, shotsDir, 'h-02-explore-starmap', 'Explore full Star Map', async () => {
    const tab = await clickFirstMatch(page, ['[data-view-mode="map"]']);
    if (!tab) return { note: 'map_tab=missing', warn: true };
    await wait(700);
    // Scroll ALL the way down through the Star Map & branch grid below it
    await scrollToBottom(page, { returnToTop: false, swipeMs: 520, pauseMs: 450 });
    // Rotate to the next constellation so the viewer sees it switch
    await clickFirstMatch(page, ['.btn-skyrim-next']);
    await wait(650);
    await scrollToBottom(page, { returnToTop: true, swipeMs: 460, pauseMs: 320 });
    const node = await page.evaluate(() => Boolean(document.querySelector('.constellation-node')));
    if (node) {
      await page.evaluate(() => {
        const n = document.querySelector('.constellation-node');
        n?.scrollIntoView({ block: 'center', behavior: 'instant' });
        window.__recShowTapEl?.(n, 'Star Node');
      });
      await wait(280);
      await page.evaluate(() => document.querySelector('.constellation-node')?.dispatchEvent(new MouseEvent('click', { bubbles: true })));
      await wait(650);
      await scrollToBottom(page, { selector: '#skill-node-modal .modal-scroll-body, #skill-node-modal', returnToTop: false, swipeMs: 420, pauseMs: 350 });
      await wait(450);
      await dismissOpenOverlays(page);
      await wait(280);
    }
    return { note: node ? 'starmap_full+rotate+node' : 'starmap_no_node', warn: !node };
  });

  // 1b. Tap 3D Core view on Today so all 3 view modes are verified
  await humanStep(page, results, shotsDir, 'h-02b-today-3d-core', 'Peek 3D Core view', async () => {
    const tab3d = await clickFirstMatch(page, ['[data-view-mode="3d"]']);
    if (!tab3d) return { note: '3d_tab=missing', warn: true };
    await wait(900);
    await scrollToBottom(page, { returnToTop: true, swipeMs: 420, pauseMs: 280, safetyCap: 1000 });
    await clickFirstMatch(page, ['[data-view-mode="deck"]']);
    await wait(350);
    return '3d_core_peeked';
  });

  // 2. Tap Skills tab -> tap ? to understand the tab -> scroll ALL the way down Skills
  await humanStep(page, results, shotsDir, 'h-03-skills-explore', 'Open Skills & scroll all', async () => {
    const tab = await tapBottomTab(page, 'skills');
    if (!tab) return { note: 'skills_tab=missing', warn: true };
    await wait(500);
    await clickFirstMatch(page, ['.ios-hub-help-btn']);
    await wait(900);
    await dismissOpenOverlays(page);
    await wait(300);
    await scrollToBottom(page, { returnToTop: true, swipeMs: 520, pauseMs: 400 });
    return 'help_read+full_scroll';
  });

  // 3a. Reading: open Reading -> scroll passage & controls -> Back
  await humanStep(page, results, shotsDir, 'h-03a-reading-try', 'Try Reading passage', async () => {
    const opened = await clickFirstMatch(page, ['[data-row-id="read"]']);
    if (!opened) return { note: 'read_row=missing', warn: true };
    await wait(650);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 480, pauseMs: 320, safetyCap: 1600 });
    const back = await tapBackBar(page);
    return { note: `back=${back}`, warn: !back };
  });

  // 3b. Listening: open Listening -> scroll audio player & controls -> Back
  await humanStep(page, results, shotsDir, 'h-03b-listening-try', 'Try Listening dictation', async () => {
    const opened = await clickFirstMatch(page, ['[data-row-id="listen"]']);
    if (!opened) return { note: 'listen_row=missing', warn: true };
    await wait(650);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 480, pauseMs: 320, safetyCap: 1600 });
    const back = await tapBackBar(page);
    return { note: `back=${back}`, warn: !back };
  });

  // 3c. Speaking: open Speaking -> scroll 4-3-2 prompt -> Back
  await humanStep(page, results, shotsDir, 'h-03c-speaking-try', 'Try Speaking 4-3-2', async () => {
    const opened = await clickFirstMatch(page, ['[data-row-id="speak"]']);
    if (!opened) return { note: 'speak_row=missing', warn: true };
    await wait(650);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 480, pauseMs: 320, safetyCap: 1600 });
    const back = await tapBackBar(page);
    return { note: `back=${back}`, warn: !back };
  });

  // 3d. Mediation: open Mediation -> scroll scenario -> Back
  await humanStep(page, results, shotsDir, 'h-03d-mediation-try', 'Try Mediation task', async () => {
    const opened = await clickFirstMatch(page, ['[data-row-id="mediate"]']);
    if (!opened) return { note: 'mediate_row=missing', warn: true };
    await wait(650);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 480, pauseMs: 320, safetyCap: 1600 });
    const back = await tapBackBar(page);
    return { note: `back=${back}`, warn: !back };
  });

  // 3. Writing: scroll 1. Read to bottom -> tap 2. Rewrite -> type sentence -> scroll 3. Compare to bottom -> Back
  await humanStep(page, results, shotsDir, 'h-04-writing-try', 'Read, rewrite & compare', async () => {
    const opened = await clickFirstMatch(page, ['[data-row-id="write"]']);
    if (!opened) return { note: 'write_row=missing', warn: true };
    await wait(700);
    await scrollToBottom(page, { returnToTop: true, swipeMs: 500, pauseMs: 360 });
    await clickByText(page, 'button[role="tab"], .copywork-stepper-grid button', '2\\.\\s*Rewrite|Viết lại');
    await wait(450);
    const typed = await humanType(page, '.copywork-input', 'Over five years, clear goals helped our team deliver faster.', 30);
    await wait(500);
    await clickByText(page, 'button[role="tab"], .copywork-stepper-grid button', '3\\.\\s*Compare|So sánh');
    await wait(600);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 480, pauseMs: 400 });
    const back = await tapBackBar(page);
    return { note: `typed=${typed},back=${back}`, warn: !typed || !back };
  });

  // 4. Drills: open a drill set -> pick an answer -> check -> scroll ALL feedback -> Back
  await humanStep(page, results, shotsDir, 'h-05-drills-answer', 'Try drill & scroll feedback', async () => {
    const opened = await clickFirstMatch(page, ['[data-row-id="drills"]']);
    if (!opened) return { note: 'drills_row=missing', warn: true };
    await wait(650);
    const started = await clickByText(page, 'button', '^Start$|^Bắt đầu$');
    await wait(550);
    const picked = await clickFirstMatch(page, ['.drill-option']);
    await wait(320);
    const checked = await clickFirstMatch(page, ['[data-action="check"]']);
    await wait(650);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 480, pauseMs: 350, safetyCap: 1800 });
    const back = await tapBackBar(page);
    return { note: `start=${Boolean(started)},pick=${Boolean(picked)},check=${Boolean(checked)},back=${back}`, warn: !started || !picked };
  });

  // 5. Sounds & Accents: scroll full Sounds -> switch World Englishes -> US -> Ghost Words -> Reveal -> Back
  await humanStep(page, results, shotsDir, 'h-06-sounds-accents', 'Scroll IPA & World Eng', async () => {
    const opened = await clickFirstMatch(page, ['[data-row-id="sounds"]']);
    if (!opened) return { note: 'sounds_row=missing', warn: true };
    await wait(600);
    await scrollToBottom(page, { returnToTop: true, swipeMs: 460, pauseMs: 280, safetyCap: 1400 });
    await clickFirstMatch(page, ['[data-action="tab"][data-value="accents"]']);
    await wait(550);
    await clickFirstMatch(page, ['.quadrant-btn[data-accent="us"]']);
    await wait(450);
    await clickFirstMatch(page, ['.world-mode-btn[data-mode="ghosts"]']);
    await wait(400);
    await clickFirstMatch(page, ['.demask-toggle-btn']);
    await wait(450);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 460, pauseMs: 300, safetyCap: 1400 });
    const back = await tapBackBar(page);
    return { note: `back=${back}`, warn: !back };
  });

  // 5a. Escape Path: open Escape Path -> scroll -> Back
  await humanStep(page, results, shotsDir, 'h-06a-escape-try', 'Try Escape Path lab', async () => {
    const opened = await clickFirstMatch(page, ['[data-row-id="escape"]']);
    if (!opened) return { note: 'escape_row=missing', warn: true };
    await wait(600);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 460, pauseMs: 300, safetyCap: 1500 });
    const back = await tapBackBar(page);
    return { note: `back=${back}`, warn: !back };
  });

  // 5b. Email Builder: open Email Builder -> scroll -> Back
  await humanStep(page, results, shotsDir, 'h-06b-email-try', 'Try Email Builder lab', async () => {
    const opened = await clickFirstMatch(page, ['[data-row-id="email"]']);
    if (!opened) return { note: 'email_row=missing', warn: true };
    await wait(600);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 460, pauseMs: 300, safetyCap: 1500 });
    const back = await tapBackBar(page);
    return { note: `back=${back}`, warn: !back };
  });

  // 6. Words tab -> Vocabulary -> scroll -> Back
  await humanStep(page, results, shotsDir, 'h-06c-vocab-try', 'Try Vocabulary deck', async () => {
    const tab = await tapBottomTab(page, 'words');
    if (!tab) return { note: 'words_tab=missing', warn: true };
    await wait(500);
    const opened = await clickFirstMatch(page, ['[data-row-id="vocab"]']);
    if (!opened) return { note: 'vocab_row=missing', warn: true };
    await wait(650);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 460, pauseMs: 300, safetyCap: 1400 });
    const back = await tapBackBar(page);
    return { note: `back=${back}`, warn: !back };
  });

  // 6a. Grammar & 12 Tenses: open Grammar -> scroll -> Back
  await humanStep(page, results, shotsDir, 'h-06d-grammar-try', 'Try Grammar & Tenses', async () => {
    const opened = await clickFirstMatch(page, ['[data-row-id="grammar"]']);
    if (!opened) return { note: 'grammar_row=missing', warn: true };
    await wait(650);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 460, pauseMs: 300, safetyCap: 1500 });
    const back = await tapBackBar(page);
    return { note: `back=${back}`, warn: !back };
  });

  // 6b. Collocations -> Full Lexicon -> search "pay" -> scroll results -> Back
  await humanStep(page, results, shotsDir, 'h-07-words-search', 'Search "pay" & browse', async () => {
    const opened = await clickFirstMatch(page, ['[data-row-id="colloc"]']);
    if (!opened) return { note: 'colloc_row=missing', warn: true };
    await wait(550);
    await clickByText(page, 'button', 'Browse All|Full Lexicon|Tra cứu|Từ điển|Toàn bộ');
    await wait(600);
    const typed = await humanType(page, '.dossier-search-input', 'pay', 110);
    await wait(750);
    const countMatch = await page.evaluate(() => {
      const m = (document.body.innerText || '').match(/(\d+)\s*[-–]\s*(\d+)\s*\/\s*(\d+)/);
      return m ? Number(m[2]) : (document.querySelectorAll('.lexicon-item, .collocation-card').length || 0);
    });
    await scrollToBottom(page, { returnToTop: false, swipeMs: 480, pauseMs: 350, safetyCap: 1500 });
    const back = await tapBackBar(page);
    return { note: `typed=${typed},matches=${countMatch},back=${back}`, warn: !typed || countMatch === 0 || !back };
  });

  // 6c. Mistake Vault (if unlocked/visible on Words tab — opens as modal overlay)
  await humanStep(page, results, shotsDir, 'h-07b-mistake-vault', 'Check Mistake Vault', async () => {
    const opened = await clickFirstMatch(page, ['[data-row-id="mistake-vault"]']);
    if (!opened) return { note: 'mistake_vault=hidden_or_locked', warn: false };
    await wait(600);
    await scrollToBottom(page, { selector: '.modal-scroll-body, [role="dialog"]', returnToTop: false, swipeMs: 460, pauseMs: 300, safetyCap: 1200 });
    let closed = await dismissOpenOverlays(page);
    await wait(250);
    if (!closed) {
      closed = await tapBackBar(page);
    }
    const backOnWords = await page.evaluate(() => Boolean(document.querySelector('[data-row-id="colloc"]')));
    return { note: `closed=${Boolean(closed)},on_words=${backOnWords}`, warn: !backOnWords };
  });

  // 7. Blitz: start sprint -> answer 1 question -> try leaving mid-run -> confirm Exit
  await humanStep(page, results, shotsDir, 'h-08-blitz-mindchange', 'Try Blitz, then leave', async () => {
    const opened = await clickFirstMatch(page, ['[data-row-id="blitz"]']);
    if (!opened) return { note: 'blitz_row=missing', warn: true };
    await wait(650);
    await clickByText(page, 'button', 'Start|Bắt đầu');
    await wait(700);
    const answered = await clickFirstMatch(page, ['.blitz-choice-btn']);
    await wait(750);
    await tapBottomTab(page, 'profile');
    await wait(500);
    const guardShown = await page.evaluate(() => /exit speed blitz|thoát/i.test(document.body.innerText || ''));
    if (guardShown) {
      await wait(450);
      await clickByText(page, 'button', '^Exit$|^Thoát$');
      await wait(600);
    }
    return { note: `answered=${Boolean(answered)},guard=${guardShown}`, warn: !answered || !guardShown };
  });

  // 8. Profile: swipe quick rail -> open Settings -> peek Light mode -> back to Dark -> check Badges
  await humanStep(page, results, shotsDir, 'h-09-profile-theme-peek', 'Swipe tools & peek Light', async () => {
    await page.evaluate(async () => {
      const rail = document.querySelector('.ios-quick-rail');
      if (!rail || rail.scrollWidth <= rail.clientWidth + 10) return;
      const rect = rail.getBoundingClientRect();
      const y = Math.round(rect.top + rect.height / 2);
      const dragRail = (targetLeft, dur, label, fx0, fx1) => new Promise((resolve) => {
        const start = rail.scrollLeft;
        const delta = targetLeft - start;
        const drag = window.__recStartDrag?.(fx0, y, label);
        setTimeout(() => {
          const t0 = performance.now();
          const tick = (now) => {
            const p = Math.min(1, (now - t0) / dur);
            const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
            rail.scrollLeft = start + delta * eased;
            window.__recMoveDrag?.(drag, Math.round(fx0 + (fx1 - fx0) * eased), y);
            if (p < 1) requestAnimationFrame(tick);
            else { setTimeout(() => { window.__recEndDrag?.(drag); resolve(); }, 110); }
          };
          requestAnimationFrame(tick);
        }, 100);
      });
      await dragRail(rail.scrollWidth, 580, 'Swipe ← Tools', Math.round(rect.right - 36), Math.round(rect.left + 48));
      await new Promise((r) => setTimeout(r, 300));
      await dragRail(0, 480, 'Swipe → Tools', Math.round(rect.left + 48), Math.round(rect.right - 36));
      await new Promise((r) => setTimeout(r, 200));
    });

    const settings = await clickFirstMatch(page, ['[data-row-id="settings"]']);
    if (!settings) return { note: 'settings=missing', warn: true };
    await wait(550);
    await clickFirstMatch(page, ['[data-accordion-id="appearance"] .ui-accordion-trigger', '.settings-container button']);
    await wait(500);
    const toggledLight = await clickFirstMatch(page, ['.btn-toggle-theme']);
    await wait(850);
    const themeMid = await page.evaluate(() => document.documentElement.getAttribute('data-theme') || 'dark');
    // Scroll ALL the way down Appearance in Light mode to inspect every option
    await scrollToBottom(page, { returnToTop: true, swipeMs: 460, pauseMs: 320 });
    // Toggle back to Dark so the journey finishes cleanly
    await clickFirstMatch(page, ['.btn-toggle-theme']);
    await wait(500);
    const back = await tapBackBar(page);
    await wait(350);
    await tapBackBar(page);
    return { note: `peek_theme=${themeMid},toggled=${Boolean(toggledLight)},back=${back}`, warn: themeMid !== 'light' };
  });

  // 8b. Profile tools: Skill Analytics, 30-Day Habit Log, Mock Tests, Quick Skill Check
  await humanStep(page, results, shotsDir, 'h-09b-analytics-try', 'Open Skill Analytics', async () => {
    const opened = await clickFirstMatch(page, ['[data-rail-id="analytics"]']);
    if (!opened) return { note: 'analytics_rail=missing', warn: true };
    await wait(650);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 460, pauseMs: 320, safetyCap: 1500 });
    const back = await tapBackBar(page);
    return { note: `back=${back}`, warn: !back };
  });

  await humanStep(page, results, shotsDir, 'h-09c-habits-try', 'Open 30-Day Habit Log', async () => {
    const opened = await clickFirstMatch(page, ['[data-rail-id="habits"]']);
    if (!opened) return { note: 'habits_rail=missing', warn: true };
    await wait(650);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 460, pauseMs: 320, safetyCap: 1500 });
    const back = await tapBackBar(page);
    return { note: `back=${back}`, warn: !back };
  });

  await humanStep(page, results, shotsDir, 'h-09d-cockpit-try', 'Open Mock Tests', async () => {
    const opened = await clickFirstMatch(page, ['[data-rail-id="cockpit"]']);
    if (!opened) return { note: 'cockpit_rail=hidden_or_locked', warn: false };
    await wait(700);
    await scrollToBottom(page, { returnToTop: false, swipeMs: 460, pauseMs: 320, safetyCap: 1400 });
    let back = await tapBackBar(page);
    if (!back) {
      await tapBottomTab(page, 'profile');
      await wait(450);
      const exitConfirmed = await clickByText(page, 'button', '^Exit$|^Leave$|^Thoát$|^Rời$');
      if (exitConfirmed) await wait(500);
      back = await page.evaluate(() => Boolean(document.querySelector('.me-primary-cta')));
    }
    return { note: `back=${back}`, warn: !back };
  });

  await humanStep(page, results, shotsDir, 'h-09e-quick-check', 'Peek Quick Skill Check', async () => {
    const opened = await clickFirstMatch(page, ['.me-primary-cta']);
    if (!opened) return { note: 'quick_check=missing', warn: true };
    await wait(650);
    await dismissOpenOverlays(page);
    await wait(300);
    return 'quick_check_opened';
  });

  await humanStep(page, results, shotsDir, 'h-10-badges-wrap', 'Scroll Level & badges', async () => {
    await clickFirstMatch(page, ['.ios-profile-hero']);
    await wait(650);
    await scrollToBottom(page, { selector: '.progression-modal-overlay .modal-scroll-body, .progression-modal-card, [role="dialog"] .modal-scroll-body', returnToTop: false, swipeMs: 460, pauseMs: 350 });
    await dismissOpenOverlays(page);
    await wait(350);
    return 'done';
  });
}

async function run() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.error('dist/index.html missing. Run `npm run build:fast` in web/ first.');
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const webmPath = path.join(OUT_DIR, `app-flow-${MODE}-${THEME}-${LOCALE}.webm`);
  const mp4Path = path.join(OUT_DIR, `app-flow-${MODE}-${THEME}-${LOCALE}.mp4`);

  const server = createStaticServer();
  await new Promise((resolve) => server.listen(PORT, resolve));
  const baseUrl = `http://localhost:${PORT}/`;

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--autoplay-policy=no-user-gesture-required',
    ],
  });

  const consoleErrors = [];
  const pageErrors = [];
  const failedRequests = [];
  const results = [];
  const startedAt = Date.now();
  let recorder = null;

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: WIDTH, height: HEIGHT, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
    await installTapOverlay(page);

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 240));
    });
    page.on('pageerror', (err) => {
      pageErrors.push(String(err).slice(0, 240));
    });
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('fonts.css') && !res.url().includes('favicon.ico')) {
        failedRequests.push(`${res.status()} ${res.url().slice(0, 140)}`);
      }
    });

    await page.goto(baseUrl, { waitUntil: 'networkidle0', timeout: 25000 }).catch(() => {});
    await wait(350);

    recorder = await page.screencast({ path: webmPath });
    console.log(`[record] Starting mode=${MODE}, theme=${THEME}, locale=${LOCALE}, viewport=${WIDTH}x${HEIGHT} (DPR ${DPR})`);

    if (MODE === 'human') {
      await runHumanJourney(page, baseUrl, results, OUT_DIR);
    } else {
      if (MODE === 'full' || MODE === 'beat1') {
        await runBeat1Phase(page, baseUrl, results, OUT_DIR);
      }
      if (MODE === 'full' || MODE === 'unlocked') {
        await runUnlockedPhase(page, baseUrl, results, OUT_DIR);
      }
    }

    await wait(500);
    const recStats = await page.evaluate(() => window.__recStats || { taps: 0, drags: 0 });
    await recorder.stop();
    recorder = null;
    console.log(`[record] Touch overlay events (final document): taps=${recStats.taps} · drags=${recStats.drags}`);
  } finally {
    if (recorder) await recorder.stop().catch(() => {});
    await browser.close();
    server.close();
  }

  let videoPath = webmPath;
  if (FORMAT === 'mp4') {
    const ffmpeg = findFfmpeg();
    if (ffmpeg) {
      const conv = spawnSync(ffmpeg, [
        '-y',
        '-i', webmPath,
        '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
        '-c:v', 'libx264',
        '-preset', 'ultrafast',
        '-crf', '24',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        mp4Path,
      ], { stdio: 'ignore' });
      if (conv.status === 0 && fs.existsSync(mp4Path)) {
        videoPath = mp4Path;
        fs.unlinkSync(webmPath);
      } else {
        console.warn('[record] ffmpeg conversion failed; keeping WebM.');
      }
    } else {
      console.warn('[record] ffmpeg not found; keeping WebM.');
    }
  }

  const report = {
    mode: MODE,
    theme: THEME,
    locale: LOCALE,
    viewport: `${WIDTH}x${HEIGHT}`,
    dpr: DPR,
    durationSec: Number(((Date.now() - startedAt) / 1000).toFixed(1)),
    videoPath,
    totalSteps: results.length,
    passCount: results.filter((r) => r.status === 'PASS').length,
    warnCount: results.filter((r) => r.status === 'WARN').length,
    truncatedSteps: results.filter((r) => r.truncatedRowCount > 0).map((r) => ({ step: r.step, rows: r.truncatedRows })),
    consoleErrors,
    pageErrors,
    failedRequests,
    steps: results,
  };
  const reportPath = path.join(OUT_DIR, 'report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  console.log(`\n[record] Done in ${report.durationSec}s`);
  console.log(`[record] Video:  ${videoPath}`);
  console.log(`[record] Report: ${reportPath}`);
  console.log(`[record] Steps:  ${report.passCount}/${report.totalSteps} PASS · ${report.warnCount} WARN · ${report.truncatedSteps.length} truncated · consoleErr=${consoleErrors.length} · pageErr=${pageErrors.length} · http4xx5xx=${failedRequests.length}`);
}

run().catch((err) => {
  console.error('[record] Failed:', err);
  process.exit(1);
});
