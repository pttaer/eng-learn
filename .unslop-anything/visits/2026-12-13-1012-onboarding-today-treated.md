Dr. Unslopovich's diagnosis
Verdict: Critical touch-target, modal focus-trap, semantic button, and UTF-8 mojibake defects on first-run and Today are fixed; runtime visual/browser verification remains pending `npm install`.
Stack: Plain HTML + CSS + TypeScript + Vite (`animejs`), targeting Android APK and iOS WebView/PWA (`360×800` / `375×812`).
Reviewed: First-run path (`OnboardingCheckin`) and main returning screen (`Today` / `SkillTreeView` + `HeaderHUD` mobile shell) — code-only review after Light treatment.
Score: 21/24 Discharged  Task path 4 · Truth 4 · Native fit ~3 · States ~3 · Access ~4 · Specificity 3
Performance: Not profiled. Initial `0 -> progressPct` count-up tween removed; `NebulaCanvas` and `MotionEngine` mount animations gated on reduced-motion state.

Changed by screen
- First-run (`web/src/modules/onboarding-checkin.ts`): Added Tab/Shift+Tab focus trap, initial focus placement inside the dialog, focus restoration on `static close()`, and `var(--ink-inverted, #080a0f)` on primary CTA buttons.
- Today (`web/src/modules/skill-tree-view.ts`, `web/src/assets/styles/hud-base.css`): Expanded `.skyrim-ring-dot` to a `44×44` hit area with `::after` visual dot (removed inline `transition: all 0.2s`); fixed `ALL DONE âœ“` and `â˜…` mojibake; bumped `.btn-enter-constellation` to `min-height: 44px` with `var(--accent-gold-soft)`; converted `.branch-summary-card`, `.deck-perk-badge`, and `.deck-workout-badge` from `div[role="button"]` to `<button type="button">` and removed nested `tabindex="0"`/`role="region"` from `.deck-branch-card`; fixed `b.perks.length` label; gated mount animations on reduced-motion and removed `0 -> progressPct` count-up tween.
- Shared controls (`web/src/assets/styles/apple-toast.css`, `web/src/assets/styles/tour-spotlight.css`, `web/src/core/i18n.ts`, `web/src/modules/header-hud.ts`): Added `:focus-visible` rules alongside `:hover` on toast/tour buttons; replaced generic file-read error copy in EN/VI.

Rewritten
- web/src/core/i18n.ts:2567 "An error occurred while reading the file from disk." -> "Could not read that backup file. Check that it is a valid .json export and try again." (oops-error)
- web/src/core/i18n.ts:5327 "Đã xảy ra lỗi khi đọc tệp từ thiết bị." -> "Không thể đọc tệp sao lưu này. Hãy kiểm tra xem đây có phải tệp .json hợp lệ và thử lại." (oops-error)
- web/src/modules/header-hud.ts:642 "An error occurred while reading the file from disk." -> "Could not read that backup file. Check that it is a valid .json export and try again." (oops-error)
- web/src/modules/skill-tree-view.ts:351 "ALL DONE âœ“" -> "ALL DONE ✓" (mojibake)

Waived
- `glass-everywhere` (`--modal-backdrop-blur: 12px`) kept for intentional HUD modal/bottom-nav separation, recorded in `.unslop-anything/chart.md`.

Not checked
- `tsc --noEmit`, `npm run build`, live screenshots, `dom-probe.js`, and fresh-context visual review: `web/node_modules` is not installed.
- Performance: Not profiled.

Task path 3 -> 4
Truth 4 -> 4
Native fit ~2 -> ~3
States ~2 -> ~3
Access ~2 -> ~4
Specificity 3 -> 3
