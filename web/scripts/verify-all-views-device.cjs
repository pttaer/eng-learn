'use strict';

/**
 * Automated All-Views Verification Script (Android Device/Emulator via ADB WebView CDP + Headless Mobile Fallback)
 *
 * Usage:
 *   node scripts/verify-all-views-device.cjs              # Auto-detect ADB device/emulator; fallback to mobile Chrome (360x800)
 *   node scripts/verify-all-views-device.cjs --device     # Require an attached Android device or emulator via ADB
 *   node scripts/verify-all-views-device.cjs --headless   # Force local headless Chrome mobile (360x800)
 *   node scripts/verify-all-views-device.cjs --port=9222  # Custom ADB forward port for WebView CDP
 */

const path = require('path');
const { execSync, execFileSync } = require('child_process');
const puppeteer = require('puppeteer-core');
const { MAIN_ROUTES, resolveBrowserExecutable } = require('../e2e/routes-manifest.cjs');
const { startStaticServer } = require('../e2e/server.cjs');

const PACKAGE_NAME = 'app.englishsingularity';
const ACTIVITY_NAME = 'app.englishsingularity/.MainActivity';
const DIST_DIR = path.resolve(__dirname, '../dist');

const args = process.argv.slice(2);
const forceDevice = args.includes('--device');
const forceHeadless = args.includes('--headless');
const portArg = args.find(a => a.startsWith('--port='));
const CDP_PORT = portArg ? Number(portArg.split('=')[1]) : 9222;

const sleep = ms => new Promise(r => setTimeout(r, ms));

