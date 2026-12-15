'use strict';

/**
 * On-Device Full-View E2E Autotest Runner (ADB WebView CDP + Headless Mobile Fallback)
 *
 * Usage:
 *   node e2e/device/run-device.cjs                  # Run on connected Android device (cold-start reset)
 *   node e2e/device/run-device.cjs --keep-data      # Run without wiping device localStorage/pm clear
 *   node e2e/device/run-device.cjs --headless       # Run on local headless Chrome (360x800)
 *   node e2e/device/run-device.cjs --filter=03      # Run matching flow(s) only
 *   node e2e/device/run-device.cjs --port=9222      # Custom ADB forward port
 */

const fs = require('fs');
const path = require('path');
const { connectSession } = require('./driver.cjs');

const FLOWS = [
  { id: '01-onboarding-shell', run: require('./flows/01-onboarding-shell.cjs') },
  { id: '02-tree-singularity', run: require('./flows/02-tree-singularity.cjs') },
  { id: '03-core-skills', run: require('./flows/03-core-skills.cjs') },
  { id: '04-words-grammar', run: require('./flows/04-words-grammar.cjs') },
  { id: '05-practice-drills', run: require('./flows/05-practice-drills.cjs') },
  { id: '06-analytics-cockpit-settings', run: require('./flows/06-analytics-cockpit-settings.cjs') },
];

const REPORTS_DIR = path.resolve(__dirname, '../../../reports');

function parseArgs(argv) {
  const opts = { headless: false, keepData: false, slow: false, filter: null, port: 9222, serial: null, emulator: false };
  for (const a of argv) {
    if (a === '--headless') opts.headless = true;
    else if (a === '--keep-data') opts.keepData = true;
    else if (a === '--slow') opts.slow = true;
    else if (a === '--emulator') opts.emulator = true;
    else if (a.startsWith('--serial=')) opts.serial = a.slice('--serial='.length);
    else if (a.startsWith('--filter=')) opts.filter = a.slice('--filter='.length).toLowerCase();
    else if (a.startsWith('--port=')) opts.port = Number(a.slice('--port='.length)) || 9222;
  }
  return opts;
}

function writeReports(report) {
  fs.mkdirSync(REPORTS_DIR, { recursive: true });
  const jsonPath = path.join(REPORTS_DIR, 'device-e2e-report.json');
  const mdPath = path.join(REPORTS_DIR, 'device-e2e-report.md');

  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf8');

  const lines = [
    `# On-Device Full-View E2E Report`,
    ``,
    `- **Mode:** \`${report.mode}\`${report.serial ? ` (\`${report.serial}\`)` : ''}`,
    `- **Timestamp:** ${report.timestamp}`,
    `- **Duration:** ${report.durationMs}ms`,
    `- **Result:** ${report.passed}/${report.total} passed (${report.failed} failed)`,
    ``,
  ];

  const failures = report.results.filter((r) => !r.passed);
  if (failures.length > 0) {
    lines.push(`## Failures & Detected Flaws (${failures.length})`, ``);
    for (const f of failures) {
      lines.push(`### [${f.severity}] ${f.id}: ${f.name}`);
      lines.push(`- **Flow:** \`${f.flow}\``);
      lines.push(`- **Detail:** ${f.detail}`);
      if (f.screenshot) lines.push(`- **Screenshot:** \`${f.screenshot}\``);
      lines.push(``);
    }
  } else {
    lines.push(`## All Checks Passed`, ``);
  }

  lines.push(`## All Checks (${report.total})`, ``, `| ID | Flow | Name | Status | Severity | Duration |`, `| --- | --- | --- | --- | --- | --- |`);
  for (const r of report.results) {
    lines.push(`| ${r.id} | ${r.flow} | ${r.name} | ${r.passed ? 'PASS' : 'FAIL'} | ${r.severity} | ${r.durationMs}ms |`);
  }
  lines.push(``);

  fs.writeFileSync(mdPath, lines.join('\n'), 'utf8');
  return { jsonPath, mdPath };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const startedAt = Date.now();
  const ctx = await connectSession({
    headless: opts.headless,
    keepData: opts.keepData,
    slow: opts.slow,
    cdpPort: opts.port,
    targetSerial: opts.serial,
    preferEmulator: opts.emulator,
  });

  console.log(`\n=== Running On-Device Full-View E2E (mode=${ctx.mode}${ctx.serial ? `, serial=${ctx.serial}` : ''}) ===`);

  try {
    const selected = opts.filter
      ? FLOWS.filter((f) => f.id.toLowerCase().includes(opts.filter))
      : FLOWS;

    for (const flow of selected) {
      console.log(`\n▶ Flow: ${flow.id}`);
      await flow.run(ctx);
    }
  } finally {
    await ctx.cleanup();
  }

  const passed = ctx.results.filter((r) => r.passed).length;
  const failed = ctx.results.length - passed;
  const report = {
    mode: ctx.mode,
    serial: ctx.serial,
    timestamp: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    total: ctx.results.length,
    passed,
    failed,
    results: ctx.results,
  };

  const { jsonPath, mdPath } = writeReports(report);
  console.log(`\n=== Summary: ${passed}/${ctx.results.length} passed (${failed} failed) in ${report.durationMs}ms ===`);
  console.log(`Report MD:   ${mdPath}`);
  console.log(`Report JSON: ${jsonPath}`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('[Runner Fatal]', err);
  process.exit(2);
});

