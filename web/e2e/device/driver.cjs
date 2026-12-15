'use strict';

const fs = require('fs');
const path = require('path');
const { execSync, execFileSync } = require('child_process');
const puppeteer = require('puppeteer-core');
const { resolveBrowserExecutable } = require('../routes-manifest.cjs');
const { startStaticServer } = require('../server.cjs');

const PACKAGE_NAME = 'app.englishsingularity';
const ACTIVITY_NAME = 'app.englishsingularity/.MainActivity';
const DIST_DIR = path.resolve(__dirname, '../../dist');
const SCREENSHOT_DIR = path.resolve(__dirname, '../../../reports/device-e2e-screenshots');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function getConnectedAdbDevices() {
  try {
    const out = execSync('adb devices', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return out
      .split(/\r?\n/)
      .slice(1)
      .map((l) => l.trim())
      .filter((l) => l && /\tdevice$/.test(l))
      .map((l) => l.split(/\s+/)[0]);
  } catch {
    return [];
  }
}

function adb(serial, cmdArgs) {
  return execFileSync('adb', ['-s', serial, ...cmdArgs], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

async function connectSession({ headless = false, keepData = false, slow = false, cdpPort = 9222, targetSerial = null, preferEmulator = false } = {}) {
  const slowDelay = slow ? 650 : 0;
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const devices = headless ? [] : getConnectedAdbDevices();
  let chosenSerial = null;
  if (!headless && devices.length > 0) {
    if (targetSerial) {
      if (!devices.includes(targetSerial)) {
        throw new Error(`Requested ADB serial "${targetSerial}" not found online. Connected: ${devices.join(', ')}`);
      }
      chosenSerial = targetSerial;
    } else if (preferEmulator) {
      chosenSerial = devices.find((d) => d.startsWith('emulator-')) || devices[0];
    } else {
      chosenSerial = devices[0];
    }
  }
  const useDevice = !headless && Boolean(chosenSerial);

  if (!useDevice && !headless) {
    console.log('[Driver] No ADB device found; falling back to headless mobile (360x800).');
  }

  let mode = useDevice ? 'android-device' : 'headless-mobile';
  let serial = chosenSerial;
  let browser = null;
  let page = null;
  let staticServer = null;

  if (useDevice) {
    if (!keepData) {
      console.log(`[ADB] Cold-start reset: pm clear ${PACKAGE_NAME} on ${serial}`);
      try {
        adb(serial, ['shell', 'pm', 'clear', PACKAGE_NAME]);
      } catch (e) {
        console.warn(`[ADB] pm clear warning: ${e.message}`);
      }
      await sleep(600);
    }

    console.log(`[ADB] Launching ${ACTIVITY_NAME}...`);
    try { adb(serial, ['shell', 'svc', 'power', 'stayon', 'true']); } catch {}
    try { adb(serial, ['shell', 'input', 'keyevent', '224']); } catch {}
    adb(serial, ['shell', 'am', 'start', '-n', ACTIVITY_NAME]);

    let socketName = null;
    for (let i = 0; i < 25; i++) {
      try {
        const unixOut = adb(serial, ['shell', 'cat', '/proc/net/unix']);
        const match = unixOut.match(/@(webview_devtools_remote_\d+)/);
        if (match) {
          socketName = match[1];
          break;
        }
      } catch {}
      await sleep(500);
    }

    if (!socketName) {
      throw new Error(`WebView DevTools socket not found on ${serial}. Is ${PACKAGE_NAME} debuggable and running?`);
    }

    try { adb(serial, ['forward', '--remove', `tcp:${cdpPort}`]); } catch {}
    adb(serial, ['forward', `tcp:${cdpPort}`, `localabstract:${socketName}`]);
    await sleep(600);

    browser = await puppeteer.connect({
      browserURL: `http://127.0.0.1:${cdpPort}`,
      defaultViewport: null,
    });

    const pages = await browser.pages();
    page = pages.find((p) => /index\.html|localhost|file:|appassets/i.test(p.url())) || pages[0];
    if (!page) throw new Error('No active WebView page found via CDP.');
    await Promise.race([
      page.waitForFunction(() => document.readyState === 'complete', { timeout: 5000 }).catch(() => {}),
      sleep(5000),
    ]);
    await sleep(800);
  } else {
    staticServer = await startStaticServer(DIST_DIR);
    const executablePath = resolveBrowserExecutable();
    browser = await puppeteer.launch({
      executablePath,
      headless: 'new',
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
    page = await browser.newPage();
    await page.setViewport({ width: 360, height: 800, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.goto(`${staticServer.baseUrl}/index.html#tree`, { waitUntil: 'networkidle2', timeout: 20000 });
    if (!keepData) {
      await page.evaluate(() => localStorage.clear());
      await page.reload({ waitUntil: 'networkidle2', timeout: 20000 });
    }
    await sleep(600);
  }

  const runtimeErrors = { pageErrors: [], consoleErrors: [] };
  page.on('dialog', (d) => { d.dismiss().catch(() => {}); });
  page.on('pageerror', (err) => {
    runtimeErrors.pageErrors.push(String(err && err.message ? err.message : err));
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!/favicon\.ico/i.test(txt)) runtimeErrors.consoleErrors.push(txt);
    }
  });

  const ctx = {
    mode,
    serial,
    page,
    runtimeErrors,
    results: [],

    drainErrors() {
      const copy = {
        pageErrors: [...runtimeErrors.pageErrors],
        consoleErrors: [...runtimeErrors.consoleErrors],
      };
      runtimeErrors.pageErrors.length = 0;
      runtimeErrors.consoleErrors.length = 0;
      return copy;
    },

    async screenshot(name) {
      const safeName = name.replace(/[^a-zA-Z0-9_-]/g, '_');
      const filePath = path.join(SCREENSHOT_DIR, `${safeName}.png`);
      try {
        await Promise.race([
          page.screenshot({ path: filePath, fullPage: false }),
          sleep(4000).then(() => { throw new Error('screenshot timeout'); }),
        ]);
        return filePath;
      } catch (e) {
        return null;
      }
    },

    async pressBack() {
      if (mode === 'android-device' && serial) {
        adb(serial, ['shell', 'input', 'keyevent', '4']);
        await sleep(800);
      } else {
        await page.evaluate(() => {
          if (typeof window.__handleNativeBack === 'function') window.__handleNativeBack();
          else window.history.back();
        });
        await sleep(350);
      }
    },

    async evalPage(fn, ...args) {
      try {
        return await page.evaluate(fn, ...args);
      } catch (err) {
        if (/detached Frame|Execution context was destroyed/i.test(String(err)) && browser) {
          const pages = await browser.pages();
          const fresh = pages.find((p) => /index\.html|localhost|file:|appassets/i.test(p.url())) || pages[0];
          if (fresh) {
            page = fresh;
            this.page = fresh;
            return await page.evaluate(fn, ...args);
          }
        }
        throw err;
      }
    },

    async navigateHash(hash) {
      await this.evalPage((h) => {
        window.location.hash = h;
      }, hash);
      await sleep(550 + slowDelay);
    },

    async reload() {
      await Promise.race([
        page.evaluate(() => window.location.reload()).catch(() => {}),
        sleep(1500),
      ]);
      await sleep(2200);
      if (useDevice && browser) {
        try {
          const pages = await browser.pages();
          const fresh = pages.find((p) => /index\.html|localhost|file:|appassets/i.test(p.url())) || pages[0];
          if (fresh) {
            page = fresh;
            this.page = fresh;
          }
        } catch {}
      }
    },

    async clickSelector(selector, waitMs = 300) {
      const clicked = await this.evalPage((sel) => {
        const el = document.querySelector(sel);
        if (!el) return { ok: false, reason: 'not-found' };
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') {
          return { ok: false, reason: 'hidden' };
        }
        if (el.disabled) return { ok: false, reason: 'disabled' };
        el.scrollIntoView({ block: 'center', inline: 'center' });
        el.click();
        return { ok: true };
      }, selector);
      if (clicked.ok && waitMs > 0) await sleep(waitMs + slowDelay);
      return clicked;
    },

    async typeSelector(selector, text) {
      const ok = await this.evalPage((sel) => {
        const el = document.querySelector(sel);
        if (!el) return false;
        el.scrollIntoView({ block: 'center' });
        el.focus();
        return true;
      }, selector);
      if (!ok) return false;
      await this.evalPage((sel, val) => {
        const el = document.querySelector(sel);
        el.value = val;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      }, selector, text);
      await sleep(200);
      return true;
    },

    async probeLayoutAndTokens() {
      return this.evalPage(() => {
        const doc = document.documentElement;
        const overflowPx = Math.round(doc.scrollWidth - doc.clientWidth);
        const bodyText = (document.body?.innerText || '').trim();
        const badTokens = [];
        if (/\bundefined\b/.test(bodyText)) badTokens.push('undefined');
        if (/\bNaN%?\b/.test(bodyText)) badTokens.push('NaN');

        const smallInputs = [];
        document.querySelectorAll('input, textarea').forEach((el) => {
          const type = (el.getAttribute('type') || '').toLowerCase();
          if (['range', 'checkbox', 'radio', 'hidden'].includes(type)) return;
          const st = window.getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden') return;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return;
          const fs = parseFloat(st.fontSize || '16');
          if (fs < 15.5) smallInputs.push(`${el.tagName.toLowerCase()}.${el.className || el.id}:${Math.round(fs)}px`);
        });

        const smallTouchTargets = [];
        document.querySelectorAll('button, [role="button"]').forEach((el) => {
          if (el.matches('mark.reading-target-word')) return;
          const st = window.getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden') return;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) return;
          if (r.height < 43.5 || r.width < 43.5) {
            const label = (el.getAttribute('aria-label') || el.innerText || el.className || '').trim().slice(0, 28);
            smallTouchTargets.push(`${label}(${Math.round(r.width)}x${Math.round(r.height)})`);
          }
        });

        const brokenImages = Array.from(document.querySelectorAll('img')).filter((img) => img.complete && img.naturalWidth === 0).length;

        return {
          hash: window.location.hash,
          overflowPx,
          textLen: bodyText.length,
          badTokens,
          smallInputs,
          smallTouchTargets,
          brokenImages,
          scrollWidth: doc.scrollWidth,
          clientWidth: doc.clientWidth,
        };
      });
    },

    async scrollAndAudit(selectorGroups = ['.ios-grouped-row', '.deck-branch-card', '.settings-card', 'section.dossier-card']) {
      return this.evalPage(async (groups) => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        const findScroller = () => {
          const candidates = [
            document.querySelector('#workspace-mount'),
            document.querySelector('.cd-cockpit-shell'),
            document.scrollingElement || document.documentElement,
          ].filter(Boolean);
          for (const el of candidates) {
            if (el.scrollHeight > el.clientHeight + 20) return el;
          }
          return document.scrollingElement || document.documentElement;
        };

        const scroller = findScroller();
        const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
        const stops = maxScroll > 20 ? [0, Math.round(maxScroll * 0.5), maxScroll, 0] : [0];
        let maxOverflow = 0;
        let overlapCount = 0;
        let bottomOccluded = false;

        for (let idx = 0; idx < stops.length; idx++) {
          scroller.scrollTop = stops[idx];
          scroller.dispatchEvent(new Event('scroll', { bubbles: true }));
          await wait(50);

          const docOv = Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth);
          const scOv = scroller !== document.documentElement ? Math.round(scroller.scrollWidth - scroller.clientWidth) : 0;
          maxOverflow = Math.max(maxOverflow, docOv, scOv);

          // Check sibling card overlap within groups
          if (idx === 1 || idx === 0) {
            for (const sel of groups) {
              const items = Array.from(document.querySelectorAll(sel)).filter((el) => {
                const st = getComputedStyle(el);
                const r = el.getBoundingClientRect();
                return st.display !== 'none' && st.visibility !== 'hidden' && r.height > 4 && r.width > 4;
              });
              for (let i = 1; i < items.length; i++) {
                const prev = items[i - 1].getBoundingClientRect();
                const curr = items[i].getBoundingClientRect();
                if (curr.top < prev.bottom - 6 && Math.abs(curr.left - prev.left) < 20) {
                  overlapCount++;
                }
              }
            }
          }

          // At bottom stop (idx === 2), check if bottom nav completely covers the last interactive button
          if (idx === 2 && maxScroll > 40) {
            const nav = document.querySelector('.hud-bottom-nav');
            const navRect = nav && getComputedStyle(nav).display !== 'none' ? nav.getBoundingClientRect() : null;
            if (navRect && navRect.height > 0) {
              const btns = Array.from(document.querySelectorAll('#workspace-mount button')).filter((b) => {
                const st = getComputedStyle(b);
                const r = b.getBoundingClientRect();
                return st.display !== 'none' && st.visibility !== 'hidden' && r.height > 10;
              });
              const last = btns[btns.length - 1];
              if (last) {
                const lr = last.getBoundingClientRect();
                if (lr.top >= navRect.top && lr.bottom <= navRect.bottom + 2) {
                  bottomOccluded = true;
                }
              }
            }
          }
        }

        return { maxScroll, maxOverflow, overlapCount, bottomOccluded };
      }, selectorGroups);
    },

    async getStorageState() {
      return this.evalPage(() => {
        const out = {};
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          out[k] = localStorage.getItem(k);
        }
        return out;
      });
    },

    async runCheck(flow, id, name, severity, fn) {
      const t0 = Date.now();
      this.drainErrors();
      try {
        const res = await Promise.race([
          fn(),
          new Promise((_, reject) => setTimeout(() => reject(new Error('Check timed out after 45s')), 45000)),
        ]);
        const errs = this.drainErrors();
        const runtimeFail = errs.pageErrors.length > 0 || errs.consoleErrors.length > 0;
        const ok = Boolean(res && res.ok) && !runtimeFail;
        let detail = res && res.detail ? res.detail : '';
        if (runtimeFail) {
          detail += `${detail ? ' | ' : ''}Runtime errors: ${[...errs.pageErrors, ...errs.consoleErrors].join('; ')}`;
        }
        let shot = null;
        if (!ok) {
          shot = await this.screenshot(`${id}_${name.slice(0, 24)}`);
        }
        const entry = {
          flow,
          id,
          name,
          passed: ok,
          severity: runtimeFail ? 'runtime-error' : severity,
          durationMs: Date.now() - t0,
          detail,
          screenshot: shot,
        };
        this.results.push(entry);
        const tag = ok ? 'PASS' : 'FAIL';
        console.log(`  [${tag}] ${id} ${name} (${entry.durationMs}ms)${!ok ? ` -> ${detail}` : ''}`);
        return entry;
      } catch (err) {
        const shot = await this.screenshot(`${id}_exception`);
        const entry = {
          flow,
          id,
          name,
          passed: false,
          severity: 'runtime-error',
          durationMs: Date.now() - t0,
          detail: err && err.message ? err.message : String(err),
          screenshot: shot,
        };
        this.results.push(entry);
        console.log(`  [FAIL] ${id} ${name} (${entry.durationMs}ms) -> EXC: ${entry.detail}`);
        return entry;
      }
    },

    async cleanup() {
      if (browser) {
        try {
          if (useDevice) await browser.disconnect();
          else await browser.close();
        } catch {}
      }
      if (useDevice && serial) {
        try { adb(serial, ['shell', 'svc', 'power', 'stayon', 'false']); } catch {}
        try { adb(serial, ['forward', '--remove', `tcp:${cdpPort}`]); } catch {}
      }
      if (staticServer) {
        try { await staticServer.close(); } catch {}
      }
    },
  };

  return ctx;
}

module.exports = { connectSession, sleep, SCREENSHOT_DIR };
