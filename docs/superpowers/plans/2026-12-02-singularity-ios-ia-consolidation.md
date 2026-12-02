# Singularity iOS Information Architecture Consolidation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Simplify English Singularity (`web/index.html`) into a true iOS 4-tab Information Architecture (`Today · Skills · Words · Me`) with native Inset Grouped Hubs, `< Back` push bars, merged sub-views (`Grammar + 12 Tenses`, flattened `Drills` Labs, integrated `Today 3D`), and a streamlined desktop/mobile chrome—while leaving `web/ielts.html` untouched and preserving all deep-link hashes and decoupling boundaries.

**Architecture:** Introduce 3 Hub views (`SkillsHubView`, `WordsHubView`, `MeHubView`) and a reusable `renderIosBackBar()` helper inside a new focused module `web/src/modules/ios-hubs.ts`. Update `Router` and `MainApp` (`web/src/main.ts`) so direct navigation between the 4 root tabs never pops up modal route sheets, while detail routes (`#read`, `#vocab`, `#analytics`, `#settings`, etc.) render inside a push frame with a contextual `< Back` button returning to their parent Hub. Consolidate `HeaderHUD` to render the same 4 primary tabs on desktop + mobile, delete the 16-row `openMobileActionSheet()`, `openRouteSheet()`, `.btn-mobile-menu-drawer`, duplicate `openSettingsModal()`, and suppress floating `CornerCompass`.

**Tech Stack:** TypeScript, Vanilla DOM + CSS Custom Properties (`variables.css`, `hud-base.css`, `dossiers.css`), Vite (`index.html`), Node `--test` + Puppeteer E2E (`web/e2e/`, `web/scripts/`).

**Spec Decisions (Aligned via `/grill-me`):**
1. **Scope:** Focus exclusively on Main App (`index.html` / Singularity); leave `ielts.html` (IELTS Suite) untouched/stale. Maintain `verify-decoupling-integrity.cjs` import boundaries (`test:boundaries`).
2. **Primary Tab Bar (4 Direct Tabs):** `Today` (`#tree`), `Skills` (`#skills`), `Words` (`#words`), `Me` (`#me`) — direct screen switching, no modal route sheets, no duplicate hamburger menu button on header.
3. **Hub -> Push Navigation:** Tapping `Skills`, `Words`, or `Me` opens an Apple Inset Grouped Hub; tapping any item pushes into the Dossier view with a top `< Skills` / `< Words` / `< Me` iOS back bar.
4. **Me Hub & Overlay Cleanup:** `Me` shows a Profile Summary card (Level/XP/Streak) + iOS Grouped List linking to `Analytics`, `30-Day Habits`, `CD-IELTS Exam Station` (`#cockpit`), `Open IELTS Suite` (`./ielts.html`), `Commute Audio`, `Quick Notes`, and `Settings` (`#settings`). Remove the 16-row Action Sheet and duplicate Settings Modal.
5. **Grammar + 12 Tenses Merge:** Merge `#tenses` inside `#grammar` via an iOS Segmented Control (`Syntax Rules | 12 Tenses`); keep `#tenses` as a backward-compatible deep-link activating `GrammarDossier` in `tenses` mode.
6. **Flatten `#drills` 5 Tabs to Skills Hub:** Split `#drills` into 4 discoverable Practice Labs directly under `Skills Hub` (`Cambridge Drills`, `Escape Path`, `Sounds & Accents`, `Email Builder`) via direct lab routes (`#drills`, `#escape`, `#sounds`, `#email`), pairing `Sounds` + `World Englishes` in a clean 2-tab switch inside `#sounds`.
7. **Desktop Header + 3D Integration:** Replace the ~18-button desktop top bar with the same 4 primary tabs + compact right utility cluster (`CEFR`, `Streak/XP`, `Zen`, `Theme`, `Locale`, `Settings` ⚙️). Integrate `#singularity` 3D mode as a 3rd toggle (`Deck | Map | 3D`) inside `Today` (`SkillTreeView`) and hide the redundant floating `CornerCompass`.
8. **Deep-Link Compatibility & Tests:** Preserve hash deep-links and redirect aliases (`#tenses`, `#singularity`) and update `verify-mobile-nav.cjs`, `verify-mobile-touch-qa.cjs`, and `e2e/` assertions for 4-tab iOS navigation.

## Global Constraints

- Single responsive breakpoint only: `@media (max-width: 768px)` and `@media (width > 768px)`.
- Minimum mobile touch target: `min-height: var(--touch-target-min, 44px); min-width: var(--touch-target-min, 44px);`.
- Universal button radius: `border-radius: var(--radius-btn, 10px);` (never varies by button width).
- Zero concentric borders: do not nest a `1px` bordered card directly inside another bordered card; use tonal surface shifts (`--bg-surface` -> `--bg-surface-sunk` / `--bg-surface-elevated`).
- Zero decorative `✦`, `★`, `✨` ornaments; kickers stay `>= 11px` (`--font-kicker`).
- Strict EN/VI i18n parity verified by `node scripts/verify-i18n.cjs` before finishing.
- Do not import `src/ielts/*` internals into Singularity modules or `window.location.href = './ielts.html'` (preserve `test:boundaries` exit-guard pattern).

---

## File Map

- Create: `web/src/modules/ios-hubs.ts` — `SkillsHubView`, `WordsHubView`, `MeHubView`, `renderIosBackBar()`
- Modify: `web/src/core/router.ts` — add `'skills' | 'words' | 'me' | 'escape' | 'sounds' | 'email'`, keep aliases
- Modify: `web/src/modules/grammar-dossier.ts` — add `'syntax' | 'tenses'` segmented mode hosting `TensesDossier`
- Modify: `web/src/modules/drills-dossier.ts` — add `setMode(mode)` and pair `sounds` + `accents` cleanly when launched directly as a Lab
- Modify: `web/src/modules/skill-tree-view.ts` — support `'deck' | 'map' | '3d'` viewMode toggle
- Modify: `web/src/main.ts` — wire new routes, `SkillsHubView`/`WordsHubView`/`MeHubView`, parent-hub `< Back` bar, disable `CornerCompass`, handle `#tenses` & `#singularity` seamlessly
- Modify: `web/src/modules/header-hud.ts` — 4-tab bottom nav + 4-tab desktop nav + slim utility actions; remove `openRouteSheet`, `openMobileActionSheet`, `openSettingsModal`, `.btn-mobile-menu-drawer`
- Modify: `web/src/assets/styles/hud-base.css` & `web/src/assets/styles/dossiers.css` — iOS Inset Grouped Hub cards, `< Back` bar, 4-tab desktop bar, segmented toggles
- Modify: `web/src/core/i18n.ts` — EN + VI keys for hubs, back bar, segmented controls, utility labels
- Modify: `web/scripts/verify-mobile-nav.cjs`, `web/scripts/verify-mobile-touch-qa.cjs`, `web/e2e/routes-manifest.cjs`, `web/e2e/tier1-coverage.cjs`, `web/e2e/tier3-combinations.cjs` — align assertions to 4-tab iOS IA

