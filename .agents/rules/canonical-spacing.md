# Rule: Adaptive Mobile Layout, Quality Gates & UI Safety Invariants

> **Scope:** Android + iOS Mobile App (Singularity 4-Tab IA, Learning Dossiers, IELTS Suite & Modals).  
> **Token Source of Truth:** [`web/src/assets/styles/variables.css`](file:///e:/Eng/web/src/assets/styles/variables.css)  
> **Detailed Reference:** [`docs/TYPOGRAPHY_SPACING_RULES.md`](file:///e:/Eng/docs/TYPOGRAPHY_SPACING_RULES.md)

Design each screen for **its own mobile task** (flashcards, star map, reading prose, exam cockpit, hub lists) using tokens from `variables.css`. Do not force every view into one rigid card template—**freedom in visual hierarchy, zero tolerance for mobile UI bugs.**

---

## 1. Mobile Layout Principles (Dynamic, Not Rigid)

1. **Phone-Only Target:** Every screen is designed for `360×800` / `375×812` portrait viewports (resilient down to `375×667`). Desktop web browsers are not a supported target.
2. **Mobile Breakpoints:** Use `max-width: 768px` as the mobile baseline and `360px` for compact-phone tweaks.
3. **Tokenized Rhythm:**
   - Screen inset: `--pad-screen-left` / `--pad-screen-right` (`12px`) so edges align cleanly.
   - Use `--gap-element`, `--gap-group`, `--gap-block`, `--gap-section`, `--radius-*`, and `--z-*` from `variables.css` rather than ad-hoc magic numbers.
   - Choose container density to match the task (e.g., compact single-fit flashcard decks vs. naturally scrolling reading/writing studios), while preserving `--safe-bottom-dock` + `env(safe-area-inset-bottom)` clearance.
4. **No Single-Template Lock-In:**
   - Use lists, split panes, grids, or canvases where they serve the learner best.
   - Avoid generic "new default" filler (empty voids, rainbow gradient icon squares, redundant subtitles, decorative `✦` or `★` stars).

---

## 2. Zero-Defect Mobile UI Safety Gates (Mandatory)

These invariants prevent real user-facing bugs and **never bend**:

1. **Zero Horizontal Overflow:** `scrollWidth === clientWidth` at `360px`, `375px`, and `200%` text scaling. Embedded sub-workspaces in centered flex columns must declare `width: 100%; max-width: 100%; min-width: 0;`.
2. **Touch Floor & iOS/Android Input Ergonomics:**
   - Every interactive control (`button`, `a[href]`, `[role="button"]`, `[role="tab"]`) has `min-height: var(--touch-target-min, 44px)` and comfortable hit area (inline prose links exempt).
   - Form `input`, `textarea`, `select` use `font-size: max(16px, var(--font-body))` to prevent iOS Safari/WebView auto-zoom.
   - Defensive input normalization: sanitize smart quotes and trailing punctuation in exercise engines.
3. **Semantic Controls & Keyboard/Screen-Reader Access:**
   - Actions are `<button type="button">`, navigation is `<a href>`. Never ship clickable `<div>`/`<span>` without native semantics.
   - Every interactive element has a visible `:focus-visible` ring with enough negative space (`gap` / margin) so outlines never collide with adjacent text or buttons.
   - Honor `prefers-reduced-motion: reduce` and `html[data-motion="reduce"]`.
4. **Clearance & Layering:**
   - Never overlap fixed UI (`.hud-bottom-nav`, `.ie-bottom-nav`, floating `Notes` pill, toast container, iOS home indicator, Android nav bar).
   - Use canonical `--z-*` tokens (`--z-sunk` through `--z-cursor`).
   - Modals/popups use `--modal-backdrop` + `backdrop-filter: blur(12px)` and suppress floating toasts/notes while open.
5. **No Broken Text, Tables, or Containers:**
   - Never set `contain: size` on dynamic content slots.
   - Never use `text-overflow: ellipsis` on mobile headings, questions, or educational titles—let them wrap cleanly.
   - Keep inline badges/pills on one line (`white-space: nowrap; flex-shrink: 0;`).
   - Wrap wide tables in a horizontal scroller (`min-width: 600px; white-space: nowrap;`); scroll horizontal tabs instead of stacking them vertically on mobile.
   - Avoid double outlines (bordered cards inside bordered cards)—use surface tone shifts instead.
6. **Truthful States & Localization:**
   - Never expose `undefined`, `NaN%`, or placeholder stats in scorecards/receipts; compute safe finite fallbacks.
   - Maintain 100% locale consistency (`t('key')` in `web/src/core/i18n.ts` with EN/VI parity; zero hardcoded UI strings).
   - Provide gentle mistake feedback (`apple-shake` + `UndoManager` 4s undo) and WCAG 2.2 AAA contrast pairs (`--ink-good`, `--ink-critical`, etc.).

---

## 3. Mandatory Verification Gate (Before Sign-Off)

Any UI, CSS, or i18n change must pass all of:
1. `npx tsc --noEmit`
2. `node scripts/verify-i18n.cjs`
3. `npm run build`
4. `node scripts/audit-360-overflow.cjs` (all 37 routes pass at 360px)
5. Mobile QA (`npm run test:mobile` or `375×812` screenshot inspection in dark & light modes).
