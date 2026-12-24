/**
 * verify-reading-quality-audit.cjs
 * Checks every article in web/content/reading.md
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('=== VERIFYING READING QUALITY & PEDAGOGICAL AUDIT ===');

const repoRoot = path.resolve(__dirname, '..', '..');
const webDir = path.join(repoRoot, 'web');

let passedTests = 0;
let totalTests = 0;

function test(name, fn) {
  totalTests++;
  try {
    fn();
    console.log(`  ✓ [PASS] ${name}`);
    passedTests++;
  } catch (err) {
    console.error(`  ✗ [FAIL] ${name}`);
    console.error(`    Error: ${err.message}`);
    process.exitCode = 1;
  }
}

// 1. Audit reading.md (Intensive Reading Articles)
test('Verify web/content/reading.md articles and 4-pass structure', () => {
  const mdPath = path.join(webDir, 'content', 'reading.md');
  assert(fs.existsSync(mdPath), 'reading.md must exist');
  const text = fs.readFileSync(mdPath, 'utf8');
  const rawArticles = text.split('<!-- ARTICLE:');
  assert(rawArticles.length >= 22, `Expected at least 21 articles, found ${rawArticles.length - 1}`);

  for (let i = 1; i < rawArticles.length; i++) {
    const art = rawArticles[i];
    const idMatch = art.match(/id:\s*([^\r\n]+)/);
    const cefrMatch = art.match(/cefrLevel:\s*([A-Z0-9]+)/);
    assert(idMatch, `Article ${i} missing id`);
    assert(cefrMatch, `Article ${i} missing cefrLevel`);
    const id = idMatch[1].trim();

    // Comprehension checks
    const compSection = art.match(/### Comprehension Checks([\s\S]*?)(## Syntax Dissection|$)/);
    assert(compSection, `Article ${id} missing Comprehension Checks`);
    const qMatches = [...compSection[1].matchAll(/- Q:\s*([^\r\n]+)\r?\n\s*A:\s*([^\r\n]+)/g)];
    assert(qMatches.length >= 2, `Article ${id} must have at least 2 comprehension checks`);
    for (const qm of qMatches) {
      assert(qm[1].trim().length > 5, `Article ${id} question too short: "${qm[1]}"`);
      assert(qm[2].trim().length > 2, `Article ${id} answer too short: "${qm[2]}"`);
    }

    // Syntax dissection with Vietnamese guidance
    const syntaxSection = art.match(/## Syntax Dissection([\s\S]*?)(## Sentence Mining|$)/);
    assert(syntaxSection, `Article ${id} missing Syntax Dissection`);
    assert(syntaxSection[1].includes('(') && syntaxSection[1].includes(')'), `Article ${id} syntax analysis should include Vietnamese translation/guidance`);

    // Sentence mining targets in context sentence
    const miningSection = art.match(/## Sentence Mining([\s\S]*?)(<!-- ARTICLE:|$)/);
    if (miningSection) {
      const mBlocks = miningSection[1].split(/###\s+/).filter(Boolean);
      for (const b of mBlocks) {
        const targetWord = b.trim().split('\n')[0].trim();
        const sentenceMatch = b.match(/- \*\*Sentence\*\*:\s*([^\r\n]+)/);
        if (sentenceMatch) {
          const sent = sentenceMatch[1].trim();
          const wordRegex = new RegExp('\\b' + targetWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
          assert(wordRegex.test(sent), `Article ${id}: target word "${targetWord}" must appear in sentence: "${sent}"`);
        }
      }
    }
  }
});

console.log(`\nResults: ${passedTests}/${totalTests} reading quality test suites passed cleanly.`);
if (process.exitCode) {
  process.exit(process.exitCode);
}

