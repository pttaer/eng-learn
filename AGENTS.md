# English Singularity - Workspace Guidelines

> **Authority:** Native Antigravity agent configuration and operational invariants.  
> **App Scope:** **English Singularity Only.** The IELTS Academic suite has been archived to [`stale/ielts/`](file:///e:/Eng/stale/ielts/) and is out of scope — do not work on, build, or target IELTS.  
> **Platform Scope:** [`.agents/rules/mobile-first-priority.md`](file:///e:/Eng/.agents/rules/mobile-first-priority.md) — **Mobile App Only (Android APK + iOS WebView/PWA). Desktop web browsers and Electron desktop are not supported targets.**  
> **UI Quality & Safety Gates:** [`.agents/rules/canonical-spacing.md`](file:///e:/Eng/.agents/rules/canonical-spacing.md)  
> **Localization Rule:** [`.agents/rules/universal-localization.md`](file:///e:/Eng/.agents/rules/universal-localization.md)  
> **Anti-Regression Rules (from 118 chats):** [`.agents/rules/anti-regression-rules.md`](file:///e:/Eng/.agents/rules/anti-regression-rules.md) — **read before any UI, scroll, back-stack, modal, audio/TTS, i18n copy, removal, or QA/screenshot task.**  
> **Design Tokens:** [`web/src/assets/styles/variables.css`](file:///e:/Eng/web/src/assets/styles/variables.css) · **Full Typography Spec:** [`docs/TYPOGRAPHY_SPACING_RULES.md`](file:///e:/Eng/docs/TYPOGRAPHY_SPACING_RULES.md)

---

## 1. Core UI/UX & Engineering Invariants

1. **Mobile-Only Task-Fit & Token-Driven:**
   - Design every screen for **phone viewports (`360×800`, `375×812`, resilient down to `375×667`)** inside the offline Android APK and iOS WebView/PWA shell, using tokens from `variables.css` (`--pad-screen-*`, `--gap-*`, `--radius-*`, `--z-*`, `--font-learn-*`).
   - Do not spend effort optimizing for `1280px`/`1920px` desktop web browsers. Use `768px` (`max-width: 768px`) as the mobile layout baseline and `360px` for compact-phone refinements.
2. **Zero-Defect Mobile UI Floor (Strict):**
   - **No overflow or clipping:** `scrollWidth === clientWidth` at `360px` and `375×667`; no `contain: size` on content slots; embedded flex hosts declare `width: 100%; max-width: 100%; min-width: 0;`.
   - **Ergonomics & Accessibility:** `≥44px` touch targets; `≥16px` input font-size (prevents iOS Safari/WebView auto-zoom); semantic `<button>` / `<a href>` (never clickable `<div>`s); visible `:focus-visible` clearance; `prefers-reduced-motion` support; WCAG 2.2 AAA contrast tokens.
   - **Safe Areas & Clean Surfaces:** Respect `--safe-bottom-dock` + `env(safe-area-inset-bottom)` / `env(safe-area-inset-top)` and floating widgets (`Notes` pill, suppressed toasts under `--modal-backdrop-blur: 12px` modals); no double/concentric borders; no `✦`/`★` ornaments; no `undefined`/`NaN%` telemetry; horizontal scroll for wide tables and mobile tab strips.
   - **Sensory & Safety:** Procedural audio via `AcousticHaptics`, 4s `UndoManager` (`Z`), and defensive smart-quote/punctuation normalization in exercise engines.
3. **Immediate i18n Parity:**
   - Every new or changed user-facing string MUST be localized immediately via `t('key')` / `data-i18n*` in [`web/src/core/i18n.ts`](file:///e:/Eng/web/src/core/i18n.ts) with 100% EN/VI key parity (`node web/scripts/verify-i18n.cjs`).
4. **Verification Gate:**
   - Before concluding any UI/CSS/i18n task, run `tsc --noEmit`, `verify-i18n.cjs`, `npm run build`, `audit-360-overflow.cjs`, and mobile QA (`npm run test:mobile` or `375×812` screenshot check). Rebuild Android APKs via `build-apk.cjs --force` when modifying native Android bridges/assets.

---

## 2. Specification-to-Code Fidelity

- Never quote design tokens from memory; always verify exact names and values in [`web/src/assets/styles/variables.css`](file:///e:/Eng/web/src/assets/styles/variables.css).
- Keep `variables.css` as the token source of truth, `canonical-spacing.md` as the mobile UI safety gate, and `docs/TYPOGRAPHY_SPACING_RULES.md` as the detailed typographic reference.

---

## 3. Singularity-Only Scope (IELTS Archived)

- **Active App:** All development, UI/UX, verification, and mobile builds target **English Singularity** (`web/index.html`, `web/src/`) exclusively, using the 4-tab mobile navigation (`Today`, `Skills`, `Words`, `Me`).
- **Archived (`stale/`):** The IELTS Academic suite (`web/ielts.html`, `web/src/ielts/`, `data/ielts_*`, `data/scraped-ielts/`) has been moved to [`stale/ielts/`](file:///e:/Eng/stale/ielts/). Do not modify, re-enable, or include IELTS in active builds unless explicitly requested.
