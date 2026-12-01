'use strict';

const fs = require('fs');
const path = require('path');
const { startServer } = require('./server.cjs');
const { launchBrowser, withTimeout } = require('./browser-pool.cjs');
const { runTier1 } = require('./tier1-coverage.cjs');
const { runTier2 } = require('./tier2-boundaries.cjs');
const { runTier3 } = require('./tier3-combinations.cjs');
const { runTier4 } = require('./tier4-scenarios.cjs');

function parseArgs(argv) {
  const opts = {
    tier: 'all',
    mode: 'dist',
    url: null,
    json: false,
    jsonPath: null,
    filter: null,
    headed: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--tier=')) {
      opts.tier = arg.slice('--tier='.length).toLowerCase();
    } else if (arg === '--tier' && argv[i + 1]) {
      opts.tier = String(argv[++i]).toLowerCase();
    } else if (arg === '--dev') {
      opts.mode = 'dev';
    } else if (arg === '--temp-build') {
      opts.mode = 'temp-build';
    } else if (arg.startsWith('--url=')) {
      opts.mode = 'url';
      opts.url = arg.slice('--url='.length);
    } else if (arg === '--url' && argv[i + 1]) {
      opts.mode = 'url';
      opts.url = argv[++i];
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg.startsWith('--json=')) {
      opts.json = true;
      opts.jsonPath = arg.slice('--json='.length);
    } else if (arg.startsWith('--filter=')) {
      opts.filter = arg.slice('--filter='.length).toLowerCase();
    } else if (arg === '--headed') {
      opts.headed = true;
    }
  }
  return opts;
}

function printReport(report) {
  console.log(`\n=== E2E UI/UX Suite Summary (mode=${report.mode}, url=${report.baseUrl}) ===`);
  for (const t of report.tiers) {
    const status = t.failedChecks === 0 ? 'PASS' : 'FAIL';
    console.log(`[${status}] Tier ${t.tier}: ${t.passedTargets}/${t.totalTargets} targets, ${t.passedChecks}/${t.totalChecks} checks passed (${t.failedChecks} failed)`);
    for (const r of t.results) {
      if (r.passed) continue;
      const failedList = r.checks.filter((c) => !c.ok).map((c) => `${c.name}: ${c.detail}`);
      console.log(`   FAIL [${r.areaId}] ${r.target}`);
      for (const f of failedList) {
        console.log(`      - ${f}`);
      }
    }
  }
  console.log(`\nTotal: ${report.summary.passedChecks}/${report.summary.totalChecks} checks passed (${report.summary.failedChecks} failed) in ${report.durationMs}ms`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const webRoot = path.resolve(__dirname, '..');
  const startTs = Date.now();
  let server = null;
  let browser = null;

  const cleanup = async () => {
    if (browser) {
      try { await browser.close(); } catch (_) {}
      browser = null;
    }
    if (server) {
      try { await server.close(); } catch (_) {}
      server = null;
    }
  };

  process.on('SIGINT', async () => { await cleanup(); process.exit(1); });
  process.on('SIGTERM', async () => { await cleanup(); process.exit(1); });

  try {
    server = await startServer({ mode: opts.mode, url: opts.url, webRoot });
    browser = await launchBrowser({ headed: opts.headed });
    const ctx = { baseUrl: server.baseUrl, browser, filter: opts.filter };

    const runners = [];
    if (opts.tier === 'all' || opts.tier === '1') runners.push({ label: 'Tier 1', fn: () => withTimeout(runTier1(ctx), 240000, 'Tier 1') });
    if (opts.tier === 'all' || opts.tier === '2') runners.push({ label: 'Tier 2', fn: () => withTimeout(runTier2(ctx), 300000, 'Tier 2') });
    if (opts.tier === 'all' || opts.tier === '3') runners.push({ label: 'Tier 3', fn: () => withTimeout(runTier3(ctx), 240000, 'Tier 3') });
    if (opts.tier === 'all' || opts.tier === '4') runners.push({ label: 'Tier 4', fn: () => withTimeout(runTier4(ctx), 180000, 'Tier 4') });

    if (runners.length === 0) {
      throw new Error(`Invalid --tier value: ${opts.tier}. Use 1, 2, 3, 4, or all.`);
    }

    const tiers = [];
    for (const r of runners) {
      if (!opts.json || opts.jsonPath) {
        console.log(`Running ${r.label} against ${server.baseUrl} (${opts.mode})...`);
      }
      const res = await r.fn();
      tiers.push(res);
      if (!opts.json || opts.jsonPath) {
        console.log(`Completed ${r.label}: ${res.passedChecks}/${res.totalChecks} checks passed (${res.failedChecks} failed)`);
      }
    }

    const totalChecks = tiers.reduce((a, t) => a + t.totalChecks, 0);
    const passedChecks = tiers.reduce((a, t) => a + t.passedChecks, 0);
    const failedChecks = tiers.reduce((a, t) => a + t.failedChecks, 0);

    const report = {
      mode: opts.mode,
      baseUrl: server.baseUrl,
      durationMs: Date.now() - startTs,
      summary: { totalChecks, passedChecks, failedChecks, passed: failedChecks === 0 },
      tiers,
    };

    if (opts.jsonPath) {
      fs.writeFileSync(path.resolve(opts.jsonPath), JSON.stringify(report, null, 2), 'utf8');
      printReport(report);
    } else if (opts.json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      printReport(report);
    }

    process.exitCode = failedChecks === 0 ? 0 : 1;
  } catch (err) {
    console.error('E2E Runner Fatal Error:', err && err.stack ? err.stack : err);
    process.exitCode = 1;
  } finally {
    await cleanup();
  }
}

main();
