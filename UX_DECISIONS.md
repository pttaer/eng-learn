# UX Architecture Decisions

## ADR-001: Universal Button Border Radius Enforcement
- **Context**: Inconsistent button radii across dossiers, HUD, atomic cards, and IELTS views (ranging from 3px, 4px, 6px, 8px).
- **Rule**: AGENTS.md § 1.13 / `.agents/rules/canonical-spacing.md` § 12.11 - Universal Button Border-Radius Invariant (`--radius-btn: 10px`).
- **Decision**: Update all button component classes to bind strictly to `var(--radius-btn, 10px)` regardless of button size or width. Circle icon buttons (`border-radius: 50%`) remain the only exception.

---

## Autopilot decisions (ui-ux-autopilot)

Added 10:51 alongside ADR-001 above. Both writers share this checkout; neither file is overwritten.

- **D1 · Design rules:** `<PATH/TO/DESIGN_RULES.md>` = `docs/TYPOGRAPHY_SPACING_RULES.md` + `.agents/rules/canonical-spacing.md` + repo `CLAUDE.md` UI rules. Per cycle, re-read the sections the task touches, not the whole file.
- **D2 · Gates per commit:** `web`: `npm test` (tsc + 91 verify scripts) → `npm run test:mobile` → `npm run build:fast` → targeted probe at 360/390/1440 with screenshots. Baseline 10:45: test 91/91, test:mobile pass. Full vivo sweep every ~5 commits.
- **D3 · Lint:** no lint script. `tsc --noEmit` (inside `npm test`) is the lint gate. No eslint, no new dependency.
- **D4 · No human gate:** user said no human is available. Brainstorming approval gate skipped (user opted out of questions). Learning-mode "ask user to write code" skipped.
- **D5 · Commit hygiene:** branch `ui-ux-autopilot` only, never push. Stage explicit paths only; commit with `git commit -- <paths>` so other writers' staged work is excluded. `web/src/assets/data/ielts-course.json` is rewritten by `npm test`; never staged, never reverted. Message `ui: <what changed>` + `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>`.
- **D6 · Notes bubble on phone:** pending probe (AP-04/AP-05). Default plan: ≤768px bubble sits above the content inset, view bottom padding clears it. Final choice logged here after probing.
- **D7 · Truncation → wrap:** mobile titles and telemetry labels wrap, no `text-overflow: ellipsis` (§11). Short badges stay one unit (`nowrap`); long telemetry badges wrap as a whole.
- **D8 · Native checkboxes:** `input.task-checkbox` stays native. Hit area = label row, min 44px. The raw-input flag is a false positive when the label is the target.
- **D9 · Scroll-position artifacts:** audit `covered` at the scroll edge may be capture noise. Scroll into view and re-measure before fixing.

## ADR-002: Align Confirm Dialog with Canonical Z-Index and Spacing Invariants
- **Context**: `confirm-dialog.ts` used arbitrary `z-index: 10000;`, outdated `border-radius: var(--radius-squircle-md, 14px);` fallback, and non-canonical `gap: 10px;` in `.action-stack`.
- **Rule**: AGENTS.md § 1.8 (`--z-modal: 900`), § 1.5 (`--radius-squircle-md: 16px`), and § 1.14 (focus-ring clearance requires vertical button stack `gap: 12px !important;`).
- **Decision**: Replaced literal `z-index: 10000` with `var(--z-modal, 900)`, updated squircle fallback to `16px`, and set `.action-stack` gap to `12px`.

## ADR-003: Defensive Mobile Input Font-Size Guarantee
- **Context**: While several components explicitly set `font-size: max(16px, var(--font-body))`, arbitrary inputs, textareas, or selects without explicit mobile font overrides could trigger iOS Safari auto-zoom on focus.
- **Rule**: AGENTS.md § 1.4 & canonical-spacing.md § 9 (iOS Auto-Zoom Prevention).
- **Decision**: Added universal mobile rule under `@media (max-width: 768px)` in `hud-base.css` ensuring all text input types, textareas, and selects declare `font-size: max(16px, var(--font-body)) !important`.

## ADR-004: Clean HUD Badge Geometry in IELTS Reading Drills
- **Context**: In `reading-drills.ts:452`, the Weakness-First HUD badge had an ad-hoc `margin-left: 8px;` inside a flex container with existing `gap: var(--space-8)`, a concentric `1px solid` border inside an already-bordered `.ie-drills-hud` surface, and lacked `white-space: nowrap; flex-shrink: 0`.
- **Rule**: AGENTS.md § 1.10 & canonical-spacing.md § 12.8 (Badge & Pill Anti-Wrap Invariant: `white-space: nowrap; flex-shrink: 0; border: none;`).
- **Decision**: Removed `margin-left` and concentric border, applied `--radius-pill, 9999px`, and declared `white-space: nowrap; flex-shrink: 0; border: none;`.