function getConnectedAdbDevices() {
  try {
    const out = execSync('adb devices', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return out
      .split(/\r?\n/)
      .slice(1)
      .map(line => line.trim())
      .filter(line => line && /\tdevice$/.test(line))
      .map(line => line.split(/\s+/)[0]);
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

async function connectToAndroidWebView(serial) {
  console.log(`[ADB] Using device/emulator: ${serial}`);
  console.log(`[ADB] Launching ${ACTIVITY_NAME}...`);
  adb(serial, ['shell', 'am', 'start', '-n', ACTIVITY_NAME]);

  let socketName = null;
  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      const unixOut = adb(serial, ['shell', 'cat', '/proc/net/unix']);
      const match = unixOut.match(/@(webview_devtools_remote_\d+)/);
      if (match) {
        socketName = match[1];
        break;
      }
    } catch {
      // Retry until WebView initializes
    }
    await sleep(500);
  }

  if (!socketName) {
    throw new Error(
      `Could not find WebView DevTools socket on ${serial}. Make sure ${PACKAGE_NAME} is running with WebView debugging enabled.`
    );
  }

  console.log(`[ADB] Forwarding tcp:${CDP_PORT} -> localabstract:${socketName}`);
  adb(serial, ['forward', `tcp:${CDP_PORT}`, `localabstract:${socketName}`]);

  // Wait briefly for CDP HTTP endpoint to respond
  await sleep(500);
  const browser = await puppeteer.connect({
    browserURL: `http://127.0.0.1:${CDP_PORT}`,
    defaultViewport: null,
  });

  const pages = await browser.pages();
  const page = pages.find(p => p.url().includes('index.html') || p.url().includes('localhost') || p.url().startsWith('file:')) || pages[0];
  if (!page) {
    throw new Error('Connected to WebView CDP, but no active WebView page was found.');
  }

  return {
    mode: 'android-device',
    serial,
    page,
    cleanup: async () => {
      try {
        await browser.disconnect();
      } catch {}
      try {
        adb(serial, ['forward', '--remove', `tcp:${CDP_PORT}`]);
      } catch {}
    },
  };
}

async function connectToHeadlessMobile() {
  const srv = await startStaticServer(DIST_DIR);
  const executablePath = resolveBrowserExecutable();
  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage();
  await page.setViewport({
    width: 360,
    height: 800,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  await page.goto(`${srv.baseUrl}index.html`, { waitUntil: 'domcontentloaded', timeout: 25000 });

  return {
    mode: 'headless-mobile',
    baseUrl: srv.baseUrl,
    page,
    cleanup: async () => {
      try {
        await browser.close();
      } catch {}
      try {
        await srv.close();
      } catch {}
    },
  };
}

async function dismissInitialOverlays(page) {
  await page.evaluate(seenTips => {
    try {
      localStorage.setItem('eng_placement_done', 'true');
      localStorage.setItem('eng_tour_completed', 'true');
      localStorage.setItem('eng_onboarding_done', 'true');
      localStorage.setItem('singularity_onboarding_done', 'true');
      // First-visit tips own the first Back press by design; mark them seen so this checks route navigation
      const guide = JSON.parse(localStorage.getItem('eng_guide_state_v1') || '{}');
      guide.seenTips = seenTips;
      localStorage.setItem('eng_guide_state_v1', JSON.stringify(guide));
    } catch {}
  }, MAIN_ROUTES.map(r => r.id));
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 25000 });
  await sleep(600);
  // Close any residual modal if shown
  await page.evaluate(() => {
    document.querySelectorAll('.hud-modal-close, .placement-skip-btn, #tour-skip-btn').forEach(el => {
      if (typeof el.click === 'function') el.click();
    });
  });
}

async function verifyRoute(page, route, mode, serial) {
  const errors = [];
  const onPageError = err => errors.push(`pageerror: ${err.message}`);
  const onConsoleError = msg => {
    if (msg.type() === 'error') {
      const text = msg.text();
      // Ignore benign offline font/favicon 404s
      if (!text.includes('fonts.css') && !text.includes('favicon')) {
        errors.push(`console.error: ${text}`);
      }
    }
  };

  page.on('pageerror', onPageError);
  page.on('console', onConsoleError);

  const startedAt = Date.now();
  try {
    // 1. Navigate to target route
    await page.evaluate(hash => {
      window.location.hash = hash;
    }, route.hash);

    // 2. Wait for readySelector
    await page.waitForSelector(route.readySelector, { timeout: 10000 });
    await sleep(300);

    // 3. Probe DOM invariants
    const probe = await page.evaluate(selector => {
      const docEl = document.documentElement;
      const scrollW = docEl.scrollWidth;
      const clientW = docEl.clientWidth;
      const overflowPx = Math.max(0, scrollW - clientW);

      const mount = document.getElementById('workspace-mount') || document.body;
      const text = (mount.innerText || '').trim();
      const hasContent =
        text.length > 0 ||
        Boolean(mount.querySelector('canvas, svg, .skill-tree-view, .ios-hub-shell'));

      const badTokens = [];
      if (/\bNaN%/.test(text)) badTokens.push('NaN%');
      if (/\bundefined\b/.test(text)) badTokens.push('undefined');
      if (text.includes('[object Object]')) badTokens.push('[object Object]');

      // The selector may list one element per style, and only one of them shows
      const isVisible = Array.from(document.querySelectorAll(selector)).some(
        el => el.offsetWidth > 0 || el.offsetHeight > 0 || el.getClientRects().length > 0
      );

      return {
        hash: window.location.hash,
        overflowPx,
        hasContent,
        badTokens,
        isVisible,
      };
    }, route.readySelector);

    if (!probe.isVisible) {
      errors.push(`readySelector "${route.readySelector}" is not visible`);
    }
    if (!probe.hasContent) {
      errors.push('View rendered empty content');
    }
    if (probe.overflowPx > 2) {
      errors.push(`Horizontal overflow detected: +${probe.overflowPx}px`);
    }
    if (probe.badTokens.length > 0) {
      errors.push(`Leaked UI tokens: ${probe.badTokens.join(', ')}`);
    }

    // 4. Verify Back navigation + reset when leaving non-home views
    if (route.id !== 'tree') {
      if (mode === 'android-device' && serial) {
        adb(serial, ['shell', 'input', 'keyevent', '4']);
        await sleep(350);
      } else {
        await page.evaluate(() => {
          if (typeof window.__handleNativeBack === 'function') {
            window.__handleNativeBack();
          } else {
            window.location.hash = '#tree';
          }
        });
        await sleep(250);
      }
      const afterBackHash = await page.evaluate(() => window.location.hash);
      if (afterBackHash === route.hash) {
        errors.push(`Back press did not leave ${route.hash} (stayed at ${afterBackHash})`);
      }
    }

    return {
      id: route.id,
      hash: route.hash,
      pass: errors.length === 0,
      ms: Date.now() - startedAt,
      errors,
    };
  } catch (err) {
    errors.push(err.message);
    return {
      id: route.id,
      hash: route.hash,
      pass: false,
      ms: Date.now() - startedAt,
      errors,
    };
  } finally {
    page.off('pageerror', onPageError);
    page.off('console', onConsoleError);
  }
}

async function triggerSystemBack(page, mode, serial) {
  if (mode === 'android-device' && serial) {
    adb(serial, ['shell', 'input', 'keyevent', '4']);
    await sleep(350);
    return true;
  }
  const handled = await page.evaluate(() => {
    if (typeof window.__handleNativeBack === 'function') {
      return window.__handleNativeBack();
    }
    return false;
  });
  await sleep(250);
  return handled;
}

async function verifyBackStateSuite(page, mode, serial) {
  const cases = [];

  const runCase = async (name, fn) => {
    const start = Date.now();
    try {
      await fn();
      cases.push({ name, pass: true, ms: Date.now() - start, errors: [] });
      console.log(`[PASS] backstate:${name.padEnd(22)} - ${Date.now() - start}ms`);
    } catch (err) {
      cases.push({ name, pass: false, ms: Date.now() - start, errors: [err.message] });
      console.log(`[FAIL] backstate:${name.padEnd(22)} - ${err.message}`);
    }
  };

  // Case 1: Multi-step LIFO route stack (#tree -> #skills -> #read -> #vocab)
  await runCase('multi-step-lifo', async () => {
    await page.evaluate(() => {
      window.location.hash = '#tree';
    });
    await sleep(250);
    for (const h of ['#skills', '#read', '#vocab']) {
      await page.evaluate(hash => {
        window.location.hash = hash;
      }, h);
      await sleep(250);
    }

    const expectedBackOrder = ['#read', '#skills', '#tree'];
    for (const expected of expectedBackOrder) {
      await triggerSystemBack(page, mode, serial);
      const actual = await page.evaluate(() => window.location.hash);
      if (actual !== expected) {
        throw new Error(`Expected ${expected} after back, got ${actual}`);
      }
    }

    // At #tree with empty stack, __handleNativeBack() must return false (allow app exit)
    const canExit = await page.evaluate(() => {
      return typeof window.__handleNativeBack === 'function' ? window.__handleNativeBack() === false : false;
    });
    if (!canExit) {
      throw new Error('Expected __handleNativeBack() to return false at root #tree');
    }
  });

  // Case 2: Overlay BackStack pops before route back
  await runCase('overlay-priority', async () => {
    await page.evaluate(() => {
      window.location.hash = '#read';
    });
    await sleep(300);

    await page.evaluate(() => {
      window.__testOverlayClosed = false;
      window.__backStack.push('test-overlay', () => {
        window.__testOverlayClosed = true;
        return true;
      });
    });

    await triggerSystemBack(page, mode, serial);
    const state1 = await page.evaluate(() => ({
      closed: window.__testOverlayClosed,
      hash: window.location.hash,
      size: window.__backStack.size,
    }));

    if (!state1.closed) throw new Error('Overlay onBack handler did not fire');
    if (state1.hash !== '#read') throw new Error(`Expected to stay on #read, moved to ${state1.hash}`);
    if (state1.size !== 0) throw new Error(`Expected backStack.size === 0, got ${state1.size}`);

    // Next back should leave #read
    await triggerSystemBack(page, mode, serial);
    const hashAfter = await page.evaluate(() => window.location.hash);
    if (hashAfter === '#read') throw new Error('Second back did not leave #read');
  });

  // Case 3: Leaving a view resets backStack & scroll position on re-entry
  await runCase('reset-on-leave', async () => {
    await page.evaluate(() => {
      window.location.hash = '#vocab';
    });
    await sleep(300);

    await page.evaluate(() => {
      window.__backStack.push('stale-modal', () => true);
      window.scrollTo(0, 200);
      window.location.hash = '#skills';
    });
    await sleep(300);

    const afterLeave = await page.evaluate(() => ({
      size: window.__backStack.size,
      scrollY: window.scrollY,
      hash: window.location.hash,
    }));

    if (afterLeave.hash !== '#skills') throw new Error(`Expected #skills, got ${afterLeave.hash}`);
    if (afterLeave.size !== 0) throw new Error(`Expected backStack cleared (0), got ${afterLeave.size}`);
    if (afterLeave.scrollY !== 0) throw new Error(`Expected scrollY === 0, got ${afterLeave.scrollY}`);

    // Re-enter #vocab and confirm clean mount
    await page.evaluate(() => {
      window.location.hash = '#vocab';
    });
    await sleep(300);
    const reentered = await page.evaluate(() => ({
      size: window.__backStack.size,
      scrollY: window.scrollY,
    }));
    if (reentered.size !== 0 || reentered.scrollY !== 0) {
      throw new Error(`Re-entry not clean: size=${reentered.size}, scrollY=${reentered.scrollY}`);
    }
  });

  // Case 4: Opening on a non-root route, the first forward navigation must not be read as Back
  await runCase('cold-start-forward', async () => {
    await page.evaluate(() => {
      window.location.hash = '#skills';
    });
    await sleep(250);
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 25000 });
    await sleep(800);
    await page.evaluate(() => {
      window.location.hash = '#read';
    });
    await sleep(400);
    const hash = await page.evaluate(() => window.location.hash);
    if (hash !== '#read') throw new Error(`Expected #read, got ${hash}`);
  });

  return cases;
}

