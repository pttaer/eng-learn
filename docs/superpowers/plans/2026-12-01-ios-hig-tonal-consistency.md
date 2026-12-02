# Apple iOS HIG Tonal System & Cross-App Visual Consistency Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unify Main App (`web/index.html`) and IELTS Academic Suite (`web/ielts.html`) under an Apple iOS Human Interface Guidelines (HIG) tonal design grammar—eliminating 2-row Atomic Card headers, asymmetric button strips, orphaned timer labels, stacked Floating Note chrome, and nested bordered boxes—without regressing any layout, i18n, or E2E contract.

**Architecture:** Apply iOS grouped tonal elevation (`--bg-surface` -> `--bg-surface-sunk` / `--bg-surface-elevated`) instead of nested `1px` hairline borders, standardize single-row Atomic Card HUD headers across `atomic-card.css` + `ux-a.css`, enforce symmetric CTA + 50/50 secondary action grids across dossiers, unify inline iOS metric/timer strips (`reading-dossier.ts`, `reading-drills.ts`), and streamline `FloatingNote` into an iOS Notes Sheet (`floating-note.ts` + `floating-note.css`). All existing DOM IDs, hooks, `AGENTS.md` §1 invariants, and `2433`-key i18n parity remain intact.

**Tech Stack:** TypeScript, Vanilla CSS (`variables.css` tokens), Vite, Node native test runner (`node --test`), `puppeteer-core` E2E + Mobile QA suite.

**Spec:** Approved user direction from `/brainstorming` — Approach 1: *Apple iOS HIG Tonal System + Shared UI Primitives* across Main App & IELTS Suite (`375×812` mobile-first + desktop parity, Dark & Light themes).

## Global Constraints

- Single responsive breakpoint boundary at `768px` (`max-width: 768px` / `(width > 768px)`); no extra 360/600/640/800/900px media queries.
- Minimum interactive tap target `>= 44×44px` on mobile (`var(--touch-target-min, 44px)`).
- Universal button border-radius `--radius-btn: 10px` on all non-circular buttons (`border-radius: 50%` reserved for circle icon buttons).
- Zero concentric double outlines (never place a bordered card/control bar directly inside another bordered card; use tonal shifts).
- Kickers maintain `11px` floor (`--font-kicker`), uppercase, tracking `0.08em`; no decorative filled stars (`★`, `✦`, `✨`).
- Strict `100%` EN/VI i18n key parity verified via `node web/scripts/verify-i18n.cjs` (any new user-facing key added to both `EN_DICTIONARY` and `VI_DICTIONARY`).
- Preserve existing interactive IDs & selectors referenced by `web/e2e/routes-manifest.cjs`, `verify-mobile-touch-qa.cjs`, `verify-floating-note.cjs`, and `verify-blitz-mode.cjs`.

---

### Task 1: Atomic Card Single-Row HUD Header (Listening, Vocab, Collocations, Grammar)

**Files:**
- Modify: `web/src/assets/styles/ux-a.css:156-165`
- Modify: `web/src/assets/styles/atomic-card.css:417-483`
- Modify: `web/src/core/atomic-card.ts:134-145` & `:222-233`
- Test: `web/e2e/run-e2e.cjs` (Tier 1 & Tier 3 `#listen`, `#vocab`, `#colloc`, `#grammar`)

**Interfaces:**
- Preserves `.card-header-bar`, `.card-meta-left`, `.card-badge-status`, `.card-index-counter`, `.card-audio-btn`, `.btn-audio-speak`.
- Produces a guaranteed single-row card header on `375px` mobile (eliminating the blank left hole on row 2).

- [ ] **Step 1: Add layout regression check for single-row `.card-header-bar` in a scratch/unit verification script**

Create or append an assertion check (using existing Puppeteer mobile QA or E2E DOM probe) confirming `.card-header-bar` on `#listen` and `#vocab` at `375×812` stays `<= 56px` tall with `.card-meta-left` and `.card-meta-right` sharing the same vertical band (`Math.abs(leftRect.top - rightRect.top) < 16`).

```js
// Verification snippet executed after build via node on dist:
const hdr = document.querySelector('.card-header-bar');
const left = hdr?.querySelector('.card-meta-left')?.getBoundingClientRect();
const right = hdr?.querySelector('.card-meta-right')?.getBoundingClientRect();
// Expect both on single compact band: height <= 56 && Math.abs(left.top - right.top) < 20
```

- [ ] **Step 2: Remove the mobile `flex-wrap: wrap` override in `ux-a.css` that forces row-2 wrap**

