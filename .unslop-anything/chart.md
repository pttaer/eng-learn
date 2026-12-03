# unslop-anything Project Chart

- **Product:** English Singularity & IELTS Academic 7.0 — offline-first English mastery and IELTS exam prep app.
- **Platforms:** Android APK (WebView) + iOS (WebView / PWA). Desktop web browsers and Electron desktop are **not** supported targets.
- **Stack:** TypeScript + Vite (`web/src/`) bundled into offline phone/WebView assets (`build-phone.cjs`, `build-apk.cjs`), CSS custom properties (`web/src/assets/styles/variables.css`).
- **Top tasks:**
  1. `#tree` (Today): Start/continue daily workout or jump into a skill branch.
  2. `#vocab`: Flip & rate spaced-repetition flashcards (`Again` / `Good`).
  3. `#skills` / `#words`: Pick a short skill drill or lexicon review.
  4. `ielts.html#home`: Launch today's guided IELTS workout or open a mock/skill suite.
- **Brand & visual identity:** Celestial HUD — Deep Space Obsidian (`#080a0f`) dark default + Warm Crisp Paper light mode, indigo-lavender (`#a5b4fc`) & amber (`#fbbf24` / `#f59e0b` for IELTS CTA) accents, `--font-sans` + `--font-mono` (vendored offline).
- **Accepted / Waived:**
  - `tracked-caps-label`: `--font-kicker` (`11px`, `0.08em` uppercase mono) is an intentional design-system token for telemetry kickers.
  - `glass-everywhere`: `--modal-backdrop-blur: 12px` is required by `canonical-spacing.md` for modal/tour overlays.
  - `glow-shadow`: Subtle luminous focus/star-map glows on `#tree` constellation nodes belong to the Celestial HUD identity.
  - `emoji-icon`: Notification catalog and study tips intentionally use concise status/context emojis.
