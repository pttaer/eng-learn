const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const routerSrc = fs.readFileSync(path.join(__dirname, '../src/core/router.ts'), 'utf8');

test('Router defines iOS hub routes, lab routes, and parent lookup helper', () => {
  for (const r of ["'skills'", "'words'", "'me'", "'escape'", "'sounds'", "'email'"]) {
    assert.ok(routerSrc.includes(r), `Missing RouteId ${r} in router.ts`);
  }
  assert.ok(routerSrc.includes('export function getParentHub('), 'router.ts must export getParentHub()');
});