In `web/src/assets/styles/ux-a.css:156-165`:
```css
  .card-header-bar {
    flex-wrap: nowrap;
    gap: 8px;
  }

  .card-meta-left {
    flex-wrap: nowrap;
    min-width: 0;
    gap: 6px;
  }
```

- [ ] **Step 3: Compact `.card-header-bar` & `.card-audio-btn` on mobile in `atomic-card.css` and concise audio label**

In `web/src/assets/styles/atomic-card.css:428-482`:
```css
  .card-meta-left,
  .header-left {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    flex: 1 1 auto;
    flex-wrap: nowrap;
    overflow: hidden;
  }

  .card-meta-left .telemetry-badge {
    font-size: 11px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
    flex: 0 1 auto;
  }

  .card-audio-btn,
  .btn-audio-speak {
    min-width: var(--touch-target-min);
    min-height: var(--touch-target-min);
    padding: 0 10px;
    font-size: var(--font-kicker);
    border-radius: var(--radius-btn, 10px);
    white-space: nowrap;
    gap: 4px;
    flex-shrink: 0;
  }

  .card-audio-btn .audio-label,
  .btn-audio-speak .audio-label {
    display: none;
  }
```
And in `web/src/core/atomic-card.ts:143` & `230`, wrap `${t('card.audio', undefined, 'AUDIO')}` inside `<span class="audio-label">...</span>` (preserving `aria-label` + `title` on the button so screen readers and desktop keep full label while mobile renders a crisp `44×44` icon pill next to `01 / 09`).

- [ ] **Step 4: Build & verify `#listen`, `#vocab`, `#colloc`, `#grammar` single-row headers**

Run: `cd e:\Eng\web && npm run build && npm test && npm run test:mobile`
Expected: Build green, `99/99` verify scripts pass, 0 overflow.

---

### Task 2: Symmetric iOS Action Grid for Mediation Workbench & Shared Action Bars

**Files:**
- Modify: `web/src/assets/styles/dossiers.css:6107-6143`
- Modify: `web/src/assets/styles/ux-c.css:2599-2604`
- Test: `web/e2e/run-e2e.cjs --tier=1` (`#mediate`)

**Interfaces:**
- Preserves `.workbench-actions-bar`, `.btn-evaluate-resolution`, `.btn-toggle-exemplar`, `.btn-reset-draft`.
- Produces Row 1 = 100% Primary CTA (`Evaluate Response`), Row 2 = symmetric 50/50 split (`Model Benchmark` | `Clear`) filling full width cleanly with tonal iOS fill.

- [ ] **Step 1: Replace wrap flex with clean iOS grid on mobile `.workbench-actions-bar`**

In `web/src/assets/styles/dossiers.css:6107-6143`:
```css
.workbench-actions-bar {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-8);
  margin-bottom: var(--space-12);
  flex-shrink: 0;
  width: 100%;
}

.btn-evaluate-resolution {
  grid-column: 1 / -1;
  width: 100%;
  background: var(--accent-cyan) !important;
  color: #080a0f !important;
  border: none !important;
  font-weight: 700 !important;
  min-height: 44px;
  padding: 10px 16px;
  border-radius: var(--radius-btn, 10px);
}

.btn-toggle-exemplar,
.btn-reset-draft {
  width: 100%;
  min-height: 44px;
  padding: 8px 12px;
  background: var(--bg-surface-elevated, rgba(255, 255, 255, 0.06)) !important;
  border: none !important;
  color: var(--ink-secondary) !important;
  border-radius: var(--radius-btn, 10px);
  justify-content: center;
  transition: background-color var(--duration-fast), color var(--duration-fast);
}
```
And on desktop (`@media (width > 768px)`), set `.workbench-actions-bar { display: flex; flex-wrap: nowrap; align-items: center; } .btn-evaluate-resolution { width: auto; flex: 1 1 auto; } .btn-toggle-exemplar, .btn-reset-draft { width: auto; flex: 0 0 auto; }` so desktop remains a clean single inline toolbar while mobile is a symmetric 1 + 2 iOS grid.

- [ ] **Step 2: Build & verify `#mediate` action buttons alignment**

Run: `cd e:\Eng\web && npm run build && node e2e/run-e2e.cjs --tier=1`
Expected: `211/211` checks pass; no asymmetrical gap beside `Xóa bài`.

---

### Task 3: Reading Skim Timer iOS Widget Bar

**Files:**
- Modify: `web/src/assets/styles/dossiers.css:1992-2104` & `:6575-6639`
- Test: `web/e2e/run-e2e.cjs --tier=4` (`S2 Reading Pass Switcher & Interactive Tab Flow`)

