// web/scripts/capture-vivo-flow.cjs
// Captures full mobile flow views (360x802 @ 3.0 DPR) organized by 4-tab IA folders:
// Today/, Skills/, Words/, Me/ — zero AI/browser-subagent tokens.
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');
const http = require('http');

const CHROME_PATH = process.env.PUPPETEER_EXECUTABLE_PATH || [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
].find((p) => fs.existsSync(p)) || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const DIST_DIR = path.join(__dirname, '../dist');
const OUTPUT_DIR = path.resolve(__dirname, '../screenshots/vivo-360x802');
const ARTIFACT_DIR = process.env.ARTIFACT_DIR || null;
const PORT = 4212;
const BASE_URL = `http://localhost:${PORT}/`;

const FOLDERS = ['Today', 'Skills', 'Words', 'Me'];

function ensureDirs(baseDir) {
  if (!fs.existsSync(baseDir)) fs.mkdirSync(baseDir, { recursive: true });
  for (const folder of FOLDERS) {
    const dir = path.join(baseDir, folder);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  }
}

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

function seedStateScript(onboardingCompleted = true) {
  return (doneOnboarding) => {
    localStorage.setItem('eng_theme', 'dark');
    localStorage.setItem('eng_locale', 'vi');
    localStorage.setItem('singularity_locale', 'vi');
    localStorage.setItem('eng_onboarding_completed', doneOnboarding ? 'true' : 'false');
    localStorage.setItem('singularity_onboarding_completed', doneOnboarding ? 'true' : 'false');
    localStorage.setItem('singularity_tour_completed', 'true');
    localStorage.setItem('singularity_last_prompt_date', new Date().toISOString().slice(0, 10));
    localStorage.setItem('eng_placement_done', 'true');
    localStorage.setItem('eng_level', 'B2');
    localStorage.setItem('eng_guide_unlock_all', 'true');
    const todayStr = new Date().toISOString().slice(0, 10);
    const state = {
      version: 4,
      learnerLevel: 'B2',
      skillLevels: { vocab: 'B2', grammar: 'B2', reading: 'B2', listening: 'B2', writing: 'B2', speaking: 'B2' },
      placementDone: true,
      soundMuted: false,
      cardStates: {},
      streak: { currentStreak: 5, longestStreak: 12, lastActiveDate: todayStr },
      history: [],
      savedVocab: [],
      customCards: [],
      reviewQueue: [],
      grammarState: {},
      audioTuning: { autoTtsOnFlip: false, ttsRate: 0.9, ambientVolume: 0.2 },
      onboardingCompleted: doneOnboarding
    };
    localStorage.setItem('STARK_ENG_STATE', JSON.stringify(state));
    localStorage.setItem('singularity_state', JSON.stringify(state));
  };
}