---

### Task 1: Router Expansion & Backward-Compatible Route Mapping

**Files:**
- Modify: `web/src/core/router.ts:1-45`
- Test: `web/test/router-hubs.test.cjs` (Create temporary unit test or verify script; better: add `web/test/router-ia.test.cjs` run automatically by `npm run test:unit`)

**Interfaces:**
- Produces:
  - `RouteId` including `'skills' | 'words' | 'me' | 'escape' | 'sounds' | 'email'` alongside all existing routes (`'tree' | 'read' | 'write' | 'listen' | 'speak' | 'vocab' | 'colloc' | 'grammar' | 'tenses' | 'habits' | 'singularity' | 'blitz' | 'mediate' | 'analytics' | 'cockpit' | 'drills' | 'settings'`).
  - Helper `getParentHub(route: RouteId): 'tree' | 'skills' | 'words' | 'me' | null` exported from `web/src/core/router.ts`.

- [ ] **Step 1: Write failing unit test for `getParentHub` & route matching**

Create `web/test/router-ia.test.cjs`:

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const routerSrc = fs.readFileSync(path.join(__dirname, '../src/core/router.ts'), 'utf8');

test('Router defines iOS hub routes and parent lookup helper', () => {
  for (const r of ["'skills'", "'words'", "'me'", "'escape'", "'sounds'", "'email'"]) {
    assert.ok(routerSrc.includes(r), `Missing RouteId ${r} in router.ts`);
  }
  assert.ok(routerSrc.includes('export function getParentHub('), 'router.ts must export getParentHub()');
});
```

- [ ] **Step 2: Run unit test to verify it fails**

Run: `node --test test/router-ia.test.cjs` (from `web/`)
Expected: FAIL (`Missing RouteId 'skills' in router.ts`).

- [ ] **Step 3: Update `web/src/core/router.ts`**

Update `RouteId`, `validRoutes`, `aliases`, and export `getParentHub`:

```ts
export type RouteId =
  | 'tree'
  | 'skills'
  | 'words'
  | 'me'
  | 'read'
  | 'write'
  | 'listen'
  | 'speak'
  | 'vocab'
  | 'colloc'
  | 'grammar'
  | 'tenses'
  | 'habits'
  | 'singularity'
  | 'blitz'
  | 'mediate'
  | 'analytics'
  | 'cockpit'
  | 'drills'
  | 'escape'
  | 'sounds'
  | 'email'
  | 'settings';

export type HubTabId = 'tree' | 'skills' | 'words' | 'me';

const PARENT_HUB_MAP: Record<RouteId, HubTabId | null> = {
  tree: null,
  singularity: null,
  skills: null,
  words: null,
  me: null,
  read: 'skills',
  write: 'skills',
  listen: 'skills',
  speak: 'skills',
  mediate: 'skills',
  drills: 'skills',
  escape: 'skills',
  sounds: 'skills',
  email: 'skills',
  vocab: 'words',
  colloc: 'words',
  grammar: 'words',
  tenses: 'words',
  blitz: 'words',
  analytics: 'me',
  habits: 'me',
  cockpit: 'me',
  settings: 'me',
};

export function getParentHub(route: RouteId): HubTabId | null {
  return PARENT_HUB_MAP[route] ?? null;
}
```

In `matchHash(raw: string)`:

```ts
    const validRoutes: RouteId[] = [
      'tree', 'skills', 'words', 'me',
      'read', 'write', 'listen', 'speak',
      'vocab', 'colloc', 'grammar', 'tenses',
      'habits', 'singularity', 'blitz', 'mediate',
      'analytics', 'cockpit', 'drills', 'escape',
      'sounds', 'email', 'settings',
    ];
```

Keep existing aliases (`reading`, `writing`, `listening`, `speaking`, `collocations`, `collocation`, `mistakes`) plus add `'accents': 'sounds'`, `'profile': 'me'`, `'progress': 'me'`.

- [ ] **Step 4: Run unit test to verify it passes**

Run: `node --test test/router-ia.test.cjs`
Expected: PASS

- [ ] **Step 5: Commit Task 1**

```bash
git add web/src/core/router.ts web/test/router-ia.test.cjs
git commit -m "feat(router): add iOS hub routes and parent hub resolver"
```

---

### Task 2: Merge `12 Tenses` into `GrammarDossier` (`Syntax | 12 Tenses`)

**Files:**
- Modify: `web/src/modules/grammar-dossier.ts:48-140`
- Preserve: `web/src/modules/tenses-dossier.ts` (hosted cleanly inside `GrammarDossier` so all existing SRS, 102+ tense questions, Codex & Gauntlet logic + `verify-tenses-zero-scroll.cjs` continue working cleanly)
- Test: `web/test/grammar-tenses-merge.test.cjs`

**Interfaces:**
- Consumes: `TensesDossier` from `./tenses-dossier`
- Produces: `GrammarDossier.setSection(section: 'syntax' | 'tenses'): void` and `GrammarDossier.getSection(): 'syntax' | 'tenses'`

- [ ] **Step 1: Read lines 85–155 of `web/src/modules/grammar-dossier.ts`**

Inspect how `GrammarDossier.render()` builds its workspace DOM header so the iOS segmented toggle sits above the card cleanly without duplicate wrappers.

- [ ] **Step 2: Write failing test `web/test/grammar-tenses-merge.test.cjs`**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const grammarSrc = fs.readFileSync(path.join(__dirname, '../src/modules/grammar-dossier.ts'), 'utf8');

test('GrammarDossier embeds TensesDossier with syntax/tenses switcher', () => {
  assert.ok(grammarSrc.includes('TensesDossier'), 'GrammarDossier must import/embed TensesDossier');
  assert.ok(grammarSrc.includes('setSection('), 'GrammarDossier must expose setSection()');
  assert.ok(grammarSrc.includes('ios-segmented-control'), 'GrammarDossier must render .ios-segmented-control');
});
```

Run: `node --test test/grammar-tenses-merge.test.cjs`
Expected: FAIL.

- [ ] **Step 3: Implement `'syntax' | 'tenses'` section switch in `web/src/modules/grammar-dossier.ts`**

Add private state `private activeSection: 'syntax' | 'tenses' = 'syntax';` and `private tensesDossier: TensesDossier = new TensesDossier();`.
Expose:

```ts
  public setSection(section: 'syntax' | 'tenses'): void {
    this.activeSection = section;
    if (this.container.isConnected) {
      this.render();
    }
  }

  public getSection(): 'syntax' | 'tenses' {
    return this.activeSection;
  }
```