**Interfaces:**
- Preserves `.skim-timer-bar`, `.skim-timer-info`, `.val-time`, `.skim-timer-actions`, `.btn-toggle-timer`, `.btn-toggle-focus`.
- Produces a single integrated iOS tonal bar on mobile: Row 1 has `[ ⏱ 01:00 ]` paired cleanly with `[ ▶ Bắt đầu 60s Đọc lướt ]` (`flex: 1`) on the same horizontal track, and Row 2 has full-width `[ ◎ Tập trung Tiêu đề ]` (or inline on wide desktop) with `border: none` tonal elevation.

- [ ] **Step 1: Redesign `.skim-timer-bar` tonal surface & mobile grid in `dossiers.css`**

In `web/src/assets/styles/dossiers.css:6575-6639` (under `@media (max-width: 768px)`):
```css
  .skim-timer-bar {
    display: grid !important;
    grid-template-columns: auto minmax(0, 1fr) !important;
    align-items: center !important;
    gap: 8px !important;
    padding: 10px !important;
    width: 100% !important;
    box-sizing: border-box !important;
    border-radius: var(--radius-squircle-md, 16px) !important;
    border: none !important;
    background: var(--bg-surface-sunk, #0d121c) !important;
    box-shadow: none !important;
    margin-bottom: 10px !important;
  }

  .skim-timer-actions {
    display: contents !important;
  }

  .skim-timer-actions .btn-toggle-timer {
    width: 100% !important;
    min-height: var(--touch-target-min, 44px) !important;
    justify-content: center !important;
  }

  .skim-timer-actions .btn-toggle-focus {
    grid-column: 1 / -1 !important;
    width: 100% !important;
    min-height: var(--touch-target-min, 44px) !important;
    background: var(--bg-card, #182030) !important;
    justify-content: center !important;
  }
```
Notice how clean `display: contents` on `.skim-timer-actions` on mobile is: DOM stays 100% backward compatible for all selectors and event listeners, while CSS Grid automatically places `.skim-timer-info` (`⏱ 01:00`) + `.btn-toggle-timer` (`▶ Bắt đầu 60s Đọc lướt`) flush across Row 1, and `.btn-toggle-focus` (`◎ Tập trung Tiêu đề`) full-width across Row 2!

- [ ] **Step 2: Build & run Reading E2E + Mobile QA**

Run: `cd e:\Eng\web && npm run build && npm run test:mobile`
Expected: All mobile assertions pass across `375×812`, `393×852`, `360×800`.

---

### Task 4: IELTS Reading Drills HUD iOS Health-Style Refactor

**Files:**
- Modify: `web/src/ielts/views/reading-drills.ts:447-460`
- Modify: `web/src/ielts/ielts.css:4263-4302` & `:5813-5854`
- Test: `web/e2e/run-e2e.cjs --tier=1` (`ielts#reading-drills`)

**Interfaces:**
- Preserves `#drills-mastered-count`, `#btn-toggle-synonyms`, `.ie-drills-hud`, `.ie-hud-metric`, `.ie-hud-num`, `.ie-hud-actions`.
- Eliminates 2-tone split `0 / 14` + wrapped `DRILLS\nMASTERED` + hairline border clutter; adopts iOS tonal card + crisp inline metric baseline + tonal grouped buttons.

- [ ] **Step 1: Group metric row cleanly in `reading-drills.ts:447-460`**

```ts
  hud.innerHTML = `
    <div class="ie-hud-metric">
      <div class="ie-hud-metric-readout">
        <span class="ie-hud-num" id="drills-mastered-count">0 / 14</span>
        <span class="ie-hud-label">${t('rdrills.drills_mastered', undefined, 'Drills Mastered')}</span>
      </div>
      ${isWeaknessFirst ? `<span class="ie-hud-mode-chip">${t('rdrills.weakness_first', undefined, '🎯 Weakness-First')}</span>` : ''}
    </div>
    <div class="ie-hud-actions">
      <a href="#reading" class="ie-btn ie-btn-sm ie-btn-back"><span class="ie-back-arrow">←</span> ${t('rdrills.btn_back_passages', undefined, 'Back to Full Passages')}</a>
      <button type="button" class="ie-btn ie-btn-sm" id="btn-toggle-synonyms" aria-pressed="false">
        🔄 ${t('rdrills.btn_toggle_synonyms', undefined, 'Toggle Synonym Engine')}
      </button>
    </div>
  `;
```

- [ ] **Step 2: Apply iOS tonal hierarchy to `.ie-drills-hud` & `.ie-hud-actions` in `ielts.css`**

