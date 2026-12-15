# Unslop Mobile UI Implementation Plan

> **For agentic workers:** Execute inline, task by task (project rule: no subagents unless asked). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Make English Singularity look like a designed mobile app instead of a generated one, fixing the highest-impact `unslop-anything` findings first.

**Architecture:** Fix at the source: tokens and shared CSS first (`variables.css`, `hud-base.css`, `dossiers.css`), then shared copy (`i18n.ts`, `notification-catalog.ts`), then per-screen layouts. No new components, no new dependencies.

**Tech Stack:** Plain HTML + CSS + TypeScript + Vite, Android APK + iOS WebView/PWA.

**Spec:** `.unslop-anything/chart.md`, `.unslop-anything/visits/2026-12-14-1136-app-wide-audit.md`, `.unslop-anything/visits/2026-12-14-1745-zero-scroll-audit.md`, detector run 2026-12-15 (`node ~/.claude/skills/unslop-anything/scripts/detect.js web/src --platform mobile --json`).

## Global Constraints

- Scope: `web/index.html`, `web/src/` only. Never touch `stale/ielts/`.
- Viewports: `360×800`, `375×812`, `375×667`; dark + light; 200% text.
- Keep brand: Deep Space Obsidian / Warm Crisp Paper palettes, Inter + JetBrains Mono, constellation map, 4-tab nav (`Today`, `Skills`, `Words`, `Me`).
- Accepted (do not touch): `glass-everywhere` modal/nav blur `--modal-backdrop-blur: 12px`.
- Touch targets `>= 44px`; inputs `>= 16px`; `prefers-reduced-motion` honored; no `text-overflow: ellipsis` on mobile titles.
- Every user-facing string via `t('key')` with EN/VI parity.
- No unit tests (user verifies on device). Verification = existing scripts + screenshots.
- Verify gate after each task (run from `web/`):
  ```bash
  npx tsc --noEmit && node scripts/verify-i18n.cjs && npm run build && node scripts/audit-360-overflow.cjs
  ```

## Detector baseline (2026-12-15)

| Rule | Hits | Hotspot |
|---|---|---|
| emoji-icon | 278 | `notification-catalog.ts` 146, `i18n.ts` 96 |
| hover-only | 94 | `hud-base.css` 36, `exam-cockpit.css` 15 |
| glow-shadow | 58 | `dossiers.css` 32 |
| template-punctuation | 51 | `i18n.ts` 38 |
| tracked-caps-label | 40 | `dossiers.css` 10 |
| edge-stripe | 24 | `dossiers.css` 9 |
| hover-scale | 23 | `dossiers.css` 9 |
| animate-layout | 20 | `dossiers.css`, `hud-base.css` |
| sparkle-icon | 6 | `main.ts:579,598`, `progressive-guide.ts:311` |
| focus-removed | 2 | `hud-base.css:2167`, `multi-skill-quiz-modal.ts:536` |

Already fixed since 12-14 audit (skip): `ielts.html` links (0 left), floating bubble `role="button"`, progress gradient, `100vh` pairs, `.cd-theme-select` 16px, `#workspace-mount` padding.

## File Map

- `web/src/assets/styles/hud-base.css` — focus ring, hover guards, glow
- `web/src/assets/styles/dossiers.css` — glow, edge stripes, caps eyebrows, redundant banners
- `web/src/assets/styles/variables.css` — `--color-primary` default indigo
- `web/src/core/notification-catalog.ts`, `web/src/core/i18n.ts` — emoji + punctuation in copy
- `web/src/main.ts`, `web/src/core/progressive-guide.ts` — sparkle icons
- `web/src/modules/*-dossier.ts` (`tenses`, `colloc`, `listen`, `sounds`, `escape`) — zero-scroll
- `web/src/modules/floating-note.ts` — chip rows
- `web/src/modules/analytics-dossier.ts` — IELTS band framing

---

### Task 1: Restore focus ring (Access, blocks keyboard/switch users)

**Files:** Modify `web/src/assets/styles/hud-base.css:2167`, `web/src/modules/multi-skill-quiz-modal.ts:536`

- [ ] Read context around `hud-base.css:2167`. Replace `outline: none !important;` so `:focus-visible` still gets a ring:
  ```css
  /* keep mouse/tap clean, keyboard visible */
  :focus:not(:focus-visible) { outline: none; }
  :focus-visible { outline: 2px solid var(--accent-gold); outline-offset: 2px; }
  ```
  (scope to the same selector as the original rule, not global)
- [ ] `multi-skill-quiz-modal.ts:536`: clickable `<div class="completion-receipt-card ...">` -> `<button type="button" class="completion-receipt-card ...">`; add `text-align: inherit; width: 100%;` to its CSS if layout shifts.
- [ ] Verify gate. Tab through the quiz modal in Chrome devtools at 375×812: ring visible.
- [ ] Commit: `Fix: restore visible keyboard focus on HUD and quiz cards`

### Task 2: Zero-scroll single-task screens

**Files:** `web/src/modules/{tenses,collocations,listening,sounds,escape-path}*.ts` and their rules in `dossiers.css` (find with `grep -rn "dossier-banner\|tracked-caps" web/src/modules`).

