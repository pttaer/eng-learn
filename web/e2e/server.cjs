'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const net = require('net');
const { spawn, execFileSync } = require('child_process');

function getEphemeralPort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
};

function startStaticServer(distDir) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(path.join(distDir, 'index.html'))) {
      reject(new Error(`Static build missing index.html at: ${distDir}`));
      return;
    }
    const server = http.createServer((req, res) => {
      const rawUrl = (req.url || '/').split('?')[0];
      let relPath = decodeURIComponent(rawUrl === '/' ? '/index.html' : rawUrl);
      if (relPath.endsWith('/')) relPath += 'index.html';
      const resolved = path.resolve(distDir, '.' + relPath);
      if (!resolved.startsWith(path.resolve(distDir))) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }
      fs.readFile(resolved, (err, data) => {
        if (err) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not found');
          return;
        }
        const ext = path.extname(resolved).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
        res.end(data);
      });
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const baseUrl = `http://127.0.0.1:${addr.port}/`;
      resolve({
        mode: 'static',
        baseUrl,
        port: addr.port,
        close: () => new Promise((res) => {
          if (typeof server.closeAllConnections === 'function') server.closeAllConnections();
          server.close(() => res());
        }),
      });
    });
  });
}

function killProcessTree(child) {
  if (!child || child.killed) return;
  try {
    if (process.platform === 'win32' && child.pid) {
      execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      child.kill('SIGTERM');
    }
  } catch (_) {
    // Process already exited
  }
}

function stripAnsi(str) {
  return String(str).replace(/\x1b\[[0-9;]*m/g, '');
}

async function startViteDevServer(webRoot, timeoutMs = 30000) {
  const viteBin = path.join(webRoot, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(viteBin)) {
    throw new Error(`Vite binary not found at ${viteBin}`);
  }
  const port = await getEphemeralPort();
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [viteBin, '--host', '127.0.0.1', '--port', String(port), '--strictPort', 'false'],
      { cwd: webRoot, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }
    );

    let settled = false;
    let logs = '';
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        killProcessTree(child);
        reject(new Error(`Vite dev server timed out after ${timeoutMs}ms. Output:\n${logs}`));
      }
    }, timeoutMs);

    function onChunk(chunk) {
      const clean = stripAnsi(chunk);
      logs += clean;
      const match = clean.match(/http:\/\/(?:127\.0\.0\.1|localhost):(\d+)\/?/);
      if (match && !settled) {
        settled = true;
        clearTimeout(timer);
        const port = Number(match[1]);
        resolve({
          mode: 'dev',
          baseUrl: `http://127.0.0.1:${port}/`,
          port,
          close: async () => {
            killProcessTree(child);
          },
        });
      }
    }

    child.stdout.on('data', onChunk);
    child.stderr.on('data', onChunk);
    child.on('exit', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`Vite dev server exited prematurely (code=${code}). Output:\n${logs}`));
      }
    });
  });
}

async function startTempBuildServer(webRoot, timeoutMs = 90000) {
  const viteBin = path.join(webRoot, 'node_modules', 'vite', 'bin', 'vite.js');
  if (!fs.existsSync(viteBin)) {
    throw new Error(`Vite binary not found at ${viteBin}`);
  }
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eng-e2e-dist-'));
  try {
    execFileSync(
      process.execPath,
      [viteBin, 'build', '--outDir', tmpDir, '--emptyOutDir'],
      { cwd: webRoot, timeout: timeoutMs, stdio: 'pipe', windowsHide: true }
    );
    const srv = await startStaticServer(tmpDir);
    const origClose = srv.close;
    return {
      ...srv,
      mode: 'temp-build',
      tempDir: tmpDir,
      close: async () => {
        await origClose();
        fs.rmSync(tmpDir, { recursive: true, force: true });
      },
    };
  } catch (err) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    throw err;
  }
}

async function startServer(opts = {}) {
  const webRoot = opts.webRoot || path.resolve(__dirname, '..');
  const mode = opts.mode || 'dist';

  if (mode === 'url') {
    if (!opts.url) throw new Error('--url requires a URL argument');
    const baseUrl = opts.url.endsWith('/') ? opts.url : `${opts.url}/`;
    return { mode: 'url', baseUrl, port: null, close: async () => {} };
  }
  if (mode === 'dev') {
    return startViteDevServer(webRoot);
  }
  if (mode === 'temp-build') {
    return startTempBuildServer(webRoot);
  }
  return startStaticServer(path.join(webRoot, 'dist'));
}

module.exports = {
  startStaticServer,
  startViteDevServer,
  startTempBuildServer,
  startServer,
};
