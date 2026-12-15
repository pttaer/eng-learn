Dr. Unslopovich's diagnosis
Verdict: The 4-tab mobile shell and progressive discovery keep first-time learners focused, but 8px constellation dots, untrapped onboarding modal focus, and UTF-8 mojibake (`âœ“`, `â˜…`) undermine the first-run and Today screens.
Stack: Plain HTML + CSS + TypeScript + Vite (`animejs`), targeting Android APK and iOS WebView/PWA (`360×800` / `375×812`).
Reviewed: First-run path (`OnboardingCheckin`) and main returning screen (`Today` / `SkillTreeView` + `HeaderHUD` mobile shell) — code-only review (app not running; `web/node_modules` not installed). Top tasks: complete or skip onboarding; start Today's workout or open a skill branch.
Score: 16/24 Outpatient  Task path 3 · Truth 4 · Native fit ~2 · States ~2 · Access ~2 · Specificity 3
Performance: Not profiled. Suspected main-thread animation load on `Today` mount (`NebulaCanvas` + `MotionEngine.drawSvgLines`, `staggerEntrance`, `riseIn`, `fillBars`, `breathe`, and `tweenNumber` in `web/src/modules/skill-tree-view.ts:148-173`).

Critical
- web/src/modules/skill-tree-view.ts:458-460 `.skyrim-ring-dot` constellation switcher buttons are `8px × 8px` (`18px × 8px` when active) with `padding: 0`, far below the 44px touch target floor -> Give `.skyrim-ring-dot` a `44px × 44px` hit area (padding or `min-width`/`min-height` with an `::after` dot) and `gap: 4px`.
- web/src/modules/onboarding-checkin.ts:198-218 `OnboardingCheckin` opens with `role="dialog"` and `aria-modal="true"` but never moves focus into the dialog and has no Tab focus trap, so keyboard/screen-reader users can tab into the inert HUD behind it -> Focus the first interactive control on render, trap `Tab`/`Shift+Tab` inside `this.overlay`, and restore focus to `this.opener` on `close()`.

Noticeable
- web/src/modules/skill-tree-view.ts:351,431 Literal UTF-8 mojibake in fallback/SVG strings (`'ALL DONE âœ“'` at `:351`, `symbol = isMastered ? 'â˜…' : ...` at `:431`), plus `★` ornament on mastered nodes -> Replace `'ALL DONE âœ“'` with `'ALL DONE ✓'` and replace `'â˜…'` with an SVG checkmark.
- web/src/modules/skill-tree-view.ts:565,598,604 In `renderMobileSkillDeck`, `.deck-branch-card` (`div[role="region"][tabindex="0"]`) wraps `<button class="btn-enter-dossier">` and clickable `<div role="button" tabindex="0">` badges (`.deck-perk-badge`, `.deck-workout-badge`), creating nested interactive elements and `clickable-div` semantics -> Convert the badges to native `<button type="button">` and remove `tabindex="0"` from `.deck-branch-card`.
- web/src/modules/skill-tree-view.ts:514 `.branch-summary-card` is a `<div role="button" tabindex="0">` (`clickable-div`) -> Convert to native `<button type="button">`.
- web/src/modules/skill-tree-view.ts:459 Inline `transition: all 0.2s` (`transition-all`) on `.skyrim-ring-dot`, alongside 40 `tracked-caps-label` hits (e.g. `.telemetry-label` at `web/src/assets/styles/hud-base.css:104-112`) and 25 `edge-stripe` hits across shared stylesheets -> Replace `transition: all 0.2s` with `transition: width 0.2s, background-color 0.2s`, and trim decorative tracked-caps kickers where plain labels read clearer.
- web/src/modules/skill-tree-view.ts:498 `.btn-enter-constellation` sets `min-height: 40px` and hardcodes `background: rgba(250, 204, 21, 0.14)` (warm yellow, mismatched with `--accent-gold: #a5b4fc` in dark mode) -> Use `min-height: 44px` and `var(--accent-gold-soft)`.
- web/src/modules/onboarding-checkin.ts:274,385,463 Primary CTA buttons hardcode `color: #080a0f` with `background: var(--accent-gold, #a5b4fc)` -> Use `var(--ink-inverted)` or `var(--cta-bg)`/`var(--cta-fg)`.
- web/src/assets/styles/apple-toast.css:65 and web/src/assets/styles/tour-spotlight.css:423 `.apple-toast-btn:hover` and `.tour-btn:hover` style hover without `:focus-visible` (`hover-no-focus`) -> Add `:focus-visible` rules alongside `:hover`.
- web/src/modules/skill-tree-view.ts:158-173 Suspected startup/render overhead: `NebulaCanvas` plus 6 `MotionEngine` animations (`drawSvgLines`, `staggerEntrance`, `riseIn`, `fillBars`, `breathe`, and `tweenNumber` counting `.val-progress-pct` from `0` on load) run on every `Today` render -> Remove the `0 -> pct` count-up tween on initial load and gate continuous `breathe`/`NebulaCanvas` loops on reduced-motion state.

Minor
- web/src/modules/header-hud.ts:172,204 and web/src/modules/skill-tree-view.ts:550 `sparkles` icon (`sparkle-icon`) used on the `Today` tab and `3D Core` switcher -> Swap to a domain-fitting icon if not a brand motif.
- web/src/modules/skill-tree-view.ts:593-595 `b.perks.slice(0, 5).length` displays `"5 Perks & Drills"` even when `b.perks` has more than 5 items -> Display `b.perks.length` or `"Top 5 perks"`.
- web/src/core/i18n.ts:2567 and web/src/modules/header-hud.ts:642 Generic error `"An error occurred while reading the file from disk."` (`oops-error`) -> Name the expected format (`.json` export) and recovery step.

Ask first
- web/src/main.ts:284-286 `OnboardingCheckin` opens as a centered modal (`completion-modal-overlay`) on mobile first-run -> Keep centered modal or switch to a full-screen step flow / bottom sheet?
- web/src/modules/header-hud.ts:172,204 Replacing the `sparkles` icon on the `Today` tab -> Keep as brand motif or swap?
- web/src/modules/skill-tree-view.ts:171-172 Removing the `0 -> progressPct` count-up tween on `Today` load -> Confirm immediate static percentage display.

Worth keeping
- web/index.html:7 Inline pre-paint script applies `eng_theme`, `eng_motion`, `eng_locale`, and `eng_font` before first paint to prevent theme/motion flashes.
- web/src/assets/styles/hud-base.css:1075-1082,1922-2008 Dual-layer `:focus-visible` ring, `env(safe-area-inset-bottom)` on `.hud-bottom-nav`, `48px` tab targets, and pinch-zoom preserved.
- web/src/core/progressive-guide.ts:96-112 3-tier progressive discovery (`Today` + `Me` -> `+ Words` -> `+ Skills`) protects first-time learners from 18-dossier overload.
- web/src/modules/skill-tree-view.ts:197-309 Daily workout counts real `cardStates` review timestamps from today rather than invented metrics.

Not checked
- Live rendered app, screenshots, and `dom-probe.js` measurements (actual contrast, 360px/375px overflow, 200% zoom, largest text size, light/dark visual parity, keyboard tab order): `web/node_modules` is not installed so Vite and Puppeteer could not run.
- Performance: Not profiled.
- Remaining dossier screens (`Skills`, `Words`, `Me`, and individual study dossiers): outside the first-run + `Today` scope.