In `GrammarDossier.render()`:
- Clear/teardown child cards first (`this.currentCardHandle = null;`).
- Render a compact top segmented bar inside `.grammar-section-bar`:

```html
<div class="ios-segmented-control grammar-mode-switch" role="tablist" aria-label="${t('grammar.section_switch_aria', undefined, 'Grammar Section')}">
  <button type="button" class="ios-seg-btn ${this.activeSection === 'syntax' ? 'is-active' : ''}" data-section="syntax" role="tab" aria-selected="${this.activeSection === 'syntax'}">
    ${t('grammar.section_syntax', undefined, 'Syntax Rules')}
  </button>
  <button type="button" class="ios-seg-btn ${this.activeSection === 'tenses' ? 'is-active' : ''}" data-section="tenses" role="tab" aria-selected="${this.activeSection === 'tenses'}">
    ${t('grammar.section_tenses', undefined, '12 Tenses')}
  </button>
</div>
```

- Bind clicks on `.grammar-mode-switch .ios-seg-btn` to call `AudioSynthesizer.play('click')`, update `this.activeSection`, and re-`this.render()`.
- When `this.activeSection === 'tenses'`, append `this.tensesDossier.render()` inside a `.grammar-tenses-host` container (calling `this.tensesDossier.teardown()` when switching back or on `GrammarDossier.teardown()`). Set `this.tensesDossier.onNavigateBackToGrammar = () => this.setSection('syntax')`.
- In `TensesDossier`: ensure any secondary `← Back to Grammar` button hidden or delegates cleanly without extra chrome clash when inside `GrammarDossier`.

- [ ] **Step 4: Run tests**

Run: `node --test test/grammar-tenses-merge.test.cjs` and `node scripts/verify-tenses-zero-scroll.cjs` and `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit Task 2**

```bash
git add web/src/modules/grammar-dossier.ts web/test/grammar-tenses-merge.test.cjs
git commit -m "feat(grammar): merge 12 Tenses into GrammarDossier via iOS segmented toggle"
```

---

### Task 3: Flatten `DrillsDossier` Tabs for Direct Lab Routing & Pair `Sounds + World Englishes`

**Files:**
- Modify: `web/src/modules/drills-dossier.ts:16-140`
- Test: `web/test/drills-labs.test.cjs`

**Interfaces:**
- Produces:
  - `DrillsDossier.openLab(tab: 'drills' | 'escape' | 'sounds' | 'accents' | 'email', standalone?: boolean): void`

- [ ] **Step 1: Read lines 85–160 of `web/src/modules/drills-dossier.ts`**

Inspect how `this.tab`, `.drills-head`, and `TABS` are rendered in `draw()`.

- [ ] **Step 2: Write failing test `web/test/drills-labs.test.cjs`**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '../src/modules/drills-dossier.ts'), 'utf8');

test('DrillsDossier supports direct Lab launching without showing all 5 tabs', () => {
  assert.ok(src.includes('openLab('), 'DrillsDossier must expose openLab()');
  assert.ok(src.includes('standaloneMode'), 'DrillsDossier must track standaloneMode');
});
```

Run: `node --test test/drills-labs.test.cjs`
Expected: FAIL.

- [ ] **Step 3: Add `openLab()` & `standaloneMode` to `web/src/modules/drills-dossier.ts`**

- Add `private standaloneMode: boolean = false;`
- Add public method:

```ts
  public openLab(tab: Tab, standalone: boolean = true): void {
    this.tab = tab;
    this.standaloneMode = standalone;
    if (tab !== 'drills') {
      this.active = null;
      this.stopPlayback();
    }
    if (this.containerConnected()) {
      this.draw();
    }
  }

  private containerConnected(): boolean {
    return this.root.isConnected;
  }
```

- In `draw()`:
  - When `this.standaloneMode && (this.tab === 'drills' || this.tab === 'escape' || this.tab === 'email')`: omit the 5-tab top switcher row (since the user pushed straight to that specific Lab from `Skills Hub` and navigates back via the top `< Skills` bar!), showing only that lab's focused title/kicker and workspace.
  - When `this.standaloneMode && (this.tab === 'sounds' || this.tab === 'accents')`: render a crisp **2-segment iOS toggle** (`IPA Chart | World Englishes`) so pronunciation & accent training live together cleanly in `#sounds` without showing unrelated `Email` / `Drills` / `Escape` tabs.

- [ ] **Step 4: Run tests**

Run: `node --test test/drills-labs.test.cjs` and `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit Task 3**

```bash
git add web/src/modules/drills-dossier.ts web/test/drills-labs.test.cjs
git commit -m "feat(drills): support direct single-lab entry and pair Sounds + World Englishes"
```

---

### Task 4: Integrate `#singularity` 3D Core into `Today` (`SkillTreeView`)

**Files:**
- Modify: `web/src/modules/skill-tree-view.ts:140-262, 600-700` (inspect exact toggle render lines first)
- Modify: `web/src/main.ts:400-425`
- Test: `web/test/today-3d-toggle.test.cjs`

**Interfaces:**
- Produces:
  - `SkillTreeView.setViewMode(mode: 'map' | 'deck' | '3d'): void`
  - `SkillTreeView.onRequest3DMode?: (active: boolean) => void`

- [ ] **Step 1: Read lines 450–590 of `web/src/modules/skill-tree-view.ts`**

Locate where `.btn-view-skill-deck` / Map-Deck switcher buttons are rendered and handled.

- [ ] **Step 2: Write failing test `web/test/today-3d-toggle.test.cjs`**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const treeSrc = fs.readFileSync(path.join(__dirname, '../src/modules/skill-tree-view.ts'), 'utf8');

test('SkillTreeView supports deck | map | 3d modes', () => {
  assert.ok(treeSrc.includes("'map' | 'deck' | '3d'"), 'viewMode union must include 3d');
  assert.ok(treeSrc.includes('setViewMode('), 'SkillTreeView must expose setViewMode()');
});
```

Run: `node --test test/today-3d-toggle.test.cjs`
Expected: FAIL.

- [ ] **Step 3: Update `SkillTreeView` & `MainApp` (`web/src/main.ts`)**

- In `SkillTreeView`:
  - Widen `viewMode: 'map' | 'deck' | '3d' = 'map'` (defaulting to `'deck'` on mobile viewports as before).
  - Add `'3D'` button to the view-mode segmented switch (`Deck | Map | 3D`).
  - Expose `public setViewMode(mode: 'map' | 'deck' | '3d'): void` and `public on3DModeChange?: (active: boolean) => void`.
  - When `'3d'` is active, render only the compact Today top switcher pill (`Deck | Map | 3D`) in a floating transparent top overlay wrapper and invoke `this.on3DModeChange?.(true)` so `PerspectiveCanvas` becomes visible beneath without clashing with cards. Switching back to `'deck'` or `'map'` invokes `this.on3DModeChange?.(false)` and renders normally.
- In `MainApp.handleRouteChange('tree')` & `'singularity'`:
  - Treat `'singularity'` identically to `'tree'` with `this.skillTreeView.setViewMode('3d')`, setting `this.headerHud.updateTelemetry('tree')` so the `Today` bottom tab stays cleanly active.
  - Disable floating `CornerCompass` visibility across Singularity routes (`this.cornerCompass.setVisible(false)`).

- [ ] **Step 4: Run tests**

Run: `node --test test/today-3d-toggle.test.cjs` and `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit Task 4**

