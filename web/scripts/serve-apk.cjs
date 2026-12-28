// web/scripts/serve-apk.cjs
// Tiny zero-dependency LAN server + fixed QR code for installing the latest debug APK over Wi-Fi.
// Usage:
//   node web/scripts/serve-apk.cjs            # start server on port 8787 + generate QR PNG
//   node web/scripts/serve-apk.cjs --qr-only  # only ensure QR PNG exists & print URL (used by build-apk.cjs)
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const PORT = Number(process.env.APK_PORT) || 8787;
const WEB = path.join(__dirname, '..');
const OUT = path.join(WEB, 'release', 'android');
const APK = path.join(OUT, 'English-Singularity-debug.apk');
const QR_PNG = path.join(OUT, 'apk-install-qr.png');
const QR_URL_FILE = path.join(OUT, 'apk-install-url.txt');

function getLanIp() {
  const ifaces = os.networkInterfaces();
  const candidates = [];
  for (const [name, list] of Object.entries(ifaces)) {
    for (const info of list || []) {
      if (info.family !== 'IPv4' || info.internal) continue;
      const isWifi = /wi-?fi|wlan|wireless/i.test(name);
      const isPrivate = /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(info.address);
      if (isPrivate) candidates.push({ name, address: info.address, score: isWifi ? 2 : 1 });
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.address || '127.0.0.1';
}

function getDownloadUrl(ip) {
  return `http://${ip}:${PORT}/latest.apk`;
}

function ensureQr(url) {
  fs.mkdirSync(OUT, { recursive: true });
  const prevUrl = fs.existsSync(QR_URL_FILE) ? fs.readFileSync(QR_URL_FILE, 'utf8').trim() : '';
  const needPng = !fs.existsSync(QR_PNG) || prevUrl !== url;

  if (needPng) {
    const py = [
      'import sys, qrcode',
      'url, out = sys.argv[1], sys.argv[2]',
      'img = qrcode.make(url, box_size=10, border=3)',
      'img.save(out)',
    ].join('; ');
    const res = spawnSync('python', ['-c', py, url, QR_PNG], { encoding: 'utf8' });
    if (res.status === 0) {
      fs.writeFileSync(QR_URL_FILE, url + '\n', 'utf8');
    } else {
      console.warn('[QR] Could not generate PNG (is Python qrcode installed?):', (res.stderr || '').trim());
    }
  }
}

function printQrInfo(url) {
  console.log(`[QR] Install URL : ${url}`);
  console.log(`[QR] Landing page: http://${getLanIp()}:${PORT}/`);
  if (fs.existsSync(QR_PNG)) console.log(`[QR] QR image    : ${QR_PNG}`);
}

function serveLanding(res) {
  let meta = 'APK not built yet.';
  if (fs.existsSync(APK)) {
    const st = fs.statSync(APK);
    const mb = (st.size / (1024 * 1024)).toFixed(1);
    meta = `${mb} MB · ${st.mtime.toLocaleString()}`;
  }
  const html = `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>English Singularity APK</title>
<style>
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
         background:#0b0b14; color:#f6f6fb; font-family:system-ui,-apple-system,sans-serif; padding:24px; box-sizing:border-box; }
  .card { width:100%; max-width:360px; background:#141422; border-radius:20px; padding:24px; text-align:center; }
  h1 { font-size:20px; margin:0 0 8px; }
  p { font-size:14px; color:#b4b4c6; margin:0 0 20px; }
  a.btn { display:flex; align-items:center; justify-content:center; min-height:52px; border-radius:14px;
          background:#5b5bd6; color:#fff; text-decoration:none; font-size:16px; font-weight:600; }
</style>
</head>
<body>
  <div class="card">
    <h1>English Singularity</h1>
    <p>${meta}</p>
    <a class="btn" href="/latest.apk">Tải &amp; cài bản mới nhất</a>
  </div>
</body>
</html>`;
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(html);
}

function serveApk(res) {
  if (!fs.existsSync(APK)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('APK not found. Run node web/scripts/build-apk.cjs first.');
    return;
  }
  const st = fs.statSync(APK);
  res.writeHead(200, {
    'Content-Type': 'application/vnd.android.package-archive',
    'Content-Disposition': 'attachment; filename="English-Singularity-debug.apk"',
    'Content-Length': st.size,
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(APK).pipe(res);
}

const ip = getLanIp();
const url = getDownloadUrl(ip);
ensureQr(url);
printQrInfo(url);

if (process.argv.includes('--qr-only')) process.exit(0);

const server = http.createServer((req, res) => {
  const reqPath = (req.url || '/').split('?')[0];
  if (reqPath === '/latest.apk') return serveApk(res);
  if (reqPath === '/qr.png' && fs.existsSync(QR_PNG)) {
    res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
    return fs.createReadStream(QR_PNG).pipe(res);
  }
  return serveLanding(res);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.log(`[QR] Server already running on port ${PORT}.`);
    process.exit(0);
  }
  console.error('[QR] Server error:', err.message);
  process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[QR] Listening on 0.0.0.0:${PORT} (Wi-Fi LAN)`);
});