In `web/src/ielts/ielts.css:4263-4302` and `:5813-5854`:
- Set `.ie-drills-hud` to `border: none; background: var(--bg-surface-sunk); border-radius: var(--radius-squircle-md, 16px);`
- Set `.ie-hud-metric` on mobile to `display: flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%;`
- Set `.ie-hud-metric-readout` to `display: inline-flex; align-items: baseline; gap: 6px; min-width: 0; white-space: nowrap;`
- Set `.ie-hud-num` to uniform `font-family: var(--font-mono); font-size: var(--font-h2, 20px); font-weight: 800; color: var(--ink-primary);` and `.ie-hud-label` to `font-size: var(--font-kicker); color: var(--ink-muted); font-weight: 600; white-space: nowrap;`
- Style `.ie-hud-mode-chip` as subtle tinted capsule (`background: var(--accent-gold-soft); color: var(--accent-gold); border: none; padding: 4px 10px; border-radius: var(--radius-pill, 9999px); font-size: var(--font-kicker); font-weight: 700; white-space: nowrap; flex-shrink: 0;`)
- Style `.ie-hud-actions .ie-btn` on mobile with clean iOS surface (`background: var(--bg-card) !important; border: none !important;` in Dark `#182030` / Light `#ffffff`) so actions look cohesive in both Light and Dark themes!

- [ ] **Step 3: Build & verify `#reading-drills` on `ielts.html`**

Run: `cd e:\Eng\web && npm run build && node scripts/verify-i18n.cjs && npm test`
Expected: `2433` EN/VI keys match, `99/99` verify pass.

---

### Task 5: Floating Note iOS Notes Sheet Streamlining

**Files:**
- Modify: `web/src/modules/floating-note.ts:291-361`
- Modify: `web/src/assets/styles/floating-note.css:280-520` & `:575-660`
- Test: `web/scripts/verify-floating-note.cjs` (via `npm test`), E2E Tier 4 (`floatingNote`)

**Interfaces:**
- Preserves `#floating-note-window`, `#fn-btn-new`, `#fn-btn-maximize`, `#fn-btn-minimize`, `#fn-btn-turn-off`, `#floating-note-categories`, `#floating-note-tabs-strip`, `#floating-note-title-input`, `.floating-note-toolbar`, `#floating-note-textarea`, `#fn-word-count`, `#fn-char-count`, `#fn-save-status`.
- Removes duplicate `#fn-footer-turn-off` from the footer (turn-off already lives in header `#fn-btn-turn-off`), flattens tab switcher into clean horizontal iOS segmented pills (no floating half-tab purple top stripe), adds clean scroll fade on toolbar, removes purple textarea focus border unless `:focus-visible`, and fits footer onto 1 balanced iOS status bar (`123 từ • 543 ký tự` left, `● Đã lưu` right).

- [ ] **Step 1: Clean up `floating-note.ts` footer (single row status bar) and remove redundant duplicate footer turn-off button**

Check `floating-note.ts:348-360` (and remove dead `#fn-footer-turn-off` listener at `:433`, keeping header `#fn-btn-turn-off` active):
```html
      <footer class="floating-note-footer">
        <div class="floating-note-telemetry-left">
          <span id="fn-word-count">0 words</span>
          <span>•</span>
          <span id="fn-char-count">0 chars</span>
        </div>
        <div class="floating-note-telemetry-right">
          <span id="fn-save-status"><span class="save-status-dot"></span>${t('note.saved', undefined, 'Saved')}</span>
        </div>
      </footer>
```

- [ ] **Step 2: Unify Floating Note iOS Sheets spacing & pill styles in `floating-note.css`**

- `.floating-note-window` & header/body/footer: consistent `--bg-card` modal sheet with clean `--bg-surface-sunk` inner blocks (`border: none`), zero stacked hairline dividers where tonal shifts suffice.
- `.floating-cat-chip` & `.floating-note-tool-btn`: shared single chip rhythm (`min-height: 36px` desktop / `44px` mobile, uniform `padding: 6px 12px`, `border-radius: var(--radius-btn, 10px)`, tonal background).
- `.floating-note-tab-item`: replace awkward folder-tab half-pill (`border-radius: 10px 10px 0 0` + top bar) inside `.floating-note-tabs-strip` with uniform iOS tonal pill (`border-radius: var(--radius-btn, 10px); background: var(--bg-surface);`) and `.floating-note-tab-item.active { background: var(--accent-gold-soft) !important; color: var(--accent-gold) !important; box-shadow: none !important; }` — wait: verify Invariant 16 in `AGENTS.md` §1! Invariant 16 applies to equal-grid Folder Tabs (e.g. Word/Quiz/Quests/Pillars); a dynamic horizontal note list strip is NOT a fixed N-tab widget, so tonal active pills align cleanly with `Sổ tay` without floating folder shoulders!
- `.floating-note-textarea`: use clean `background: var(--bg-surface-sunk)` without persistent focus border on initial modal open (`box-shadow: none` on plain `:focus`, keeping subtle `--bg-surface` shift on focus and accessibility ring only on `:focus-visible`).