```bash
git add web/src/modules/skill-tree-view.ts web/src/main.ts web/test/today-3d-toggle.test.cjs
git commit -m "feat(today): integrate 3D Core into Today switcher and hide redundant compass"
```

---

### Task 5: Create iOS Inset Grouped Hubs & Back Bar (`Skills`, `Words`, `Me`)

**Files:**
- Create: `web/src/modules/ios-hubs.ts`
- Modify: `web/src/assets/styles/hud-base.css` (append dedicated `.ios-hub-*`, `.ios-back-bar`, `.ios-segmented-control` tonal CSS rules using `variables.css` tokens)
- Modify: `web/src/main.ts` (wire `skills`, `words`, `me`, `escape`, `sounds`, `email`, plus parent `< Back` bar on child routes)
- Test: `web/test/ios-hubs.test.cjs`

**Interfaces:**
- Exports from `web/src/modules/ios-hubs.ts`:
  - `export type ParentHubId = 'skills' | 'words' | 'me';`
  - `export function renderIosBackBar(parentHub: ParentHubId, currentTitle: string, onBack: () => void): HTMLElement`
  - `export class SkillsHubView { render(): HTMLElement; teardown(): void; }`
  - `export class WordsHubView { render(): HTMLElement; teardown(): void; }`
  - `export class MeHubView { render(): HTMLElement; teardown(): void; }`

- [ ] **Step 1: Write failing unit test `web/test/ios-hubs.test.cjs`**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const hubsPath = path.join(__dirname, '../src/modules/ios-hubs.ts');

test('ios-hubs exports SkillsHubView, WordsHubView, MeHubView, renderIosBackBar', () => {
  assert.ok(fs.existsSync(hubsPath), 'web/src/modules/ios-hubs.ts must exist');
  const src = fs.readFileSync(hubsPath, 'utf8');
  for (const sym of ['SkillsHubView', 'WordsHubView', 'MeHubView', 'renderIosBackBar']) {
    assert.ok(src.includes(sym), `Missing symbol ${sym} in ios-hubs.ts`);
  }
  // Ensure no hardcoded ielts.html location.href violation
  assert.ok(!src.includes("window.location.href = './ielts.html'"));
});
```

Run: `node --test test/ios-hubs.test.cjs`
Expected: FAIL.

- [ ] **Step 2: Create `web/src/modules/ios-hubs.ts`**

Build clean iOS Inset Grouped Hubs obeying every design invariant (`min-height: 44px`, `border-radius: --radius-lg`, tonal `--bg-surface` rows with hairline row dividers only, zero nested borders, zero `✦`/`★`/`✨`, all visible strings localized via `t(...)`):
- **`renderIosBackBar(parentHub, currentTitle, onBack)`**: renders `.ios-back-bar` with a >= 44px back button (`← ${parentLabel}`) + current view label pill on the right.
- **`SkillsHubView`** (`#skills`):
  - **Core Skills**: Reading (`#read`), Writing (`#write`), Listening (`#listen`), Speaking (`#speak`), Mediation (`#mediate`) — showing today's status/SRS due count where available.
  - **Practice Labs**: Cambridge Drills (`#drills`), Escape Path (`#escape`), Sounds & Accents (`#sounds`), Email Builder (`#email`).
- **`WordsHubView`** (`#words`):
  - **Vocabulary & Grammar**: Academic Vocabulary (`#vocab`), Collocations (`#colloc`), Grammar & 12 Tenses (`#grammar`), 60-Second Blitz (`#blitz`).
  - **Quick Review Tool**: Smart Mistake Vault trigger (`MistakeVault.open()`).
- **`MeHubView`** (`#me`):
  - **Profile Card**: User Level (`CEFR`), RPG `LVL X • Y XP`, Daily Streak (clickable -> `ProgressionModal.open()`, plus button for Placement / Skill Radar).
  - **Progress & Habits**: CEFR Analytics & SERL (`#analytics`), 30-Day Habit Log (`#habits`), Skill Radar Check (`MultiSkillQuizModal.open('radar')`).
  - **Exam & Tools**: CD-IELTS Exam Station (`#cockpit`), Standalone IELTS Suite (`window.location.assign('./' + 'ielts.html')` — preserving `verify-decoupling-integrity.cjs`), Commute Audio Loop (`CommuteAudioPlayer.open()`), Quick Notes (`FloatingNote.open()`).
  - **Preferences**: Settings & Data Backup (`#settings`), plus instant toggle rows for Language (`EN / VI`), Theme (`Dark / Light`), Daily Budget (`15m / 30m / 60m`), Zen Mode (`ZenMode.toggle()`).

- [ ] **Step 3: Style `.ios-hub-*`, `.ios-back-bar`, and `.ios-segmented-control` in `web/src/assets/styles/hud-base.css`**

Use tonal Apple HIG layers (`--bg-surface`, `--bg-surface-elevated` hover, `1px solid var(--border-hairline)` divider between list items only — zero outer box border on rows inside a surface), `border-radius: var(--radius-lg, 12px)`, `min-height: 52px` rows, `border-radius: var(--radius-btn, 10px)` on segmented buttons & back button. Ensure both `[data-theme="dark"]` and `[data-theme="light"]` contrast tokens look crisp.

- [ ] **Step 4: Wire routes & `< Back` bar in `web/src/main.ts`**

- Instantiate `skillsHubView`, `wordsHubView`, `meHubView` in `MainApp`.
- Call `getParentHub(route)` inside `handleRouteChange(route)`: when `parentHub !== null` (and not suppressed during active mock exam), prepend `renderIosBackBar(parentHub, ...)` at the top of `this.workspaceMount` before appending the detail dossier.
- Handle `'tenses'` -> render `grammarDossier` after calling `this.grammarDossier.setSection('tenses')`.
- Handle `'drills' | 'escape' | 'sounds' | 'email'` -> call `this.drillsDossier.openLab(route === 'drills' ? 'drills' : route, true)` and append `this.drillsDossier.render()`.

- [ ] **Step 5: Run tests**

Run: `node --test test/ios-hubs.test.cjs` and `npx tsc --noEmit` and `npm run test:boundaries`
Expected: PASS.