async function main() {
  const devices = forceHeadless ? [] : getConnectedAdbDevices();

  if (forceDevice && devices.length === 0) {
    console.error('[FAIL] --device requested, but no Android device/emulator found via `adb devices`.');
    process.exit(1);
  }

  let session;
  try {
    if (devices.length > 0 && !forceHeadless) {
      session = await connectToAndroidWebView(devices[0]);
    } else {
      console.log('[INFO] No ADB device attached (or --headless set). Running on mobile headless Chrome (360x800)...');
      session = await connectToHeadlessMobile();
    }

    await dismissInitialOverlays(session.page);

    const results = [];
    for (const route of MAIN_ROUTES) {
      const res = await verifyRoute(session.page, route, session.mode, session.serial);
      results.push(res);
      const badge = res.pass ? 'PASS' : 'FAIL';
      const detail = res.pass ? `${res.ms}ms` : res.errors.join(' | ');
      console.log(`[${badge}] ${res.id.padEnd(12)} (${res.hash.padEnd(13)}) - ${detail}`);
    }

    console.log('\n--- BackState Verification ---');
    const backStateResults = await verifyBackStateSuite(session.page, session.mode, session.serial);

    const allResults = [...results, ...backStateResults];
    const passed = allResults.filter(r => r.pass).length;
    const failed = allResults.length - passed;

    console.log('\n========================================');
    console.log(`Mode      : ${session.mode}`);
    console.log(`Views     : ${results.filter(r => r.pass).length}/${results.length} PASSED`);
    console.log(`BackState : ${backStateResults.filter(r => r.pass).length}/${backStateResults.length} PASSED`);
    console.log(`Total     : ${passed}/${allResults.length} PASSED, ${failed} FAILED`);
    console.log('========================================');

    if (failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    if (session && session.cleanup) {
      await session.cleanup();
    }
  }
}

main().catch(err => {
  console.error('[FATAL]', err);
  process.exit(1);
});