async function captureVivoFlow() {
  ensureDirs(OUTPUT_DIR);
  if (ARTIFACT_DIR) ensureDirs(ARTIFACT_DIR);

  console.log('=== MOBILE SCREENSHOT CAPTURE (360x802, DPR 3.0) ===');
  console.log(`Chrome: ${CHROME_PATH}`);
  console.log(`Output: ${OUTPUT_DIR}\n`);

  const server = createStaticServer();
  await new Promise((resolve) => server.listen(PORT, resolve));

  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--autoplay-policy=no-user-gesture-required'
    ]
  });

  const captured = [];
  const layoutIssues = [];

  try {
    const page = await browser.newPage();
    await page.setViewport({
      width: 360,
      height: 802,
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true
    });

    await page.evaluateOnNewDocument(seedStateScript(true), true);

    const dismissToasts = async (p = page) => {
      await p.evaluate(() => {
        document.querySelectorAll('.apple-toast, .streak-alert-toast, .toast-notification, [role="alert"]').forEach(el => el.remove());
      });
    };

    const checkOverflow = async (screenName, p = page) => {
      const issue = await p.evaluate((name) => {
        const docScrollWidth = document.documentElement.scrollWidth;
        const windowWidth = window.innerWidth;
        const overflows = [];
        if (docScrollWidth > windowWidth + 1) {
          for (const el of document.querySelectorAll('*')) {
            const rect = el.getBoundingClientRect();
            if (rect.right > windowWidth + 1) {
              const cls = el.className || el.tagName;
              overflows.push(`${el.tagName}.${cls} (right: ${Math.round(rect.right)}px > ${windowWidth}px)`);
              if (overflows.length >= 5) break;
            }
          }
        }
        return { screen: name, hasOverflow: docScrollWidth > windowWidth + 1, docScrollWidth, windowWidth, overflowCulprits: overflows };
      }, screenName);

      if (issue.hasOverflow) {
        layoutIssues.push(issue);
        console.warn(`⚠️ [OVERFLOW] ${screenName}: docWidth=${issue.docScrollWidth} > ${issue.windowWidth}`);
      }
    };

    const shot = async (folder, filename, description, p = page) => {
      const relPath = path.join(folder, filename);
      const targetPath = path.join(OUTPUT_DIR, relPath);
      await p.screenshot({ path: targetPath, fullPage: false });
      const artifactPath = ARTIFACT_DIR ? path.join(ARTIFACT_DIR, relPath) : null;
      if (artifactPath) fs.copyFileSync(targetPath, artifactPath);
      captured.push({ folder, filename, relPath: relPath.replace(/\\/g, '/'), path: targetPath, description });
      console.log(`[CAPTURED] ${folder}/${filename} — ${description}`);
    };

    const captureRoute = async (folder, filename, urlHash, selector, desc) => {
      try {
        await page.goto(`${BASE_URL}${urlHash}`, { waitUntil: 'networkidle0', timeout: 10000 });
        if (selector) await page.waitForSelector(selector, { timeout: 4000 });
        await new Promise(r => setTimeout(r, 450));
        await dismissToasts();
        await checkOverflow(`${folder}/${filename}`);
        await shot(folder, filename, desc);
      } catch (err) {
        console.warn(`[WARN] ${folder}/${filename}: ${err.message}`);
        await shot(folder, filename, `${desc} (fallback)`).catch(() => {});
      }
    };

    // ========================================================================
    // 1. TODAY TAB (Today/)
    // ========================================================================
    console.log('\n--- Today/ ---');
    await captureRoute('Today', 'Today_01_deck.png', '#tree', '.skill-tree-shell', 'Today — Danh sách (Deck)');

    // Map mode
    await page.evaluate(() => {
      document.querySelector('.view-switch-btn[data-view="map"]')?.click();
    });
    await new Promise(r => setTimeout(r, 500));
    await dismissToasts();
    await checkOverflow('Today/Today_02_map.png');
    await shot('Today', 'Today_02_map.png', 'Today — Bản đồ Sao (Star Map)');

    // Node detail modal on Star Map
    await page.evaluate(() => {
      const node = document.querySelector('.constellation-node');
      if (node) node.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    });
    try {
      await page.waitForSelector('#skill-node-modal, .node-modal-overlay', { timeout: 2500 });
      await new Promise(r => setTimeout(r, 350));
      await shot('Today', 'Today_04_node_modal.png', 'Today — Popup chi tiết Node kỹ năng');
      await page.evaluate(() => {
        document.querySelectorAll('#skill-node-modal, .node-modal-overlay').forEach(el => el.remove());
      });
    } catch {
      console.warn('[WARN] Today_04_node_modal: #skill-node-modal not opened');
    }

    // 3D Core mode
    await page.evaluate(() => {
      document.querySelector('.view-switch-btn[data-view="3d"]')?.click();
    });
    await new Promise(r => setTimeout(r, 700));
    await dismissToasts();
    await shot('Today', 'Today_03_3d.png', 'Today — Lõi 3D (Perspective Canvas)');

    // Placement Quiz Modal
    await page.goto(`${BASE_URL}#tree`, { waitUntil: 'networkidle0', timeout: 10000 });
    await new Promise(r => setTimeout(r, 350));
    await page.evaluate(() => {
      if (window.PlacementQuiz && typeof window.PlacementQuiz.open === 'function') {
        window.PlacementQuiz.open(() => {});
      }
    });
    await new Promise(r => setTimeout(r, 450));
    await shot('Today', 'Today_06_placement_quiz.png', 'Today — Popup Kiểm tra đầu vào (Placement Quiz)');
    await page.evaluate(() => {
      document.querySelectorAll('.placement-quiz-overlay, .placement-modal-overlay').forEach(el => el.remove());
    });

    // First-run Onboarding Check-in (fresh page context)
    const onboardPage = await browser.newPage();
    await onboardPage.setViewport({ width: 360, height: 802, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    await onboardPage.evaluateOnNewDocument(seedStateScript(false), false);
    await onboardPage.goto(`${BASE_URL}#tree`, { waitUntil: 'networkidle0', timeout: 10000 });
    await new Promise(r => setTimeout(r, 600));
    await dismissToasts(onboardPage);
    await shot('Today', 'Today_05_onboarding.png', 'Today — Popup Onboarding Check-in lần đầu', onboardPage);
    await onboardPage.close();

    // ========================================================================
    // 2. SKILLS TAB (Skills/)
    // ========================================================================
    console.log('\n--- Skills/ ---');
    await captureRoute('Skills', 'Skills_01_hub.png', '#skills', '.ios-hub-shell', 'Skills — Hub chính');

    // Skills Help Modal
    await page.evaluate(() => {
      document.querySelector('.ios-hub-help-btn')?.click();
    });
    await new Promise(r => setTimeout(r, 350));
    await shot('Skills', 'Skills_02_hub_help_modal.png', 'Skills — Popup giới thiệu tab Kỹ năng');
    await page.evaluate(() => {
      document.querySelector('.ios-hub-help-close, .ios-hub-help-ok')?.click();
    });

    await captureRoute('Skills', 'Skills_03_reading.png', '#read', '.dossier-reading', 'Skills — Đọc hiểu 4 lượt');
    await captureRoute('Skills', 'Skills_04_writing.png', '#write', '.copywork-studio, .dossier-writing', 'Skills — Viết câu (Copywork)');
    await captureRoute('Skills', 'Skills_05_listening.png', '#listen', '.dossier-listening', 'Skills — Nghe hiểu & Ngữ âm');
    await captureRoute('Skills', 'Skills_06_speaking.png', '#speak', '.dossier-speaking', 'Skills — Luyện nói 4-3-2');
    await captureRoute('Skills', 'Skills_07_mediation.png', '#mediate', '.dossier-mediation, .mediation-dossier', 'Skills — Diễn giải (Mediation)');
    await captureRoute('Skills', 'Skills_08_drills.png', '#drills', '.dossier-drills, .drills-dossier', 'Skills — Bộ bài Cambridge Drills');
    await captureRoute('Skills', 'Skills_09_escape_path.png', '#escape', '.escape-path-panel, .dossier-drills', 'Skills — Sửa lỗi Việt-Anh (Escape Path)');
    await captureRoute('Skills', 'Skills_10_sounds.png', '#sounds', '.sounds-chart, .dossier-sounds', 'Skills — Phát âm & Giọng đọc (IPA)');
    await captureRoute('Skills', 'Skills_11_email.png', '#email', '.email-builder, .dossier-email', 'Skills — Soạn Email công việc');

    // ========================================================================
    // 3. WORDS TAB (Words/)
    // ========================================================================
    console.log('\n--- Words/ ---');
    await captureRoute('Words', 'Words_01_hub.png', '#words', '.ios-hub-shell', 'Words — Hub chính');
    await captureRoute('Words', 'Words_02_vocab.png', '#vocab', '.dossier-vocabulary', 'Words — Từ vựng học thuật');
    await captureRoute('Words', 'Words_03_collocations.png', '#colloc', '.dossier-collocations', 'Words — Cụm từ tự nhiên (Collocations)');
    await captureRoute('Words', 'Words_04_grammar.png', '#grammar', '.dossier-grammar', 'Words — Ngữ pháp nâng cao');
    await captureRoute('Words', 'Words_05_tenses.png', '#tenses', '.dossier-tenses, .dossier-grammar', 'Words — 12 Thì');
    await captureRoute('Words', 'Words_06_blitz.png', '#blitz', '.blitz-dossier-shell', 'Words — Phản xạ 60 giây (Blitz)');

    // Mistake Vault Sheet
    await page.goto(`${BASE_URL}#words`, { waitUntil: 'networkidle0', timeout: 10000 });
    await new Promise(r => setTimeout(r, 350));
    await page.evaluate(() => {
      if (window.MistakeVault && typeof window.MistakeVault.open === 'function') {
        window.MistakeVault.open();
      }
    });
    await new Promise(r => setTimeout(r, 450));
    await shot('Words', 'Words_07_mistake_vault.png', 'Words — Sheet Kho lỗi sai');
    await page.evaluate(() => {
      document.querySelectorAll('.mistake-vault-overlay, .mistake-vault-sheet').forEach(el => el.remove());
    });

    // ========================================================================
    // 4. ME TAB (Me/)
    // ========================================================================
    console.log('\n--- Me/ ---');
    await captureRoute('Me', 'Me_01_hub.png', '#me', '.ios-hub-shell', 'Me — Hub Hồ sơ cá nhân');
    await captureRoute('Me', 'Me_02_analytics.png', '#analytics', '.dossier-analytics, .analytics-dossier', 'Me — Phân tích kỹ năng & SERL');
    await captureRoute('Me', 'Me_03_habits.png', '#habits', '.dossier-habits', 'Me — Nhật ký 30 ngày');
    await captureRoute('Me', 'Me_04_cockpit.png', '#cockpit', '.cd-cockpit-shell', 'Me — Phòng thi CD-IELTS');
    await captureRoute('Me', 'Me_05_settings.png', '#settings', '.settings-dossier', 'Me — Cài đặt & Âm thanh');

    // Progression Modal
    await page.goto(`${BASE_URL}#me`, { waitUntil: 'networkidle0', timeout: 10000 });
    await new Promise(r => setTimeout(r, 350));
    await page.evaluate(() => {
      if (window.ProgressionModal && typeof window.ProgressionModal.open === 'function') {
        window.ProgressionModal.open();
      }
    });
    await new Promise(r => setTimeout(r, 450));
    await shot('Me', 'Me_06_progression_modal.png', 'Me — Popup Cấp độ & XP (Progression)');
    await page.evaluate(() => {
      document.querySelectorAll('.progression-modal-overlay, .modal-overlay').forEach(el => el.remove());
    });

    // Multi-skill Quiz Modal
    await page.evaluate(() => {
      if (window.MultiSkillQuizModal && typeof window.MultiSkillQuizModal.open === 'function') {
        window.MultiSkillQuizModal.open('radar');
      }
    });
    await new Promise(r => setTimeout(r, 450));
    await shot('Me', 'Me_07_multi_skill_quiz.png', 'Me — Popup Kiểm tra nhanh đa kỹ năng');
    await page.evaluate(() => {
      document.querySelectorAll('.multi-skill-modal-overlay, .modal-overlay').forEach(el => el.remove());
    });

    // Floating Note
    await page.evaluate(() => {
      if (window.FloatingNote && typeof window.FloatingNote.open === 'function') {
        window.FloatingNote.open();
      }
    });
    await new Promise(r => setTimeout(r, 450));
    await shot('Me', 'Me_08_floating_note.png', 'Me — Sổ tay ghi nhanh (Floating Note)');

  } finally {
    await browser.close();
    server.close();
  }

  const reportData = {
    timestamp: new Date().toISOString(),
    viewport: { width: 360, height: 802, dpr: 3 },
    capturedCount: captured.length,
    layoutIssuesCount: layoutIssues.length,
    captured,
    layoutIssues
  };
  fs.writeFileSync(path.join(OUTPUT_DIR, 'report.json'), JSON.stringify(reportData, null, 2), 'utf8');

  const indexLines = [
    '# Mobile Screenshots Index (360×802)',
    '',
    `Generated: ${reportData.timestamp} | Total: ${captured.length} | Overflow issues: ${layoutIssues.length}`,
    ''
  ];
  for (const folder of FOLDERS) {
    indexLines.push(`## ${folder}/`);
    for (const item of captured.filter(c => c.folder === folder)) {
      indexLines.push(`- \`${item.relPath}\` — ${item.description}`);
    }
    indexLines.push('');
  }
  fs.writeFileSync(path.join(OUTPUT_DIR, 'INDEX.md'), indexLines.join('\n'), 'utf8');
  if (ARTIFACT_DIR) {
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'report.json'), JSON.stringify(reportData, null, 2), 'utf8');
    fs.writeFileSync(path.join(ARTIFACT_DIR, 'INDEX.md'), indexLines.join('\n'), 'utf8');
  }

  console.log(`\n🎉 [COMPLETE] Captured ${captured.length} views across Today/, Skills/, Words/, Me/`);
  console.log(`Index: ${path.join(OUTPUT_DIR, 'INDEX.md')}`);
  console.log(`Layout Issues Detected: ${layoutIssues.length}`);
  if (layoutIssues.length > 0) {
    console.log(JSON.stringify(layoutIssues, null, 2));
  }
}

captureVivoFlow().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