- [ ] **Step 6: Commit Task 5**

```bash
git add web/src/modules/ios-hubs.ts web/src/main.ts web/src/assets/styles/hud-base.css web/test/ios-hubs.test.cjs
git commit -m "feat(ui): build iOS grouped hubs (Skills, Words, Me) and push back bar"
```

---

### Task 6: Streamline `HeaderHUD` (4-Tab Mobile & Desktop, Remove Duplicate Sheets/Modals)

**Files:**
- Modify: `web/src/modules/header-hud.ts:50-350, 560-685` & remove `openRouteSheet`, `openMobileActionSheet`, `openSettingsModal`
- Modify: `web/src/assets/styles/hud-base.css:1760-1960`
- Test: `web/test/header-ios.test.cjs`

**Interfaces:**
- Produces:
  - 4 Bottom Nav tabs on mobile: `.bnav-tree` (`#tree`), `.bnav-skills` (`#skills`), `.bnav-words` (`#words`), `.bnav-me` (`#me`).
  - 4 Matching Desktop Header tabs (`.hud-desktop-nav .hud-nav-tab` with `data-route="tree|skills|words|me"`).
  - Minimal right-side utility actions on Desktop (`btn-level`, `btn-zen-toggle`, `btn-theme-toggle`, `btn-locale-toggle`, `btn-sound-toggle`, `btn-settings`).
  - Mobile Header right-side compact badges (`btn-streak-pill` only alongside brand + `btn-level`; NO `.btn-mobile-menu-drawer` hamburger).
  - Compatibility static method: `HeaderHUD.openSettingsModal()` navigates to `#settings` (`window.location.hash = '#settings'`) so any external caller still opens Settings without rendering a duplicate modal.

- [ ] **Step 1: Write failing test `web/test/header-ios.test.cjs`**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const hudSrc = fs.readFileSync(path.join(__dirname, '../src/modules/header-hud.ts'), 'utf8');

test('HeaderHUD implements 4-tab direct iOS navigation without route sheets or hamburger drawer', () => {
  for (const cls of ['bnav-tree', 'bnav-skills', 'bnav-words', 'bnav-me']) {
    assert.ok(hudSrc.includes(cls), `Missing bottom nav tab .${cls}`);
  }
  assert.ok(!hudSrc.includes('btn-mobile-menu-drawer'), 'Hamburger .btn-mobile-menu-drawer must be removed');
  assert.ok(!hudSrc.includes('openRouteSheet('), 'Modal route sheet openRouteSheet() must be removed');
  assert.ok(!hudSrc.includes('openMobileActionSheet('), '16-row openMobileActionSheet() must be removed');
  assert.ok(hudSrc.includes('hud-desktop-nav'), 'Desktop header must render 4-tab .hud-desktop-nav');
});
```

Run: `node --test test/header-ios.test.cjs`
Expected: FAIL.

- [ ] **Step 2: Update `ROUTE_TAB` & `HeaderHUD.render()` in `web/src/modules/header-hud.ts`**

- Update `BnavTab = 'tree' | 'skills' | 'words' | 'me'`.
- Map every `RouteId` cleanly via `getParentHub(route) ?? (route === 'singularity' ? 'tree' : route)` so child routes highlight their parent tab (`#read` highlights `Skills`, `#grammar` highlights `Words`, `#analytics` highlights `Me`).
- Replace the 18-button desktop `.hud-actions` markup with:
  - Centered `.hud-desktop-nav` containing the 4 tabs (`Today`, `Skills`, `Words`, `Me`).
  - Clean right-side `.hud-actions`: `btn-streak-pill`, `btn-zen-toggle`, `btn-theme-toggle`, `btn-locale-toggle`, `btn-sound-toggle`, `btn-settings`.
  - Keep hidden `.hud-profile-file-input` and static `exportUnifiedProfile`/`importUnifiedProfile` helpers intact for `SettingsDossier` reuse.
- Replace the 5-tab `.hud-bottom-nav` markup with 4 direct navigation buttons (`.bnav-tree`, `.bnav-skills`, `.bnav-words`, `.bnav-me`).
- Delete `LEARN_SHEET`, `WORDS_SHEET`, `openRouteSheet()`, `openMobileActionSheet()`, and duplicate Settings modal HTML; replace `HeaderHUD.openSettingsModal()` body with navigating to `#settings`.
- Update `bindEvents()`: clicking `.bnav-skills` / `.bnav-words` / `.bnav-me` or desktop `.hud-nav-tab` calls `this.onNavigate?.(route)` or `window.location.hash = '#' + route` directly.

- [ ] **Step 3: Update `web/src/assets/styles/hud-base.css`**

- Display `.hud-desktop-nav` nicely on desktop (`@media (width > 768px)`) as a balanced iOS pill segment bar; hide on mobile (`@media (max-width: 768px)`).
- Remove unused `.btn-mobile-menu-drawer` overrides and keep mobile `.hud-header .hud-actions` showing only `.btn-streak-pill` (`>= 44px` tap target).
- Ensure 4 `.bnav-btn` slots on mobile fill width evenly (`grid-template-columns: repeat(4, 1fr)` or `flex: 1`) with `min-height: 48px`.

- [ ] **Step 4: Run tests**

