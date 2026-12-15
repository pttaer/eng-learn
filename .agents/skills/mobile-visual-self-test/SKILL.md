---
name: mobile-visual-self-test
description: >-
  Run a visual self-test and self-fix loop on English Singularity mobile UI routes
  using headless Chrome + puppeteer-core at 375x812 and 360x800 (dark & light),
  inspecting screenshots before and after edits, then running the full verification
  gate and optional Android APK install. Use whenever modifying UI, CSS, or layout.
---

# Mobile Visual Self-Test & Self-Fix

Never judge mobile UI fixes from code or build exit codes alone. Render the target
route in headless Chrome, inspect the screenshots, fix what looks broken, and
re-verify.

## 1. Baseline & After Screenshot Loop (`puppeteer-core`)
1. Ensure a fresh production bundle exists (`npm run build:fast` in `web/`).
2. Start `vite preview --port 4173 --strictPort` (if port `4173` is not already listening).
3. Launch `C:\Program Files\Google\Chrome\Application\chrome.exe` via `puppeteer-core` with:
   - Viewports: `375×812` (DPR 2, `isMobile: true, hasTouch: true`) and `360×800`.
   - `page.evaluateOnNewDocument(...)` seeding `eng_onboarding_completed = 'true'`, `eng_notifications_enabled = 'false'`, and `STARK_ENG_STATE` (`placementDone: true`, `soundMuted: true`) so routes open directly without onboarding blockers.
4. Navigate to the target hash route (e.g. `http://localhost:4173/#drills`), interact through the core states (list, active runner, checked/feedback), and capture screenshots in both:
   - Dark theme (default)
   - Light theme (`document.documentElement.setAttribute('data-theme', 'light')`)
5. Check `document.documentElement.scrollWidth === document.documentElement.clientWidth` at both `375px` and `360px`.
6. Inspect every screenshot with `read_file` to catch transparent surfaces, cramped button padding, uneven wrapping, misaligned headers, or contrast issues.

## 2. Fix & Re-Verify Gate
After applying fixes in `web/src/`:
1. Run `npx tsc --noEmit` in `web/`.
2. Run `node scripts/verify-i18n.cjs` in `web/` (100% EN/VI key parity).
3. Run `npm run build:fast` in `web/`.
4. Run `node scripts/verify-mobile-touch-qa.cjs` in `web/`.
5. Re-capture and visually inspect the after screenshots with `read_file`.

## 3. Android Device Deploy (when requested or testing on device)
1. Check connected device: `adb devices`.
2. Rebuild APK: `node scripts/build-apk.cjs --force` in `web/`.
3. Install: `adb -s <serial> install -r release/android/English-Singularity-debug.apk`.