- [ ] Run `node scripts/verify-tenses-zero-scroll.cjs` and record `scrollHeight` for `#tenses #colloc #listen #sounds #escape` at 375×812 (copy the script's measuring logic for the other routes into the same run; don't make a new script per route).
- [ ] For each route over 744px: hide the redundant dossier banner below `.ios-back-bar` on mobile (`display: none` under `@media (max-width: 480px)`), drop duplicate tracked-caps eyebrow, tighten card gaps to `--space-*` tokens. `#escape`: 3-step intro card becomes horizontal segmented pill row (buttons >= 44px).
- [ ] Re-measure: each route `scrollHeight <= clientHeight` at 375×812; at 375×667 primary CTA visible without scroll.
- [ ] Verify gate + screenshots dark/light.
- [ ] Commit: `Fix: fit drill screens on one phone screen`

### Task 3: Replace emoji UI chrome with icons

**Files:** `web/src/core/notification-catalog.ts`, `web/src/core/i18n.ts`, `web/src/modules/{world-englishes-panel,escape-path-panel,speaking-dossier}.ts`, `web/src/core/cognitive-scaffolding-mode.ts`

- [ ] Emoji used as icon in markup -> `icon('<name>', 16)` from `web/src/utils/icons.ts` (check names exist there; reuse, don't add new icon set).
- [ ] Emoji inside i18n/notification strings -> delete (EN and VI together, same key). Keep emoji only where it is content (e.g. a learner-written example).
- [ ] Sparkles: `main.ts:579,598`, `progressive-guide.ts:311` -> `'layers'` / `'book'` or a domain icon.
- [ ] Re-run detector; target `emoji-icon < 20`, `sparkle-icon` only in `audio-synthesizer.ts` (sound name, not UI — leave).
- [ ] Verify gate (`verify-i18n.cjs` must pass parity).
- [ ] Commit: `Update: replace emoji decorations with app icons`

### Task 4: Calm the surfaces (glow, stripes, hover-scale, caps)

**Files:** `web/src/assets/styles/dossiers.css`, `hud-base.css`, `tour-spotlight.css`, `exam-cockpit.css`, `core/scroll-affordance.css`

- [ ] Glow `box-shadow: 0 0 Npx <accent>` -> one elevation token (add `--shadow-card` to `variables.css` if none exists; reuse if one does). Keep glow only on the constellation map (brand).
- [ ] Edge stripes (`border-left: 3-4px solid accent` on cards) -> remove, or move status to a text label.
- [ ] `transform: scale()` on `:hover` -> delete (mobile has no hover); press feedback via `:active { opacity: .85 }` once in `hud-base.css`.
- [ ] Wrap remaining hover rules in `@media (hover: hover) { ... }`.
- [ ] `animate-layout` (transitions on `width/height/top/left`) -> `transform/opacity`.
- [ ] Tracked-caps eyebrows where `.ios-back-bar` already names the screen -> remove; keep max one per screen.
- [ ] Re-run detector; targets: `glow-shadow < 10`, `hover-only 0`, `hover-scale 0`, `edge-stripe < 5`.
- [ ] Verify gate + `node scripts/verify-mobile-touch-qa.cjs`; screenshots dark/light at 375×812.
- [ ] Commit: `Update: flatten card surfaces and drop desktop hover effects`

### Task 5: Copy truth and punctuation

**Files:** `web/src/core/i18n.ts`, `web/src/modules/analytics-dossier.ts:79,89,122,482-513,578`, `web/src/core/conversation-partner-engine.ts:163`, `skill-tree-data.ts`, `multi-skill-quiz-modal.ts`

- [ ] Analytics: `IELTS ~6.0 BAND` / `Target: Band 7.5` / `IELTS Band Trajectory` -> CEFR readiness (`B2 → C1`), new i18n keys EN+VI.
- [ ] Template punctuation (`—`, `•`, `//`, `→` used as decoration in 38 i18n strings) -> plain sentences.
- [ ] Buzzwords `effortless(ly)`, `seamlessly` -> concrete wording.
- [ ] `narrated-ui` (`sim.p1_input_label`, `sim.p3_deliver_desc`) -> short label.
- [ ] Verify gate.
- [ ] Commit: `Update: plain CEFR copy instead of IELTS band framing`

### Task 6: Floating Scratchpad toolbar

**Files:** `web/src/modules/floating-note.ts:325-353`, `web/src/assets/styles/floating-note.css`

- [ ] Categories -> `All`, `Vocab`, `Grammar`, `Ideas` (remove `ponytail` and other agent-jargon `data-cat`; map old saved notes to `Ideas` on load so no data is lost).
- [ ] Merge duplicate actions (`Brainstorm`/`Outline`, `Boost`/`High Impact`, `IELTS`/`IELTS Plan`) into one horizontal-scroll row.
- [ ] Textarea gets the freed height; check with keyboard open (`100dvh`).
- [ ] Verify gate + screenshot.
- [ ] Commit: `Update: simplify scratchpad toolbar to one row`

### Task 7: Follow-up visit

- [ ] Run `/unslop-anything follow-up` on Today, Skills, `#tenses`, `#colloc`, Scratchpad. Compare with 16/24 and 17/24.
- [ ] Mobile QA: `npm run test:mobile` (or 375×812 screenshots dark + light, VI + EN).
- [ ] Visit file saved to `.unslop-anything/visits/`.

## Not in plan (ask first)
- `--color-primary: #6366f1` (`variables.css:47`, default Tailwind indigo) — detector flags it, but chart says brand accent is `#a5b4fc`. Change only if you agree it's not brand.
- A full restyle (`/unslop-anything style ios-native`) — bigger; do after Task 7 if still looks generic.
