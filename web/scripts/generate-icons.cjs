const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
].filter(Boolean);

function findBrowser() {
  const found = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
  if (!found) {
    throw new Error('Could not find Chrome or Edge for SVG icon rasterization. Set CHROME_PATH.');
  }
  return found;
}

async function renderSvgToPng(browser, svgText, size, outputPath) {
  const page = await browser.newPage();
  try {
    await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>
      html, body { margin: 0; padding: 0; width: ${size}px; height: ${size}px; overflow: hidden; background: transparent; }
      svg { display: block; width: ${size}px; height: ${size}px; }
    </style></head><body>${svgText}</body></html>`;
    await page.setContent(html, { waitUntil: 'load' });
    await page.screenshot({ path: outputPath, type: 'png', omitBackground: false });
    const bytes = fs.statSync(outputPath).size;
    console.log(`[PWA ICON] Generated ${outputPath} (${size}x${size}, ${bytes} bytes)`);
  } finally {
    await page.close();
  }
}

async function main() {
  const publicDir = path.resolve(__dirname, '../public');
  if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });

  const svgPath = path.join(publicDir, 'icon.svg');
  const p192 = path.join(publicDir, 'icon-192.png');
  const p512 = path.join(publicDir, 'icon-512.png');

  if (!fs.existsSync(svgPath)) {
    throw new Error(`Missing source icon SVG: ${svgPath}`);
  }

  if (!process.argv.includes('--force') && fs.existsSync(p192) && fs.existsSync(p512)) {
    console.log('[PWA ICON] Icons exist in public/ (skipping generation, use --force to overwrite)');
    return;
  }

  const svgText = fs.readFileSync(svgPath, 'utf8');
  const browser = await puppeteer.launch({
    executablePath: findBrowser(),
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });
  try {
    await renderSvgToPng(browser, svgText, 512, p512);
    await renderSvgToPng(browser, svgText, 192, p192);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[PWA ICON] Failed:', err.message);
  process.exit(1);
});
