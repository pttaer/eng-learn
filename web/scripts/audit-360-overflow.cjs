// web/scripts/audit-360-overflow.cjs
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const http = require('http');

const CHROME_PATH = require('../e2e/routes-manifest.cjs').resolveBrowserExecutable();
const DIST_DIR = path.join(__dirname, '../dist');
const PORT = 4215;
const BASE_URL = `http://localhost:${PORT}/`;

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
  '.ttf': 'font/ttf'
};

function createStaticServer() {
  return http.createServer((req, res) => {
    let reqPath = req.url.split('?')[0];
    if (reqPath === '/' || reqPath === '') reqPath = '/index.html';
    const filePath = path.join(DIST_DIR, reqPath);

    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    } else {
      const indexFallback = path.join(DIST_DIR, 'index.html');
      if (fs.existsSync(indexFallback)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        fs.createReadStream(indexFallback).pipe(res);
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not Found');
      }
    }
  });
}

async function audit() {
  const server = createStaticServer();
  await new Promise(r => server.listen(PORT, r));

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const routes = [
    // Singularity 4-Tab Hubs
    '#tree',
    '#skills',
    '#words',
    '#me',
    // Singularity Detail Views
    '#read',
    '#write',
    '#listen',
    '#speak',
    '#vocab',
    '#colloc',
    '#grammar',
    '#tenses',
    '#habits',
    '#blitz',
    '#mediate',
    '#analytics',
    '#drills',
    '#escape',
    '#sounds',
    '#email',
    '#tutor',
    '#settings'
  ];

  const results = {};

  const auditSkin = async skin => {
    const page = await (await browser.createBrowserContext()).newPage();
    await page.setViewport({ width: 360, height: 802, deviceScaleFactor: 3, isMobile: true, hasTouch: true });

    await page.evaluateOnNewDocument(skin => {
      localStorage.setItem('eng_skin', skin);
      localStorage.setItem('eng_theme', 'dark');
      localStorage.setItem('eng_locale', 'vi');
      localStorage.setItem('singularity_locale', 'vi');
      localStorage.setItem('eng_onboarding_completed', 'true');
      localStorage.setItem('singularity_onboarding_completed', 'true');
      localStorage.setItem('singularity_tour_completed', 'true');
      localStorage.setItem('eng_placement_done', 'true');
      localStorage.setItem('eng_level', 'B2');
      const todayStr = new Date().toISOString().slice(0, 10);
      const state = {
        version: 4,
        learnerLevel: 'B2',
        skillLevels: { vocab: 'B2', grammar: 'B2', reading: 'B2', listening: 'B2', writing: 'B2', speaking: 'B2' },
        placementDone: true,
        streak: { currentStreak: 5, longestStreak: 12, lastActiveDate: todayStr },
        audioTuning: { autoTtsOnFlip: false, ttsRate: 0.9, ambientVolume: 0.2 },
        onboardingCompleted: true
      };
      localStorage.setItem('STARK_ENG_STATE', JSON.stringify(state));
      localStorage.setItem('singularity_state', JSON.stringify(state));
    }, skin);

    for (const route of routes) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle0', timeout: 10000 }).catch(() => {});
      await new Promise(r => setTimeout(r, 800));

      // Scroll down to trigger lazy sections and render everything
      await page.evaluate(async () => {
        window.scrollTo(0, document.body.scrollHeight / 2);
        await new Promise(r => setTimeout(r, 200));
        window.scrollTo(0, document.body.scrollHeight);
        await new Promise(r => setTimeout(r, 200));
        window.scrollTo(0, 0);
      });

      const report = await page.evaluate((currRoute) => {
        const issues = [];
        const winWidth = window.innerWidth; // 360

        // 1. Check viewport overflow
        const docW = document.documentElement.scrollWidth;
        const bodyW = document.body.scrollWidth;
        const pageOverflow = docW > winWidth || bodyW > winWidth;

        // 2. Scan every rendered element
        const all = document.querySelectorAll('*');
        for (const el of all) {
          if (el.offsetParent === null && el.offsetWidth === 0 && el.offsetHeight === 0) continue;
          
          const rect = el.getBoundingClientRect();
          const style = window.getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') continue;

          // Check if left or right edge exceeds viewport
          if ((rect.right > winWidth + 2 || rect.left < -2) && rect.width > 0 && rect.height > 0) {
            const isScrollContainer = style.overflowX === 'auto' || style.overflowX === 'scroll';
            
            // Check if element is inside an intentional scroll container that fits the viewport
            let isContainedInViewportScroller = false;
            let p = el.parentElement;
            while (p && p !== document.body && p !== document.documentElement) {
              const ps = window.getComputedStyle(p);
              if (ps.overflowX === 'auto' || ps.overflowX === 'scroll') {
                if (p.getBoundingClientRect().right <= winWidth + 2) {
                  isContainedInViewportScroller = true;
                  break;
                }
              }
              p = p.parentElement;
            }

            if (isContainedInViewportScroller) {
              continue;
            }

            issues.push({
              type: isScrollContainer ? 'scroll-container-bleed' : 'viewport-bleed',
              tag: el.tagName.toLowerCase(),
              className: (el.className && typeof el.className === 'string') ? el.className.slice(0, 80) : '',
              id: el.id || '',
              right: Math.round(rect.right),
              width: Math.round(rect.width),
              scrollWidth: el.scrollWidth,
              clientWidth: el.clientWidth,
              text: el.innerText ? el.innerText.slice(0, 40).replace(/\n/g, ' ') : ''
            });
          }

        }

        // 3. Content wider than its box. Shapes drawn behind the text, and the current task card of Slash, stick out
        // on purpose; the checks above already made sure that they stay on the screen.
        for (const el of all) {
          for (const side of ['before', 'after']) {
            const deco = getComputedStyle(el, `::${side}`);
            if (deco.content === '""' && deco.position === 'absolute') el.setAttribute(`data-audit-${side}`, '');
          }
        }
        const plain = document.createElement('style');
        plain.textContent = '[data-audit-before]::before, [data-audit-after]::after { content: none !important; } .today-cards .is-current { margin-inline: 0 !important; }';
        document.head.appendChild(plain);
        for (const el of all) {
          if (el.offsetParent === null && el.offsetWidth === 0 && el.offsetHeight === 0) continue;
          const style = window.getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0) {
            const isScrollable = style.overflowX === 'auto' || style.overflowX === 'scroll';
            if (!isScrollable && style.overflowX !== 'hidden') {
              issues.push({
                type: 'uncontained-inner-overflow',
                tag: el.tagName.toLowerCase(),
                className: (el.className && typeof el.className === 'string') ? el.className.slice(0, 80) : '',
                id: el.id || '',
                scrollWidth: el.scrollWidth,
                clientWidth: el.clientWidth,
                text: el.innerText ? el.innerText.slice(0, 40).replace(/\n/g, ' ') : ''
              });
            }
          }
        }

        plain.remove();
        for (const el of all) { el.removeAttribute('data-audit-before'); el.removeAttribute('data-audit-after'); }

        return {
          route: currRoute,
          pageOverflow,
          docW,
          winWidth,
          issuesCount: issues.length,
          issues: issues.slice(0, 15) // top 15
        };
      }, route);

      results[`${skin} ${route}`] = report;
      if (report.pageOverflow || report.issuesCount > 0) {
        console.log(`❌ [OVERFLOW] ${skin} ${route}: pageOverflow=${report.pageOverflow} (${report.docW}px > 360px), elementIssues=${report.issuesCount}`);
        for (const iss of report.issues.slice(0, 5)) {
          console.log(`   - [${iss.type}] <${iss.tag} class="${iss.className}"> width:${iss.width} right:${iss.right} text:"${iss.text}"`);
        }
      } else {
        console.log(`✓ [PASS] ${skin} ${route}`);
      }
    }
  };

  try {
    await Promise.all(['slash', 'halo', 'metro'].map(auditSkin));
  } finally {
    await browser.close();
    server.close();
  }

  const outDir = path.join(__dirname, '../screenshots');
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'overflow_audit_360.json'), JSON.stringify(results, null, 2));

  if (Object.values(results).some(r => r.pageOverflow || r.issuesCount > 0)) process.exitCode = 1;
}

audit().catch(err => {
  console.error(err);
  process.exit(1);
});

