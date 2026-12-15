# Meta-Inspired 4-Tab Mobile UI Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade English Singularity's 4-tab mobile UI (`Today`, `Skills`, `Words`, `Me`) and drill workspaces using measured patterns from Messenger, Facebook, and Instagram: a `56px` sentence-case bottom dock, `ViewPager`-style horizontal swipe between root tabs with `220ms` slide feedback, a unified `52–56px` single-row header (`Singularity` compact title on mobile `Today` + Facebook-style `316px` slide-out Menu drawer with `44px` right peek & swipe-to-close), edge-to-edge translucent scrolling in Dark & Light modes, full-bleed flat list rows across all 4 tabs & Settings, collapsed drill hero banners on mobile, a partial-peek quick-tools rail on `Me`, and in-scroll search/filters.

**Architecture:** Shell & surface styling live in `variables.css`, `hud-base.css`, `ux-c.css`, and `dossiers.css`; tab swipe lives in `gesture-kit.ts` + `main.ts`; the Facebook-style slide-out drawer lives in `web/src/modules/slide-menu-drawer.ts` wired from `header-hud.ts` and `ios-hubs.ts`. Every existing verification invariant (`verify-mobile-nav.cjs`, `verify-header-nav.cjs`, `verify-shell-ergonomics.cjs`, `verify-i18n.cjs`, `audit-360-overflow.cjs`) is preserved.

**Tech Stack:** TypeScript, Vite, CSS Custom Properties (`variables.css`), Puppeteer (`audit-360-overflow.cjs`), Android SDK APK builder (`build-apk.cjs --force` + `adb`).