Run: `node --test test/header-ios.test.cjs` and `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit Task 6**

```bash
git add web/src/modules/header-hud.ts web/src/assets/styles/hud-base.css web/test/header-ios.test.cjs
git commit -m "feat(nav): streamline desktop & mobile header to 4 direct iOS tabs"
```

---

### Task 7: Add Complete EN/VI Localizations in `web/src/core/i18n.ts`

**Files:**
- Modify: `web/src/core/i18n.ts` (EN_DICTIONARY & VI_DICTIONARY)
- Verify: `web/scripts/verify-i18n.cjs`

**Interfaces:**
- Produces balanced EN/VI dictionary keys for:
  - `nav.skills`, `nav.words`, `nav.me`, `nav.today`
  - `hub.back_to`, `hub.skills_title`, `hub.skills_subtitle`, `hub.skills_core_kicker`, `hub.skills_labs_kicker`, `hub.words_title`, `hub.words_subtitle`, `hub.words_core_kicker`, `hub.words_tools_kicker`, `hub.me_title`, `hub.me_progress_kicker`, `hub.me_exam_kicker`, `hub.me_prefs_kicker`
  - Descriptions for every row in `SkillsHubView`, `WordsHubView`, `MeHubView`
  - `grammar.section_syntax`, `grammar.section_tenses`, `grammar.section_switch_aria`
  - `tree.mode_3d`, `drills.tab_sounds_ipa`, `drills.tab_accents_world`

- [ ] **Step 1: Add symmetrical EN and VI entries to `web/src/core/i18n.ts`**

Insert every key cleanly in matching order in both `EN_DICTIONARY` and `VI_DICTIONARY` with natural Vietnamese translations (never copy English untranslated into VI!).

- [ ] **Step 2: Run i18n verification**

Run: `node scripts/verify-i18n.cjs` and `node scripts/scan-missing-i18n.cjs`
Expected: Exact EN/VI key parity (0 missing keys, 0 mismatched placeholders).

- [ ] **Step 3: Commit Task 7**

```bash
git add web/src/core/i18n.ts
git commit -m "feat(i18n): add EN/VI keys for iOS 4-tab hubs, back bars, and merged modes"
```

---

### Task 8: Update Verification Scripts & E2E Tests, Run Full Suite & Visual QA

**Files:**
- Modify: `web/scripts/verify-mobile-nav.cjs`
- Modify: `web/scripts/verify-mobile-touch-qa.cjs`
- Modify: `web/e2e/routes-manifest.cjs`
- Modify: `web/e2e/tier1-coverage.cjs`
- Modify: `web/e2e/tier3-combinations.cjs`

- [ ] **Step 1: Update `web/scripts/verify-mobile-nav.cjs`**

Assert on the 4 primary tabs (`bnav-tree`, `bnav-skills`, `bnav-words`, `bnav-me`), ARIA labels, >= 48px touch geometry, desktop `.hud-desktop-nav`, and absence of legacy popup `.btn-mobile-menu-drawer` / `openRouteSheet` / `openMobileActionSheet`.

- [ ] **Step 2: Update `web/scripts/verify-mobile-touch-qa.cjs` (Domain 1 mobile nav check)**

Replace lines 204–245 (`mobileDrawerTrigger` / `.mobile-action-sheet-overlay` check) with direct tap tests on `.bnav-skills`, `.bnav-words`, `.bnav-me` verifying `.ios-hub-shell` opens, all `.ios-grouped-row` touch targets satisfy `height >= 44`, and tapping a row shows `.ios-back-bar` with `>= 44px` tap floor.

- [ ] **Step 3: Update `web/e2e/routes-manifest.cjs`, `tier1-coverage.cjs`, and `tier3-combinations.cjs`**

- `routes-manifest.cjs`: Add `skills`, `words`, `me`, `escape`, `sounds`, `email` to `MAIN_ROUTES` with accurate `readySelector` (`.ios-hub-shell`, `.drills-dossier`) and update `tenses` (`readySelector: '.dossier-grammar, .dossier-tenses'`) and `singularity` (`readySelector: '.skill-tree-view, #canvas-2d, #canvas-container'`).
- `tier1-coverage.cjs`: Assert `mShell.bnavTabs === 4` (`mobile-bottom-nav-4-tabs`), `mShell.visBtns <= 2` (clean mobile header!), remove obsolete `#mobile-action-sheet` & visible `CornerCompass` checks in favor of Hub navigation smoke test (`#skills` -> `#read` -> `.ios-back-bar` back to `#skills`).
- `tier3-combinations.cjs`: Update `C09/C10` Settings checks to verify `#settings` route or `.ios-hub-row-settings`, and update `C15/C18` triggers to open Mistake Vault (`#words` -> vault button) and Spotlight Tour (`#settings` -> tour button) without `.btn-mobile-menu-drawer`.

- [ ] **Step 4: Run complete verification pipeline**

