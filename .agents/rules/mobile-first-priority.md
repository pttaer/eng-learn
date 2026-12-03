# Rule: Mobile-Only Product & Engineering Priority (Android + iOS)

> **STRATEGIC PRODUCT DIRECTIVE — MANDATORY FOR ALL AGENTS AND SESSIONS**  
> **Operational Sync:** [`AGENTS.md`](file:///e:/Eng/AGENTS.md), [`CLAUDE.md`](file:///e:/Eng/CLAUDE.md), [`UX_DECISIONS.md`](file:///e:/Eng/UX_DECISIONS.md) (`ADR-011`).

**English Singularity ships exclusively as a Mobile App (Android APK + iOS WebView/PWA).** Desktop web browsers, Electron desktop, and the archived IELTS suite ([`stale/ielts/`](file:///e:/Eng/stale/ielts/)) are **dropped / out of scope** and are not supported targets.

---

## 1. Core Principles

1. **Android & iOS Phone Shells Are the Only Target:**
   - Design, architect, and optimize every screen for **360×800 / 375×812 portrait viewports** (resilient down to **375×667** iPhone SE/6) inside the offline Android WebView APK ([`MainActivity.java`](file:///e:/Eng/web/android/src/app/englishsingularity/MainActivity.java)) and iOS WebView/PWA.
   - Respect both Android system bars and iOS safe areas (`viewport-fit=cover`, `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`).
2. **4-Tab iOS Information Architecture & Thumb-Zone Ergonomics:**
   - Preserve the 4 direct bottom tabs (`Today`, `Skills`, `Words`, `Profile`) with Inset Grouped Hubs -> Push Detail (`.ios-back-bar`).
   - Keep primary CTAs, segmented controls, and navigation actions within thumb reach with a strict **44×44px** minimum touch target and `--safe-bottom-dock` clearance.
3. **Mobile Cognitive Budget (Progressive Discovery):**
   - Phone viewports amplify clutter. Follow the GMTK progressive discovery model ([`progressive-guide.ts`](file:///e:/Eng/web/src/core/progressive-guide.ts)): reveal complexity across user tiers, prioritize Play-Before-Lecture warm-ups over upfront modals, and keep contextual guidance concise (1–2 lines).
4. **Native Android & iOS Companion Parity:**
   - When adding or revising core Singularity routes, levels, streaks, or progression flows, evaluate the offline Android Home Screen Widget ([`SingularityWidgetProvider.java`](file:///e:/Eng/web/android/src/app/englishsingularity/SingularityWidgetProvider.java), [`widget-bridge.ts`](file:///e:/Eng/web/src/core/widget-bridge.ts)) and Android notification hooks ([`NotificationHelper.java`](file:///e:/Eng/web/android/src/app/englishsingularity/NotificationHelper.java)).
   - Rebuild the APK with `build-apk.cjs --force` whenever Android Java/XML assets or native bridges are modified.

---

## 2. Mandatory Mobile Verification Workflow

1. Write CSS directly for mobile (`≤ 768px` / `360px`–`430px` phone widths). Do not add desktop-only (`1280px`/`1920px`) layout workarounds.
2. Always run `node scripts/audit-360-overflow.cjs` and `npm run test:mobile`, and visually inspect phone screenshots (`375×812` / `360×800`) before sign-off.
