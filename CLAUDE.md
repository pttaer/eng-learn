# Project rules

## Strategic Priority: English Singularity Only · Mobile App Only (Android + iOS)
- **Active App Scope:** Work **exclusively on English Singularity** (`web/index.html`, `web/src/`). The IELTS suite has been archived to [`stale/ielts/`](file:///e:/Eng/stale/ielts/) and is out of scope.
- **Primary Platform Rule:** Strictly follow [`.agents/rules/mobile-first-priority.md`](file:///e:/Eng/.agents/rules/mobile-first-priority.md). This project ships **exclusively as a Mobile App (Android APK + iOS WebView/PWA)** targeting phone viewports (`360×800`, `375×812`, `375×667` floor). Desktop web browsers and Electron desktop are dropped.

## UI Quality Gates & Adaptive Design
- **UI Safety & Layout Standard:** Follow [`.agents/rules/canonical-spacing.md`](file:///e:/Eng/.agents/rules/canonical-spacing.md), [`web/src/assets/styles/variables.css`](file:///e:/Eng/web/src/assets/styles/variables.css), and [`docs/TYPOGRAPHY_SPACING_RULES.md`](file:///e:/Eng/docs/TYPOGRAPHY_SPACING_RULES.md).
- **Minimal by Default:** Each screen serves one task. Keep an element only if the learner needs it for that task right now. Remove labels that repeat the title, status that changes no action, and controls that restate the default; move secondary jobs one tap away without losing them. Some screens are hard to simplify, but there is always a way.
- **Dynamic Task-Fit:** Design each screen for its mobile task using `variables.css` tokens instead of forcing every view into one rigid card template.
- **Zero-Defect Floor (Non-Negotiable):**
  - Zero horizontal overflow at `360px`, `375px`, and `200%` text scaling; no `contain: size` on content slots; embedded flex hosts use `width: 100%; max-width: 100%; min-width: 0;`.
  - Touch targets `≥44px` (`--touch-target-min`); mobile inputs `≥16px`; semantic `<button>` / `<a href>` (never clickable `<div>`s); visible `:focus-visible` clearance; `prefers-reduced-motion` support; WCAG 2.2 AAA contrast pairs.
  - Safe `--safe-bottom-dock` + `env(safe-area-inset-bottom)` / `env(safe-area-inset-top)` clearance; no overlap with floating `Notes` pill or suppressed toasts under `--modal-backdrop-blur: 12px` modals; no double outlines/concentric borders; no `✦`/`★` ornaments; no `undefined`/`NaN%` telemetry; horizontal scroll for wide tables and mobile tab strips; no `text-overflow: ellipsis` on mobile titles/questions.
  - Sensory & safety: `AcousticHaptics`, 4s `UndoManager` (`Z`), and defensive smart-quote/punctuation normalization.
- **Immediate i18n Parity:** Follow [`.agents/rules/universal-localization.md`](file:///e:/Eng/.agents/rules/universal-localization.md). Localize all user-facing strings via `t('key')` / `data-i18n*` in `web/src/core/i18n.ts` with 100% EN/VI parity (`node web/scripts/verify-i18n.cjs`).
- **Mandatory Verification Gate:** After any UI/CSS/i18n edit, run `tsc --noEmit`, `verify-i18n.cjs`, `npm run build`, `audit-360-overflow.cjs`, and mobile QA (`npm run test:mobile` or `375×812` screenshot inspection in dark & light modes) before sign-off.

## Archived IELTS Suite (`stale/ielts/`)
- IELTS (`web/ielts.html`, `web/src/ielts/`, `data/ielts_*`, `data/scraped-ielts/`) is archived in [`stale/ielts/`](file:///e:/Eng/stale/ielts/). Do not build, edit, or target IELTS in active workflows.