- [ ] **Step 3: Run `verify-floating-note.cjs` & `npm test`**

Run: `cd e:\Eng\web && node scripts/verify-floating-note.cjs && npm test`
Expected: `[PASS] Floating Note verification` + `99/99` verify scripts pass.

---

### Task 6: App-Wide iOS Tonal Layer Pass (Remove Remaining Nested Borders Across Main App & IELTS Suite)

**Files:**
- Modify: `web/src/assets/styles/dossiers.css:3758-3775` & `:4325-4345` (Speed Blitz `.blitz-mechanic-card`) & `:5350-5410` (Speaking anchor/vocab nested cards if bordered)
- Modify: `web/src/assets/styles/ux-c.css:2426-2437`
- Modify: `web/src/ielts/ielts.css:558-571` & add `.ie-passage .ie-testbar` / `.ie-passage details` tonal flattening rule
- Test: Full `npm run build`, `npm test`, `npm run test:boundaries`, `npm run test:mobile`, `npm run test:e2e`, plus fresh 38-view mobile screenshot capture & visual audit.

**Interfaces:**
- Eliminates remaining nested `1px` borders inside parent cards:
  - `Speed Blitz` (`12-blitz.png`): `.blitz-mechanic-card` (`border: none; background: var(--bg-surface-sunk);`)
  - `IELTS Speaking Simulator` (`11-ielts-speaking-simulator.png`): `.ie-passage .ie-testbar` (`border: none; background: var(--bg-surface-sunk); position: static;`)
  - `IELTS Listening Traps` (`07-ielts-listening-traps.png`): `.ie-traps-stage > *` nested bordered containers flattened via tonal layer
  - `IELTS Writing Studio` (`09-ielts-writing-studio.png`): `.ie-passage details` (`border: none; background: var(--bg-surface-sunk); border-radius: 10px;`)

- [ ] **Step 1: Flatten nested `.ie-passage .ie-testbar` & `.ie-passage details` in `ielts.css`**

In `web/src/ielts/ielts.css` (right below `.ie-testbar` around line 571):
```css
.ie-passage .ie-testbar,
.ie-card .ie-testbar,
.ie-passage > details {
  position: static;
  border: none !important;
  background: var(--bg-surface-sunk);
  box-shadow: none;
  border-radius: var(--radius-btn, 10px);
}
```

- [ ] **Step 2: Flatten `.blitz-mechanic-card` in `dossiers.css` and `ux-c.css`**

Read lines `3750-3785` of `dossiers.css` and lines `2420-2445` of `ux-c.css`, ensure `.blitz-mechanic-card` uses `border: none; background: var(--bg-surface-sunk);` cleanly on both mobile and desktop.

- [ ] **Step 3: Full Build, Unit/Verify/Boundary/Mobile/E2E Verification + Screenshot Audit**

Run:
```powershell
cd e:\Eng\web
npm run build
npm test
npm run test:boundaries
npm run test:mobile
npm run test:e2e
```
Expected: Exit code `0` across all 5 suites (`99/99 verify`, `2433 EN/VI`, `ALL MOBILE TOUCH QA INVARIANTS PASSED`, `730/730 E2E`).
Then re-capture all 38 mobile screenshots and inspect updated PNGs via `read_file` to confirm every view reflects cohesive iOS HIG tonal harmony.

---

## Plan Self-Review Checklist
- Covered all 5 user-uploaded problem clusters (`atomic-card` header -> Task 1, `mediation` action grid -> Task 2, `reading` skim timer -> Task 3, `ielts#reading-drills` HUD -> Task 4, `floating-note` Chrome & layout -> Task 5) + system-wide iOS tonal consistency (`Task 6`).
- Zero placeholders ("TBD", "TODO", incomplete stubs).
- Exact file paths, line ranges, and selector names verified against current codebase (`atomic-card.ts`, `atomic-card.css`, `ux-a.css`, `mediation-dossier.ts`, `dossiers.css`, `reading-dossier.ts`, `reading-drills.ts`, `ielts.css`, `floating-note.ts`, `floating-note.css`, `ux-c.css`).
