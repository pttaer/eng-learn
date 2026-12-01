'use strict';

const puppeteer = require('puppeteer-core');
const {
  resolveBrowserExecutable,
  buildSeedState,
  BENIGN_CONSOLE_PATTERNS,
  VIEWPORTS,
} = require('./routes-manifest.cjs');

function isBenignMessage(text) {
  return BENIGN_CONSOLE_PATTERNS.some((re) => re.test(text));
}

function withTimeout(promise, ms, label = 'Operation') {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function launchBrowser(opts = {}) {
  const executablePath = resolveBrowserExecutable();
  return puppeteer.launch({
    executablePath,
    headless: opts.headed ? false : 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--autoplay-policy=no-user-gesture-required',
    ],
    defaultViewport: null,
  });
}

async function seedStorageOnNewDocument(page, seedOpts = {}) {
  const seed = buildSeedState(seedOpts);
  await page.evaluateOnNewDocument((entries) => {
    try {
      if (!window.sessionStorage.getItem('__e2e_seeded')) {
        window.localStorage.clear();
        for (const [k, v] of Object.entries(entries)) {
          window.localStorage.setItem(k, String(v));
        }
        window.sessionStorage.setItem('__e2e_seeded', '1');
      }
    } catch (_) {
      // Ignore storage access edge cases on about:blank
    }
    window.__e2eNativeDialogs = [];
    window.alert = (msg) => {
      window.__e2eNativeDialogs.push({ type: 'alert', message: String(msg ?? '') });
    };
    window.confirm = (msg) => {
      window.__e2eNativeDialogs.push({ type: 'confirm', message: String(msg ?? '') });
      return true;
    };
  }, seed);
}

async function createConfiguredPage(browser, opts = {}) {
  const page = await browser.newPage();
  const vp = opts.viewport || VIEWPORTS[2]; // default 375x812
  await page.setViewport({
    width: vp.width,
    height: vp.height,
    deviceScaleFactor: vp.deviceScaleFactor || 1,
    isMobile: Boolean(vp.isMobile),
    hasTouch: Boolean(vp.hasTouch),
  });

  if (opts.reducedMotion) {
    await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  }

  await seedStorageOnNewDocument(page, {
    theme: opts.theme || 'dark',
    locale: opts.locale || 'en',
    motion: opts.reducedMotion ? 'reduce' : (opts.motion || 'normal'),
    floatingNote: opts.floatingNote !== false,
  });

  page.__e2eErrors = { consoleErrors: [], pageErrors: [], httpErrors: [] };
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      if (!isBenignMessage(txt)) page.__e2eErrors.consoleErrors.push(txt);
    }
  });
  page.on('pageerror', (err) => {
    page.__e2eErrors.pageErrors.push(err && err.message ? err.message : String(err));
  });
  page.on('response', (res) => {
    const status = res.status();
    if (status >= 400) {
      const u = res.url();
      if (!isBenignMessage(u)) page.__e2eErrors.httpErrors.push(`${status} ${u}`);
    }
  });

  return page;
}

function clearPageErrors(page) {
  if (page.__e2eErrors) {
    page.__e2eErrors.consoleErrors.length = 0;
    page.__e2eErrors.pageErrors.length = 0;
    page.__e2eErrors.httpErrors.length = 0;
  }
}

async function navigateToRoute(page, baseUrl, entryHtml, hash, opts = {}) {
  const cleanHash = hash.startsWith('#') ? hash : `#${hash}`;
  const targetUrl = `${baseUrl}${entryHtml}${cleanHash}`;
  const timeoutMs = opts.timeoutMs || 15000;
  const readyTimeoutMs = opts.readyTimeoutMs || 2500;

  clearPageErrors(page);

  const currentUrl = page.url();
  const sameEntry = currentUrl && currentUrl.includes(`/${entryHtml}`);
  if (opts.cleanReload || !sameEntry) {
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  } else {
    await page.evaluate((h) => {
      window.location.hash = h;
    }, cleanHash);
  }

  // Wait for #boot overlay removal or hiding
  await page.waitForFunction(() => {
    const boot = document.getElementById('boot');
    if (!boot) return true;
    const cs = window.getComputedStyle(boot);
    return cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0';
  }, { timeout: timeoutMs }).catch(() => {});

  if (opts.readySelector) {
    await page.waitForSelector(opts.readySelector, { timeout: readyTimeoutMs }).catch(() => {});
  }

  await new Promise((r) => setTimeout(r, opts.settleMs ?? 200));
}

module.exports = {
  withTimeout,
  launchBrowser,
  createConfiguredPage,
  clearPageErrors,
  navigateToRoute,
};
