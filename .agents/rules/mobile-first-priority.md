# Rule: Mobile-First Product & Engineering Priority

> **STRATEGIC PRODUCT DIRECTIVE — MANDATORY FOR ALL AGENTS AND SESSIONS**  
> **Operational Sync:** [`AGENTS.md`](file:///e:/Eng/AGENTS.md), [`CLAUDE.md`](file:///e:/Eng/CLAUDE.md), [`UX_DECISIONS.md`](file:///e:/Eng/UX_DECISIONS.md) (`ADR-011`).

**English Singularity is a Mobile-First application.** Desktop (`width > 768px`) is a responsive expansion of the mobile experience—never the primary target or driver of layout, navigation, or feature scope.

---

## 1. Core Principles

1. **Phone & Android Shell Come First:**
   - Design, architect, and optimize every screen primarily for **360×800 / 375×812 portrait viewports** (resilient down to **375×667** iPhone 6/SE) inside mobile browsers and the offline Android WebView container ([`MainActivity.java`](file:///e:/Eng/web/android/src/app/englishsingularity/MainActivity.java)).
   - Desktop (`> 768px`) adapts cleanly from the mobile baseline within the 760px/1040px centered workspace columns.
2. **4-Tab iOS Information Architecture & Thumb-Zone Ergonomics:**
   - Preserve the 4 direct bottom tabs (`Today`, `Skills`, `Words`, `Me`) with Inset Grouped Hubs -> Push Detail (`.ios-back-bar`) instead of flat desktop menus, floating compasses, multi-tier modal drawers, or dense sidebars.
   - Keep primary CTAs, segmented controls, and navigation actions within thumb reach with a strict **44×44px** minimum touch target and `--safe-bottom-dock` clearance.
3. **Mobile Cognitive Budget (Progressive Discovery):**
   - Phone viewports amplify clutter. Follow the GMTK progressive discovery model ([`progressive-guide.ts`](file:///e:/Eng/web/src/core/progressive-guide.ts)): reveal complexity across user tiers, prioritize Play-Before-Lecture warm-ups over upfront modals, and keep contextual guidance concise (1–2 lines or subtle Before/After examples).
4. **Native Android Companion Parity:**
   - When adding or revising core Singularity routes, levels, streaks, or progression flows, evaluate the offline Android Home Screen Widget ([`SingularityWidgetProvider.java`](file:///e:/Eng/web/android/src/app/englishsingularity/SingularityWidgetProvider.java), [`widget-bridge.ts`](file:///e:/Eng/web/src/core/widget-bridge.ts)) and Android notification hooks ([`NotificationHelper.java`](file:///e:/Eng/web/android/src/app/englishsingularity/NotificationHelper.java)) as first-class mobile surfaces—not afterthoughts.
   - Rebuild the APK with `build-apk.cjs --force` whenever Android Java/XML assets or native bridges are modified.

---

## 2. Mandatory Mobile-First Verification Workflow

1. Write CSS base styles for mobile (`≤ 768px` baseline, single `@media (width > 768px)` enhancement boundary).
2. Always run mobile touch & layout checks (`npm run test:mobile`) and visually inspect phone screenshots (`375×812` / `360×800`) before sign-off.
3. Never accept a layout that works on 1440px desktop while squeezing, clipping, horizontally overflowing, or burying mobile controls beneath `.hud-bottom-nav` / `.ie-bottom-nav`.