## ADR-005: 100% Bilingual Button Consistency in Exam Cockpit Score Report
- **Context**: In `exam-cockpit-dossier.ts:1885`, `btn-hub-return` lacked a Vietnamese fallback in its `t()` call, rendering 'Test Catalog' in English while adjacent buttons rendered in Vietnamese on Vietnamese locale.
- **Rule**: AGENTS.md § 1.15 & canonical-spacing.md § 12.13 (100% Bilingual Button Consistency).
- **Decision**: Added `isVi ? 'Danh mục bài thi' : 'Test Catalog'` fallback, ensuring 100% language alignment across all 4 modal actions.

## ADR-006: Eliminate 10px Literal and Kicker Tracking Drift
- **Context**: In `dossiers.css`, `.lexicon-drawer-badge` used `var(--text-2xs, 10px)` (banned 10px literal fallback) and `letter-spacing: 0.12em`. Similarly, `.prompt-category-badge` and `.hero-score-label` used `letter-spacing: 0.12em` instead of the canonical `0.08em`.
- **Rule**: AGENTS.md § 1.4 & canonical-spacing.md § 4, § 5 (11px floor for kickers; `--font-kicker-spacing: 0.08em`; zero 10px literals).
- **Decision**: Replaced `var(--text-2xs, 10px)` with `var(--font-kicker)` and updated `letter-spacing` to `var(--font-kicker-spacing, 0.08em)` across all three selectors.

## ADR-007: Anti-Wrap and Squircle Invariant on HUD Status Badges
- **Context**: In `hud-base.css`, `.hud-status-badge` lacked `white-space: nowrap; flex-shrink: 0;` and used arbitrary `border-radius: 4px;` (and `6px` on `.active-route-badge`).
- **Rule**: AGENTS.md § 1.10 & canonical-spacing.md § 12.8 (Badge & Pill Anti-Wrap Invariant: `white-space: nowrap; flex-shrink: 0;`) and § 1.5 (Squircle tokens).
- **Decision**: Updated `.hud-status-badge` to include `white-space: nowrap; flex-shrink: 0;` and bound radius to `var(--radius-squircle-sm, 10px)` (and `var(--radius-btn, 10px)` for `.active-route-badge`).

## ADR-008: Consolidate `.ie-table-wrap` and Enable Responsive Horizontal Scrolling
- **Context**: In `ielts.css`, `.ie-table-wrap` was defined twice: at line 989 with `overflow-x: visible !important;` and at line 4075 with `overflow-x: auto;`. The `!important` rule at line 989 prevented table horizontal scrolling and caused duplicate rule violations.
- **Rule**: AGENTS.md § 1.7 / canonical-spacing.md § 5 (One rule per class) & § 12 (Crushed table prevention with horizontal scroll wrap).
- **Decision**: Consolidated `.ie-table-wrap` into a single canonical definition with `overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: thin;` and removed the duplicate declaration.

## ADR-009: Eliminate Crushed Columns on Fluency Compression Table
- **Context**: In `dossiers.css`, `.compression-table-wrapper` had `overflow-x: visible !important;` while `.compression-table` declared `min-width: 0 !important; white-space: normal !important; word-break: break-word !important;`, crushing 5 telemetry columns into illegible 50px vertical strips on narrow screens.
- **Rule**: AGENTS.md § 1.7 / canonical-spacing.md § 11, § 12 (Crushed table column prevention: wrap in horizontal scroll container, `min-width: 600px; white-space: nowrap !important;`).
- **Decision**: Configured `.compression-table-wrapper` with `overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: thin;` and applied `min-width: 600px !important; white-space: nowrap !important;` on mobile (≤768px).

## ADR-010: Enforce 44px Touch Floor on Skill Node Card Dismiss Button
- **Context**: In `dossiers.css:505`, `.skill-node-card .skill-node-close-btn` hardcoded `width: 32px !important; height: 32px !important;` without a touch floor on touch viewports, violating the 44×44px WCAG 2.2 AAA tap target standard.
- **Rule**: AGENTS.md § 1.4 & canonical-spacing.md § 11, § 12 (Touch Target Below 44px on Touch Devices: `min-height: var(--touch-target-min)`; smaller only under `(hover: hover) and (pointer: fine)`).
- **Decision**: Set base mobile touch target to `var(--touch-target-min, 44px)` and restricted 32px compact dimensions strictly to `@media (hover: hover) and (pointer: fine)`.

## ADR-011: Mobile-First Product & Engineering Focus Directive
- **Context**: As Singularity evolves (4-tab iOS Hub consolidation, GMTK progressive discovery, offline Android WebView + Home Screen Widget), desktop-centric layouts or feature overload directly hurt core phone usability.
- **Rule**: [`.agents/rules/mobile-first-priority.md`](file:///e:/Eng/.agents/rules/mobile-first-priority.md), [`AGENTS.md`](file:///e:/Eng/AGENTS.md), and [`CLAUDE.md`](file:///e:/Eng/CLAUDE.md).
- **Decision**: Formally establish **Mobile-First** as the top product and engineering priority across the workspace: every feature, IA change, CSS baseline (`≤768px`), Android Widget/WebView integration, and visual verification gate (`npm run test:mobile`, phone screenshots) prioritizes smartphone ergonomics (`360×800` / `375×812` / `375×667`) first, with desktop (`>768px`) treated strictly as a responsive adaptation.