**Spec:** [`docs/audits/meta-apps-ui-study.md`](file:///e:/Eng/docs/audits/meta-apps-ui-study.md) · [`docs/audits/messenger-ui-study.md`](file:///e:/Eng/docs/audits/messenger-ui-study.md)

## Global Constraints

- **Scope:** English Singularity only (`web/index.html`, `web/src/`). Do not touch `stale/ielts/`.
- **Mobile-First Viewports:** Zero horizontal overflow (`scrollWidth === clientWidth`) at `360×800`, `375×812`, and `375×667`.
- **Ergonomics & A11y:** Minimum `44×44px` touch targets (`48px` on `.bnav-btn`); `≥16px` input font-size; semantic `<button>` elements; `prefers-reduced-motion` respected (`data-motion="reduce"` disables slide/sweep motion).
- **Theme Parity:** Both Dark Mode and Light Mode (`html[data-theme="light"]`) must style `56px` translucent bottom dock, `6px` tonal dividers, flat rows, and `SlideMenuDrawer` cleanly with WCAG-compliant contrast.
- **i18n:** Reuse existing localized keys in `web/src/core/i18n.ts`; add any new keys to both EN and VI blocks with 100% parity (`node web/scripts/verify-i18n.cjs`).
- **Contract Compatibility:**
  - `verify-mobile-nav.cjs`: Keep `height: 60px` fallback declaration before `height: calc(var(--bottom-nav-height, 56px) + ...)` on `.hud-bottom-nav`; keep `min-width: 48px; min-height: 48px; height: 48px;` on `.bnav-btn`; keep `.hud-header .hud-actions>button:not(.btn-streak-pill)` rule in `hud-base.css` (override `.btn-hud-drawer-menu` with a subsequent rule); never reintroduce `.btn-mobile-menu-drawer`, `openRouteSheet(`, or `openMobileActionSheet(`.
  - `verify-header-nav.cjs`: Keep existing `'ENGLISH MASTERY'` string intact in `header-hud.ts`.

---

### Task 1: Compact `56px` Messenger Bottom Dock, Sentence-Case Labels & Edge-to-Edge Scroll Stage (Dark + Light)

**Files:**
- Modify: `web/src/assets/styles/variables.css:288-289`
- Modify: `web/src/assets/styles/hud-base.css:326-340,1255-1265,2021-2156`
- Modify: `web/src/assets/styles/ux-c.css:50-75,225-235`
- Test: `web/scripts/verify-mobile-nav.cjs`, `web/scripts/verify-shell-ergonomics.cjs`

**Interfaces:**
- Produces CSS tokens `--bottom-nav-height: 56px` and `--safe-bottom-dock: 56px` (automatically repositions `.floating-note-bubble` and `.apple-toast` above the `56px` bar).
- Preserves `.hud-bottom-nav.is-contextual` flashcard dock (`Done / Easy / Good`).

- [ ] **Step 1: Verify baseline mobile nav checks pass**

Run: `node web/scripts/verify-mobile-nav.cjs`
Expected: `[SUCCESS] 4-Tab iOS Navigation & Grouped Hubs 100% VERIFIED!`

- [ ] **Step 2: Update dock tokens in `web/src/assets/styles/variables.css`**

In `web/src/assets/styles/variables.css:288-289`, replace:
```css
  --bottom-nav-height: 60px;
  --safe-bottom-dock: 84px;
```
with:
```css
  --bottom-nav-height: 56px;
  --safe-bottom-dock: 56px;
```

- [ ] **Step 3: Clean up `#hud-overlay`, `.hud-bottom-nav`, and `#workspace-mount` edge-to-edge padding in `hud-base.css` and `ux-c.css`**

In `web/src/assets/styles/hud-base.css` inside `@media (max-width: 768px)`:
- Set `#hud-overlay { padding-bottom: 0; }` so `#workspace-mount` extends all the way to the bottom edge behind the fixed translucent `.hud-bottom-nav`.
- Update `.hud-bottom-nav` (`hud-base.css:2022-2049`) to `56px` height, `12px` side insets, and crisp translucent blur for both Dark and Light modes (keep `height: 60px;` before `calc(...)` for `verify-mobile-nav.cjs` line 38):
```css
  .hud-bottom-nav {
    display: flex !important;
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    z-index: var(--z-bottom-nav, 400);
    height: 60px;
    height: calc(var(--bottom-nav-height, 56px) + env(safe-area-inset-bottom, 0px));
    padding-bottom: env(safe-area-inset-bottom, 0px);
    background: rgba(8, 10, 15, 0.86);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    border-top: 1px solid var(--border-hairline);
    align-items: center;
    justify-content: space-around;
    gap: 4px;
    padding-left: 12px;
    padding-right: 12px;
    box-sizing: border-box;
    box-shadow: none;
  }

  [data-theme="light"] .hud-bottom-nav {
    background: rgba(250, 250, 249, 0.88);
    border-top-color: var(--border-hairline);
    box-shadow: none;
  }

  .bnav-btn {
    flex: 1;
    min-width: 48px;
    min-height: 48px;
    height: 48px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: none;
    border-radius: var(--radius-btn, 10px);
    color: var(--ink-secondary);
    font-family: var(--font-sans);
    text-decoration: none;
    cursor: pointer;
    padding: 2px 4px;
    gap: 2px;
    transition: color 0.14s ease;
    touch-action: manipulation;
  }

  .bnav-btn .bnav-label {
    position: relative;
    display: inline-block;
    color: var(--ink-secondary);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0;
    text-transform: none;
    white-space: nowrap;
    overflow: hidden;
    max-width: 100%;
    text-align: center;
    line-height: 1.15;
  }

  .bnav-btn.is-active,
  .bnav-btn.is-active .bnav-label {
    color: var(--accent-gold);
    background: transparent;
    border-color: transparent;
  }

  .bnav-label::after {
    display: none;
  }
```
- In `web/src/assets/styles/ux-c.css:50-74`, replace the conflicting `!important` padding rules so `#workspace-mount` scrolls smoothly underneath `.hud-bottom-nav` while ensuring the last scrolled item clears the `56px` bar (`padding-bottom: calc(var(--bottom-nav-height, 56px) + env(safe-area-inset-bottom, 0px) + 12px) !important;`) and set `.dossier-workspace { padding-bottom: 0 !important; gap: var(--gap-group, 12px) !important; }` at `ux-c.css:225-230`.

- [ ] **Step 4: Run verification & commit**

Run: `node web/scripts/verify-mobile-nav.cjs; node web/scripts/verify-shell-ergonomics.cjs`
Expected: Both exit 0.

```bash
git add web/src/assets/styles/variables.css web/src/assets/styles/hud-base.css web/src/assets/styles/ux-c.css
git commit -m "ui(mobile): compact 56px Messenger bottom dock and edge-to-edge scroll stage"
```

---

### Task 2: `ViewPager`-Style Horizontal Tab Swipe + `220ms` Slide Transition Across 4 Root Tabs (Edge-Case Guarded)

**Files:**
- Modify: `web/src/core/gesture-kit.ts` (append `attachTabSwipe`)
- Modify: `web/src/main.ts` (attach `attachTabSwipe` + `220ms` directional slide animation when switching root tabs)
- Modify: `web/src/assets/styles/hud-base.css` (add `@keyframes tabSlideInRight` / `tabSlideInLeft` with reduced-motion guard)
- Test: `web/test/tab-swipe.test.cjs`

**Interfaces:**
- Consumes `Router.getCurrentRoute()` (`web/src/core/router.ts:303`) and `isHubUnlocked(hub: HubTabId)` (`web/src/core/router.ts:59`).
- Produces `attachTabSwipe(container: HTMLElement, opts: TabSwipeOptions): void`.

- [ ] **Step 1: Write failing unit test `web/test/tab-swipe.test.cjs`**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('gesture-kit exports attachTabSwipe with modal, constellation, horizontal scroller, and edge guards', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/core/gesture-kit.ts'), 'utf8');
  assert.match(src, /export function attachTabSwipe\(/);
  assert.match(src, /EDGE_GUARD_PX/);
  assert.match(src, /skyrim-constellation-svg-wrap/);
  assert.match(src, /fb-menu-drawer-overlay/);
  assert.match(src, /scrollWidth > el\.clientWidth \+ 2/);
});

test('main.ts attaches attachTabSwipe to workspaceMount for root tabs', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/main.ts'), 'utf8');
  assert.match(src, /attachTabSwipe\s*\(\s*this\.workspaceMount/);
  assert.match(src, /isHubUnlocked/);
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `node --test web/test/tab-swipe.test.cjs`
Expected: FAIL.

- [ ] **Step 3: Implement `attachTabSwipe` in `web/src/core/gesture-kit.ts`**

Append to `web/src/core/gesture-kit.ts` with all edge-case guards:
1. Blocks when any modal/sheet/drawer is open (`.completion-modal-overlay, .hud-modal-overlay, .mobile-action-sheet-overlay, .fb-menu-drawer-overlay, .ios-hub-help-overlay`).
2. Ignores touches starting inside horizontal scrollers (`scrollWidth > el.clientWidth + 2`), `.skyrim-constellation-svg-wrap` (Star Map branch rotation), `.atomic-card-perspective-wrapper`, `.day-picker-track`, `.ios-quick-rail`, or form controls.
3. Honors `EDGE_GUARD_PX` (`20px`) so Android system back-swipe never conflicts.

```ts
export interface TabSwipeOptions {
  canSwipe: () => boolean;
  onNextTab: () => void;
  onPrevTab: () => void;
  thresholdPx?: number;
}

/**
 * ViewPager-style horizontal swipe between root hub tabs.
 * Guards against OS edge-back, open modals/drawers, Star Map rotation, and horizontal rails.
 */
export function attachTabSwipe(container: HTMLElement, opts: TabSwipeOptions): void {
  const threshold = opts.thresholdPx ?? 72;
  let startX = 0;
  let startY = 0;
  let active = false;

  const hasOpenOverlay = (): boolean =>
    Boolean(
      document.querySelector(
        '.completion-modal-overlay, .hud-modal-overlay, .mobile-action-sheet-overlay, .fb-menu-drawer-overlay, .ios-hub-help-overlay'
      )
    );

  const hasHorizontalScrollerAncestor = (target: EventTarget | null): boolean => {
    let el = target as HTMLElement | null;
    while (el && el !== container) {
      if (
        el.classList.contains('skyrim-constellation-svg-wrap') ||
        el.classList.contains('atomic-card-perspective-wrapper') ||
        el.classList.contains('day-picker-track') ||
        el.classList.contains('ios-quick-rail')
      ) {
        return true;
      }
      if (el.scrollWidth > el.clientWidth + 2) {
        const ox = getComputedStyle(el).overflowX;
        if (ox === 'auto' || ox === 'scroll') return true;
      }
      el = el.parentElement;
    }
    return false;
  };

  container.addEventListener('touchstart', (e: TouchEvent) => {
    if (e.touches.length !== 1 || !opts.canSwipe() || hasOpenOverlay()) return;
    const touch = e.touches[0];
    if (touch.clientX <= EDGE_GUARD_PX || touch.clientX >= window.innerWidth - EDGE_GUARD_PX) return;
    if ((e.target as HTMLElement)?.closest('input, textarea, select, [role="slider"]')) return;
    if (hasHorizontalScrollerAncestor(e.target)) return;
    startX = touch.clientX;
    startY = touch.clientY;
    active = true;
  }, { passive: true });

  container.addEventListener('touchend', (e: TouchEvent) => {
    if (!active) return;
    active = false;
    if (hasOpenOverlay()) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    if (Math.abs(dx) >= threshold && Math.abs(dx) > Math.abs(dy) * 1.45) {
      HapticEngine.trigger('selection');
      AudioSynthesizer.play('click');
      if (dx < 0) opts.onNextTab();
      else opts.onPrevTab();
    }
  }, { passive: true });

  container.addEventListener('touchcancel', () => {
    active = false;
  }, { passive: true });
}
```

- [ ] **Step 4: Add `220ms` tab-switch slide CSS in `hud-base.css` and wire `attachTabSwipe` in `web/src/main.ts`**

Add `@keyframes tabSlideInRight` / `tabSlideInLeft` (`220ms cubic-bezier(0.22, 1, 0.36, 1)`) and `prefers-reduced-motion` / `data-motion="reduce"` overrides in `web/src/assets/styles/hud-base.css`.

In `web/src/main.ts`:
- Import `isHubUnlocked` from `./core/router` and `attachTabSwipe` from `./core/gesture-kit`.
- Track `private lastHubIndex: number | null = null;` for `hubOrder: HubTabId[] = ['tree', 'skills', 'words', 'me']`.
- Attach `attachTabSwipe(this.workspaceMount, ...)` right after `attachElasticScroll(this.workspaceMount)`.
- In `handleRouteChange(route)`, when moving directly between two root hub tabs, apply `.tab-enter-right` or `.tab-enter-left` to the newly appended hub view element and clear it on `animationend`.

- [ ] **Step 5: Run tests, typecheck & commit**

Run: `node --test web/test/tab-swipe.test.cjs; Push-Location web; npx tsc --noEmit; Pop-Location`
Expected: PASS, 0 TS errors.

```bash
git add web/src/core/gesture-kit.ts web/src/main.ts web/src/assets/styles/hud-base.css web/test/tab-swipe.test.cjs
git commit -m "feat(nav): add ViewPager-style horizontal swipe and 220ms slide across 4 tabs"
```

---

### Task 3: Unified Single-Row Hub Header (`Singularity` Compact Title) + Facebook-Style `316px` Slide-Out Menu Drawer (`44px` Peek & Swipe-to-Close)

**Files:**
- Create: `web/src/modules/slide-menu-drawer.ts`
- Modify: `web/src/core/i18n.ts` (add EN/VI keys: `nav.brand_short`, `nav.open_menu`, `menu.quick_tools`, `menu.preferences`)
- Modify: `web/src/modules/header-hud.ts:163-225,410-468` (add `.hud-brand-title-mobile` `"Singularity"` at `24px` + `.btn-hud-drawer-menu` beside `.btn-streak-pill`)
- Modify: `web/src/modules/ios-hubs.ts:279-295,438-449,576-608` (add compact Streak pill + `.btn-hud-drawer-menu` inside `.ios-hub-title-row` so `Today`, `Skills`, `Words`, `Me` all share one `52–56px` header row)
- Modify: `web/src/assets/styles/hud-base.css` and `web/src/assets/styles/ux-c.css:128-135` (mobile `24px` brand title, `.btn-hud-drawer-menu` display rule, Dark + Light Mode `.fb-menu-drawer-overlay` / `.fb-menu-drawer`)
- Test: `web/scripts/verify-i18n.cjs`, `web/scripts/verify-mobile-nav.cjs`, `web/scripts/verify-header-nav.cjs`, `web/test/slide-menu-drawer.test.cjs`

**Interfaces:**
- `SlideMenuDrawer.open(onNavigate: (route: RouteId) => void): void`
- `SlideMenuDrawer.close(): void`
- Integrates with `backStack.push('fb-slide-menu', ...)` (`web/src/core/back-stack.ts`) and Progressive Guide (`isPackUnlocked`, `isFeatureHighlighted`).

- [ ] **Step 1: Write failing unit test `web/test/slide-menu-drawer.test.cjs`**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('SlideMenuDrawer implements 316px drawer, 44px peek, swipe-to-close, Tier filtering, and backStack', () => {
  const src = fs.readFileSync(path.join(__dirname, '../src/modules/slide-menu-drawer.ts'), 'utf8');
  assert.match(src, /export class SlideMenuDrawer/);
  assert.match(src, /backStack\.push/);
  assert.match(src, /isPackUnlocked/);
  assert.match(src, /isFeatureHighlighted/);
  assert.match(src, /touchstart/);
  assert.match(src, /fb-menu-tile/);
});

test('HeaderHUD and ios-hubs include .btn-hud-drawer-menu without reintroducing forbidden btn-mobile-menu-drawer', () => {
  const hud = fs.readFileSync(path.join(__dirname, '../src/modules/header-hud.ts'), 'utf8');
  const hubs = fs.readFileSync(path.join(__dirname, '../src/modules/ios-hubs.ts'), 'utf8');
  assert.match(hud, /btn-hud-drawer-menu/);
  assert.match(hubs, /btn-hud-drawer-menu/);
  assert.doesNotMatch(hud, /btn-mobile-menu-drawer/);
});
```

- [ ] **Step 2: Run test to verify failure**

Run: `node --test web/test/slide-menu-drawer.test.cjs`
Expected: FAIL.

- [ ] **Step 3: Add EN/VI i18n keys in `web/src/core/i18n.ts`**

Add matching entries to both `EN` and `VI`:
- `'nav.brand_short'`: `'Singularity'` / `'Singularity'`
- `'nav.open_menu'`: `'Open menu'` / `'Mở menu'`
- `'menu.quick_tools'`: `'Shortcuts'` / `'Lối tắt nhanh'`
- `'menu.preferences'`: `'Preferences'` / `'Tùy chỉnh'`

- [ ] **Step 4: Create `web/src/modules/slide-menu-drawer.ts`**

Implement `SlideMenuDrawer`:
- Overlay `.fb-menu-drawer-overlay` (`position: fixed; inset: 0; z-index: var(--z-drawer, 600);`), tapping the `44px` exposed right strip dismisses immediately.
- Drawer `.fb-menu-drawer` (`width: min(316px, calc(100vw - 44px)); height: 100%; transform: translate3d(-100%, 0, 0); transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);`):
  - **Swipe-left-to-close**: touch drag (`dx < 0`) tracks finger smoothly (`translate3d(${dx}px, 0, 0)`) and closes when `dx <= -64px` (or springs back to `0`).
  - **1. Profile / CEFR Switcher Card (`68px` height)**: CEFR badge, Level + XP, streak days → opens `ProgressionModal.open()`.
  - **2. Unlocked Shortcut Tiles (`fb-menu-tiles-rail`)**: `76×96px` partial-peek horizontal tiles filtered strictly by `isPackUnlocked` & `isFeatureHighlighted` (`Analytics`, `Habits`, `Exam`, `Commute Audio`, `Notes`) — Tier 1 users only see unlocked items.
  - **3. Compact Action Rows (`48–56px` height)**: `Quick Skill Check`, `Theme` (toggles Dark/Light immediately and updates row label), `Language` (toggles EN/VI via `I18n.toggleLocale()`), `Sound` (toggles `AudioSynthesizer.toggleMute()`), and `Settings & Backup` (`#settings`).
- Registers `backStack.push('fb-slide-menu', () => { SlideMenuDrawer.close(); return true; })`.

- [ ] **Step 5: Wire compact `"Singularity"` mobile title, `.btn-hud-drawer-menu`, and Dark+Light drawer CSS**

- In `web/src/modules/header-hud.ts`:
  - Inside `.hud-brand-title`, render `<span class="hud-brand-full">${t('nav.brand_mastery', undefined, 'ENGLISH SINGULARITY')}</span><span class="hud-brand-compact">${t('nav.brand_short', undefined, 'Singularity')}</span>` (keep `'ENGLISH MASTERY'` comment/string intact for `verify-header-nav.cjs`).
  - Render `<button type="button" class="hud-btn btn-hud-drawer-menu" aria-label="${t('nav.open_menu', undefined, 'Open menu')}">${icon('menu', 18)}</button>` next to `.btn-streak-pill` and bind click → `SlideMenuDrawer.open(...)`.
- In `web/src/modules/ios-hubs.ts`:
  - Add helper `renderHubHeaderActions(extraBtnHtml = '')` rendering `.ios-hub-streak-pill` + optional `?` button (on `Skills`) + `.btn-hud-drawer-menu` in `.ios-hub-title-row`, wiring `.btn-hud-drawer-menu` to `SlideMenuDrawer.open(...)` and `.ios-hub-streak-pill` to `Today` workout scroll.
- In `web/src/assets/styles/ux-c.css:128-134` & `hud-base.css`:
  - Show `.hud-brand-compact` (`24px`, `font-weight: 800`, `letter-spacing: -0.02em`) and hide `.hud-brand-full` on `@media (max-width: 768px)` (opposite on desktop).
  - Keep `.hud-header .hud-actions>button:not(.btn-streak-pill)` rule intact for `verify-mobile-nav.cjs`, adding `.hud-header .hud-actions .btn-hud-drawer-menu { display: inline-flex !important; min-width: 44px; min-height: 44px; padding: 0; justify-content: center; }` below it.
  - Style `.fb-menu-drawer` for both Dark Mode (`var(--bg-surface)`) and Light Mode (`html[data-theme="light"] .fb-menu-drawer { background: #ffffff; border-right: 1px solid var(--border-hairline); }`).

- [ ] **Step 6: Verify i18n, header/mobile nav, unit tests & commit**

Run: `node web/scripts/verify-i18n.cjs; node web/scripts/verify-mobile-nav.cjs; node web/scripts/verify-header-nav.cjs; node --test web/test/slide-menu-drawer.test.cjs; Push-Location web; npx tsc --noEmit; Pop-Location`
Expected: All PASS.

```bash
git add web/src/modules/slide-menu-drawer.ts web/src/modules/header-hud.ts web/src/modules/ios-hubs.ts web/src/core/i18n.ts web/src/assets/styles/hud-base.css web/src/assets/styles/ux-c.css web/test/slide-menu-drawer.test.cjs
git commit -m "feat(ui): add single-row hub header and Facebook-style 316px slide-out menu"
```

---

### Task 4: Full-Bleed Flat List Rows (`Today`, `Skills`, `Words`, `Me`, `Settings`) & `6px` Tonal Dividers (Dark + Light)

**Files:**
- Modify: `web/src/assets/styles/hud-base.css:3857-3913`
- Test: `web/scripts/verify-mobile-nav.cjs`, `web/scripts/audit-360-overflow.cjs`

**Interfaces:**
- Applies uniformly to `.ios-grouped-section`, `.ios-grouped-list`, `.ios-grouped-row` emitted by `SkillTreeView.renderMobileSkillDeck()` (`Today`), `SkillsHubView`, `WordsHubView`, `MeHubView`, and `.settings-container .settings-card` (`Settings`).

- [ ] **Step 1: Style `.ios-grouped-list`, `.ios-grouped-row`, and `.settings-card` as Messenger full-bleed flat rows on mobile in `hud-base.css` (Dark + Light)**

```css
@media (max-width: 768px) {
  .ios-hub-shell {
    gap: 0 !important;
  }

  .ios-hub-header {
    padding: 4px 2px 10px;
  }

  .ios-grouped-section {
    gap: 0;
    margin-left: calc(-1 * var(--pad-screen-left, 12px));
    margin-right: calc(-1 * var(--pad-screen-right, 12px));
    border-top: 6px solid var(--bg-surface-sunk);
    padding-top: 10px;
  }

  html[data-theme="light"] .ios-grouped-section {
    border-top-color: rgba(17, 17, 17, 0.06);
  }

  .ios-section-kicker {
    padding: 0 var(--pad-screen-left, 12px) 6px;
  }

  .ios-grouped-list {
    background: transparent;
    border-radius: 0;
    border: none;
  }

  .ios-grouped-row {
    min-height: 68px;
    padding: 10px var(--pad-screen-right, 12px) 10px var(--pad-screen-left, 12px);
    border-bottom: 1px solid var(--border-hairline);
  }

  .ios-hub-row-settings,
  .ios-grouped-section--compact .ios-grouped-row {
    min-height: 56px;
  }

  .settings-container .settings-card {
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    background: transparent !important;
    padding: 14px 4px !important;
    border-top: 6px solid var(--bg-surface-sunk) !important;
  }

  html[data-theme="light"] .settings-container .settings-card {
    border-top-color: rgba(17, 17, 17, 0.06) !important;
  }
}
```

- [ ] **Step 2: Verify mobile nav & typecheck, then commit**

Run: `node web/scripts/verify-mobile-nav.cjs; Push-Location web; npx tsc --noEmit; Pop-Location`
Expected: PASS.

```bash
git add web/src/assets/styles/hud-base.css
git commit -m "ui(hubs): apply full-bleed flat rows and 6px tonal dividers in dark and light modes"
```

---

### Task 5: Collapse Mobile Drill Hero Banners & Tighten `.ios-back-bar`

**Files:**
- Modify: `web/src/assets/styles/hud-base.css:3409-3440,4073-4082`
- Test: Puppeteer `375×667` scroll audit across `#listen`, `#speak`, `#habits`, `#tenses`, `#settings`

- [ ] **Step 1: Hide `.app-hero-banner` on mobile and tighten `.ios-back-bar` margin in `web/src/assets/styles/hud-base.css`**

```css
@media (max-width: 768px) {
  .app-hero-banner {
    display: none !important;
  }

  .ios-back-bar {
    margin: 0 auto 6px;
  }
}
```

- [ ] **Step 2: Build & commit**

Run: `npm --prefix web run build`
Expected: Clean Vite build.

```bash
git add web/src/assets/styles/hud-base.css
git commit -m "ui(mobile): collapse repetitive drill hero banners and tighten back bar"
```

---

### Task 6: Partial-Peek Quick-Tools Rail on `Me` (Deduplicated from Drawer) & In-Scroll Search/Filter Flow

**Files:**
- Modify: `web/src/modules/ios-hubs.ts:530-608`
- Modify: `web/src/assets/styles/hud-base.css` (add `.ios-quick-rail` / `.ios-rail-tile`)
- Modify: `web/src/assets/styles/dossiers.css:33-42` (ensure `.dossier-control-bar` stays `position: static` on mobile)
- Test: `web/scripts/audit-360-overflow.cjs`

**Interfaces:**
- Consumes `ScrollAffordance.attach()` from `web/src/core/scroll-affordance.ts`.

- [ ] **Step 1: Replace redundant `Tools & Progress` sheet row on `MeHubView` with partial-peek `.ios-quick-rail` (`web/src/modules/ios-hubs.ts`)**

Import `ScrollAffordance` from `../core/scroll-affordance`.
In `MeHubView.render()`:
- Keep `Profile Hero` (`ios-profile-hero`) + `Quick Skill Check` (`me-primary-cta`).
- Render unlocked `visibleTools` as a horizontal partial-peek rail (`ios-quick-rail`, `132px` tiles + `8px` gap so the 3rd tile peeks at `x = 360px`) directly below `.me-primary-cta`, bind clicks to `this.handleRowActivate(spec)`, and attach `ScrollAffordance.attach(railEl)`.
- Drop the duplicate `tools-sheet` bottom-sheet row from `mainRows` on `Me` (since `SlideMenuDrawer` provides global access and `.ios-quick-rail` surfaces all unlocked tools directly on `Me`), keeping `Settings & Backup` as a clean `56px` flat row.

- [ ] **Step 2: Add `.ios-quick-rail` CSS in `hud-base.css` and confirm in-scroll `.dossier-control-bar` in `dossiers.css`**

Add `.ios-quick-rail` (`overflow-x: auto; scroll-snap-type: x proximity;`) and `.ios-rail-tile` (`flex: 0 0 132px; min-height: 76px;`) for both Dark and Light modes in `web/src/assets/styles/hud-base.css`, and ensure `@media (max-width: 768px) { .dossier-control-bar { position: static; } }` in `web/src/assets/styles/dossiers.css`.

- [ ] **Step 3: Build, run 360px overflow audit & commit**

Run: `node web/scripts/verify-i18n.cjs; npm --prefix web run build; node web/scripts/audit-360-overflow.cjs`
Expected: All pass with 0 horizontal overflow.

```bash
git add web/src/modules/ios-hubs.ts web/src/assets/styles/hud-base.css web/src/assets/styles/dossiers.css
git commit -m "ui(hubs): add partial-peek quick-tools rail on Me and keep search/filters in scroll flow"
```

---

### Task 7: Full Verification Gate, `375×667` Dark/Light QA, Android APK Build & Phone Install

**Files:**
- Verify only

- [ ] **Step 1: Run TypeScript, i18n, unit tests, and shell/nav verification scripts**

Run:
```powershell
Push-Location web; npx tsc --noEmit; Pop-Location
node web/scripts/verify-i18n.cjs
node web/scripts/verify-mobile-nav.cjs
node web/scripts/verify-header-nav.cjs
node web/scripts/verify-shell-ergonomics.cjs
node --test web/test/*.test.cjs
```
Expected: All exit 0.

- [ ] **Step 2: Build production bundle + run `audit-360-overflow.cjs` + Puppeteer `375×667` Dark & Light QA**

Run:
- `npm --prefix web run build`
- `node web/scripts/audit-360-overflow.cjs`
- Puppeteer check across `#tree`, `#skills`, `#words`, `#me`, `#tenses`, `#sounds`, `#escape`, `#habits`, `#settings` at `375×667` in both Dark and Light modes (`scrollWidth === clientWidth`, `≥44px` touch targets, `56px` dock height, `Singularity` header fits without truncation at `360px`, `SlideMenuDrawer` open/swipe-close/44px-peek dismiss, zero regressions on `#tenses`/`#sounds`/`#escape`).

- [ ] **Step 3: Force-rebuild Android APK and install onto connected device**

Run:
- `node web/scripts/build-apk.cjs --force`
- `adb -s 10AF8B0KY8003YQ install -r web/release/android/English-Singularity-debug.apk`
Expected: `Success` (`Install command complete`).