Run in order (inside `e:\Eng\web`):
1. `npm run build`
2. `git checkout -- src/assets/data src/ielts/data/ielts-mock.json` (clean generated CRLF/timestamp noise if content markdown didn't change)
3. `npm test` (runs `tsc --noEmit`, `node --test test/*.test.cjs`, and all `verify-*.cjs`)
4. `npm run test:boundaries`
5. `node scripts/verify-i18n.cjs`
6. `npm run test:mobile`
7. `npm run test:e2e`

Expected: ALL 7 checks pass with zero failures!

- [ ] **Step 5: Capture & visually inspect mobile screenshots (`375x812`)**

Capture screenshots of Today (`Deck` / `Map` / `3D`), Skills Hub, Pushed Skill (`#read` with `< Skills` back bar), Words Hub, Grammar + 12 Tenses segmented toggle, and Me Hub (`Dark` + `Light`) and inspect them visually for alignment, zero horizontal overflow, symmetrical iOS spacing, and contrast.

- [ ] **Step 6: Commit Task 8**

```bash
git add web/scripts/verify-mobile-nav.cjs web/scripts/verify-mobile-touch-qa.cjs web/e2e/routes-manifest.cjs web/e2e/tier1-coverage.cjs web/e2e/tier3-combinations.cjs
git commit -m "test(e2e): align mobile nav, E2E, and verification suites to 4-tab iOS IA"
```

---

## Part 2: GMTK Progressive Feature Discovery & Inline Micro-Coaching

> Applies *Game Maker's Toolkit — "Can We Improve Tutorials for Complex Games?"* + `unslop-anything` rules: zero modal tour front-loading, zero blocking boot placement wall, spread feature discovery over real practice milestones, contextual inline learning-by-doing tips, and instant one-tap "Unlock All Tools" override so power users and E2E tests are never gated.

### Progressive Unlock Tiers (Soft Disclosure, Never Hard Lock)

| Tier | Trigger Condition (Derived from `StorageManager`) | Highlighted / Visible Primary Features | Secondary Collapsed Section ("Expand More Tools") |
| :--- | :--- | :--- | :--- |
| **Tier 1 (First Session)** | `totalCardsReviewed < 3` and `!unlockAll` and `eng_onboarding_completed !== 'true'` and `CognitiveScaffoldingEngine.isGentle()` | **Today**: Daily Workout + inline Quick Level Starter<br>**Skills**: Reading, Writing, Listening, Speaking<br>**Words**: Vocabulary, Collocations<br>**Me**: Profile + Settings | Mediation, Labs (`Drills`, `Escape Path`, `Sounds`, `Email`), Grammar & 12 Tenses, 60s Blitz, Analytics, 30-Day Habits, CD-IELTS Exam Station |
| **Tier 2 (Active Learner)** | `totalCardsReviewed >= 3` or completed any 1 workout task | Above + **Grammar & 12 Tenses**, **60s Blitz**, **Mediation**, **Cambridge Drills** (`Mới / New` badge shown once) | `Escape Path`, `Sounds & Accents`, `Email Builder`, `Analytics`, `Habits`, `CD-IELTS Exam Station` |
| **Tier 3 (Full Arsenal)** | `totalCardsReviewed >= 10` OR `streak >= 2` OR `unlockAll === true` OR `eng_onboarding_completed === 'true'` OR Cockpit mode | **All features & Labs shown directly** in Skills Hub, Words Hub, and Me Hub | None |

---

### Task 9: Lightweight `ProgressiveGuide` Engine & Natural Copy Cleanup

**Files:**
- Create: `web/src/core/progressive-guide.ts`
- Modify: `web/src/core/spotlight-tour.ts:14-64` (align optional tour selectors to 4-tab layout `.hud-desktop-nav` / `.bnav-skills` and replace sci-fi jargon while keeping `SpotlightTour` functional for Settings replay & `verify-spotlight-tour.cjs`)
- Modify: `web/src/core/atomic-card.ts` (add 1-line just-in-time SRS consequence hint on the very first flip until the user rates their first card)
- Test: `web/test/progressive-guide.test.cjs`

**Interfaces:**
- Produces from `web/src/core/progressive-guide.ts`:
  - `export type GuideFeatureId = 'grammar' | 'tenses' | 'blitz' | 'mediate' | 'drills' | 'escape' | 'sounds' | 'email' | 'analytics' | 'habits' | 'cockpit' | 'read' | 'write' | 'listen' | 'speak' | 'vocab' | 'colloc' | 'srs-flip';`
  - `export function getDiscoveryTier(): 1 | 2 | 3`
  - `export function isFeatureHighlighted(id: GuideFeatureId): boolean`
  - `export function isNewlyUnlocked(id: GuideFeatureId): boolean`
  - `export function hasSeenTip(id: GuideFeatureId): boolean`
  - `export function markTipSeen(id: GuideFeatureId): void`
  - `export function setUnlockAllTools(enabled: boolean): void`
  - `export function checkAndFormatTierUnlock(): { newTier: 2 | 3; label: string; route: RouteId } | null`
  - `export function renderContextualTip(featureId: GuideFeatureId, forceShow?: boolean): HTMLElement | null`
  - `export function renderWelcomeStarterBanner(onPickLevel: (lvl: Cefr) => void, onLaunchQuiz: () => void, onStartFirst: () => void): HTMLElement | null`

- [ ] **Step 1: Write failing test `web/test/progressive-guide.test.cjs`**

```js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const filePath = path.join(__dirname, '../src/core/progressive-guide.ts');

test('progressive-guide exports tier discovery, inline tip, unlock milestone, and unlock-all toggle', () => {
  assert.ok(fs.existsSync(filePath), 'progressive-guide.ts must exist');
  const src = fs.readFileSync(filePath, 'utf8');
  for (const sym of [
    'getDiscoveryTier',
    'isFeatureHighlighted',
    'setUnlockAllTools',
    'checkAndFormatTierUnlock',
    'renderContextualTip',
    'renderWelcomeStarterBanner',
  ]) {
    assert.ok(src.includes(sym), `Missing symbol ${sym}`);
  }
});
```

Run: `node --test test/progressive-guide.test.cjs`
Expected: FAIL.

- [ ] **Step 2: Create `web/src/core/progressive-guide.ts`**

Implement minimal state persisted in `localStorage` key `'eng_guide_state_v1'` (`{ unlockAll: boolean; seenTips: string[]; celebratedTier: number; acknowledgedUnlocks: string[]; dismissedWelcome: boolean }`):
- **`getDiscoveryTier()`**: returns `3` immediately if `unlockAll === true`, `localStorage.getItem('eng_onboarding_completed') === 'true'`, `CognitiveScaffoldingEngine.isCockpit()`, `streak >= 2`, or `totalCardsReviewed >= 10`; returns `2` if `totalCardsReviewed >= 3`; else `1`.
- **`renderWelcomeStarterBanner()`** *(GMTK #1 + #4: Play Before Lecture)*: renders an inline starter card on `Today` ONLY when `!StorageManager.isPlacementDone() && totalCardsReviewed === 0 && !dismissedWelcome`. Offers:
  1. Quick CEFR pill buttons (`A1–C2` inline, zero modal)
  2. Primary button **"Làm thử 3 thẻ đầu tiên (1 phút)"** (`onStartFirst()` -> launches a friction-free 3-card `#vocab` run so the user *experiences* SRS before reading any manual)
  3. Secondary subtle link **"Kiểm tra trình độ 2 phút"** (`onLaunchQuiz()`), plus dismiss `×`.
- **`renderContextualTip(featureId, forceShow = false)`** *(GMTK #2 + #4 + Show Don't Tell)*: returns an inline `.ios-advisor-tip` card shown once per `featureId` (or anytime when `forceShow` is passed via the replay `?` icon). For complex labs (`write`, `mediate`, `escape`, `grammar`, `blitz`, `analytics`), each tip includes a crisp **1-sentence goal + concrete 2-line Before -> After micro-example** (no abstract jargon) and a **"Đã hiểu"** button.
- **`checkAndFormatTierUnlock()`** *(GMTK #5: Milestone Feedback — Plants vs. Zombies style)*: compares current `getDiscoveryTier()` against `celebratedTier`; when the learner crosses Tier 1 -> 2 (`>= 3` cards) or Tier 2 -> 3 (`>= 10` cards), returns once-per-tier prompt (`"Đã mở gợi ý mới: Grammar & 60s Blitz"`) so completion receipts / workspace banners link directly to the newly unlocked tool.

- [ ] **Step 3: Add Just-in-Time SRS Consequence Hint in `web/src/core/atomic-card.ts`**

When rendering the card back ratings (`Again` / `Good`), if `!hasSeenTip('srs-flip')` and `localStorage.getItem('eng_onboarding_completed') !== 'true'`, display a subtle 1-line inline caption directly above the rating buttons explaining the feedback rule (*"Chọn Ôn lại nếu vừa khựng >3s; chọn Tốt để đẩy lịch nhắc ra xa"*), calling `markTipSeen('srs-flip')` as soon as the user clicks either rating button. Zero extra popups, zero clicks required.

- [ ] **Step 4: Clean up `SpotlightTour` step targets & copy in `web/src/core/spotlight-tour.ts`**

Update `TOUR_STEPS` targets from dead desktop selectors (`.hud-telemetry-cluster`, `.hud-actions`) to new 4-tab selectors (`.workout-banner`, `.hud-desktop-nav, .hud-bottom-nav`, `.btn-settings`) and plain human language (keep i18n keys backwards-compatible so `verify-spotlight-tour.cjs` passes cleanly).

- [ ] **Step 5: Run tests**

Run: `node --test test/progressive-guide.test.cjs`, `node scripts/verify-spotlight-tour.cjs`, `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 6: Commit Task 9**

```bash
git add web/src/core/progressive-guide.ts web/src/core/spotlight-tour.ts web/src/core/atomic-card.ts web/test/progressive-guide.test.cjs
git commit -m "feat(onboarding): add GMTK progressive discovery, JIT flip hint & before/after micro-coach"
```

---

### Task 10: Remove Blocking Boot Modals & Wire Pacing Across Hubs, `Today`, and Dossiers

**Files:**
- Modify: `web/src/main.ts:270-292, 415-489, 629-666` (stop blocking first-boot with `PlacementQuiz.open()` + `showWelcomeToast()`; prepend `renderContextualTip(route)` neatly below `.ios-back-bar`, pass replay handler to `.ios-back-bar`'s optional `?` button, and trigger non-blocking milestone toast via `checkAndFormatTierUnlock()` after card/drill completions)
- Modify: `web/src/modules/ios-hubs.ts` (`SkillsHubView`, `WordsHubView`, `MeHubView` group unhighlighted features into a clean collapsible `<details class="ios-more-tools">` block with a 1-tap **"Mở tất cả"** button; `renderIosBackBar()` includes a minimal `44×44` `?` button on the right to replay that module's inline Advisor tip anytime — *"replayable tutorial sections"*)
- Modify: `web/src/modules/skill-tree-view.ts` (embed `renderWelcomeStarterBanner()` above Daily Workout on `Today` for new users; when `getDiscoveryTier() === 1`, collapse locked C1/C2 branch cards behind a clean **"Đang hiện lộ trình khởi đầu · Hiện đủ 5 nhánh"** toggle so Day-1 `Today` feels focused instead of showing 25 nodes upfront)
- Modify: `web/src/assets/styles/hud-base.css` (style `.ios-welcome-card`, `.ios-advisor-tip`, `.ios-before-after`, `.ios-more-tools`, `.ios-help-replay-btn` cleanly using Apple HIG tonal tokens)
- Modify: `web/src/core/i18n.ts` (add EN/VI keys for starter banner, 1-minute 3-card warmup button, tier unlock notice, before/after tips, and replay help label)

- [ ] **Step 1: Replace blocking boot modal in `web/src/main.ts`**

Keep `#placement` / `#quiz` hash trigger intact (`if (hasQuizHash) setTimeout(() => PlacementQuiz.open(), 300)`), and `#mistakes` hash intact, **but** on normal first boot load straight into `#tree` (`Today`) without popping `PlacementQuiz.open()` or `showWelcomeToast()` over the UI. Remove automatic `showWelcomeToast()` invocation.

- [ ] **Step 2: Inject contextual inline advisor tips + `?` Replay + Tier Unlock Feedback in `web/src/main.ts` & `web/src/modules/ios-hubs.ts`**

- In `renderIosBackBar(parentHub, currentTitle, onBack, onReplayTip?)`: render an optional unbordered `44×44` `?` button (`helpCircle` icon) on the trailing side of the top bar when the route has an Advisor Tip, toggling `.ios-advisor-tip` inline cleanly without opening a modal.
- Inside `handleRouteChange(route)`: right after prepending `renderIosBackBar(...)`, call `renderContextualTip(route)` and insert it directly above the workspace if unseen.
- Inside dossier completion handlers (`vocabDossier.onBatchComplete`, `collocationsDossier.onBatchComplete`, etc.): call `checkAndFormatTierUnlock()`; if a new tier just unlocked, include a 1-line clickable unlock pill inside the completion receipt (`"Đã mở khóa gợi ý: Grammar & 60s Blitz → Thử ngay"`).

- [ ] **Step 3: Wire Campaign Pacing on `Today` (`web/src/modules/skill-tree-view.ts`) & Soft Disclosure in `ios-hubs.ts`**

- On `Today` (`SkillTreeView` Deck mode): at Tier 1, default to showing **Recommended First Steps + Core Unlocked Pillars** with a clean 1-tap toggle to reveal all 5 full Constellation branches.
- In `SkillsHubView`, `WordsHubView`, `MeHubView`:
  - Features highlighted at current `getDiscoveryTier()` appear in the main top list (with soft `Mới` pill when newly unlocked at Tier 2/3 until tapped).
  - Remaining advanced features sit cleanly inside a single expandable `<details class="ios-more-tools">` group: *"Khám phá thêm khi sẵn sàng (N công cụ)"* with a 1-tap **"Mở tất cả"** (`btn-unlock-all-tools`) button calling `setUnlockAllTools(true)`.

- [ ] **Step 4: Add localized EN/VI copy & run i18n parity + unit checks**

Run: `node scripts/verify-i18n.cjs` and `npx tsc --noEmit` and `npm test`
Expected: Exact EN/VI parity, 0 TS errors, all unit & verify checks green.

- [ ] **Step 5: Run full verification & mobile visual check**

Run in `e:\Eng\web`:
1. `npm run build`
2. `npm test`
3. `npm run test:boundaries`
4. `npm run test:mobile`
5. `npm run test:e2e`
6. Capture fresh `375x812` screenshots of both **First-Run State** (`localStorage` clear — verify clean `Today` with Starter card, uncluttered `Skills Hub` with expandable more-tools, `#vocab` JIT rating tip on card back) AND **Full Unlocked State** (`Me Hub`, `Words Hub`, pushed `#write` with contextual Before/After advisor tip + `< Skills` back bar + `?` replay icon).

- [ ] **Step 6: Commit Tasks 10–11**

```bash
git add web/src/main.ts web/src/modules/skill-tree-view.ts web/src/modules/ios-hubs.ts web/src/assets/styles/hud-base.css web/src/core/i18n.ts
git commit -m "feat(onboarding): switch to non-blocking progressive discovery and inline micro-coaching"
```

---

## Blast Radius & Constraints Ledger (`/ultra` Summary)

- **Files Created (2 runtime + 5 unit test files):** `web/src/modules/ios-hubs.ts`, `web/src/core/progressive-guide.ts` (+ lightweight `.test.cjs` checks).
- **Files Modified (~10 source + 5 test/verify):** `router.ts`, `main.ts`, `header-hud.ts`, `skill-tree-view.ts`, `grammar-dossier.ts`, `drills-dossier.ts`, `spotlight-tour.ts`, `atomic-card.ts`, `hud-base.css`, `i18n.ts`, plus `verify-mobile-nav.cjs`, `verify-mobile-touch-qa.cjs`, `e2e/routes-manifest.cjs`, `e2e/tier1-coverage.cjs`, `e2e/tier3-combinations.cjs`.
- **Untouched Subsystems:** `web/ielts.html` & `web/src/ielts/**` remain 100% untouched (zero merge conflict with IELTS APK target). SRS interval math (`srs-engine.ts`) and JSON content banks remain untouched.
- **Deliberate Ponytail Cuts (YAGNI):**
  1. Reuse `StorageManager.loadState().totalCardsReviewed` & `streak` instead of building a separate quest-progress database. `ponytail:` 2-threshold heuristic (`3` and `10` cards) — easy to adjust later.
  2. Soft collapsible disclosure rather than hard route locks — avoids blocking power users or breaking direct `#hash` links / E2E tests.
  3. Inline advisor tips reuse 1 localStorage key (`eng_guide_state_v1`) + existing `--bg-surface` card styling rather than a heavyweight tooltip positioning library.

