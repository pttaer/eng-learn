# 6 Anti-Regression Rules (Praise vs Anger, 118 Chats)

> **Evidence:** [`docs/chat-pain-points-audit.xlsx`](file:///e:/Eng/docs/chat-pain-points-audit.xlsx) — Sheet 2 (51 issues: 9 P0, 30 P1, 28 recurring) & **Sheet 4 (`So Sanh Khen vs Che`: 8 verified BAD → GOOD arcs)**.  
> **Scope:** English Singularity mobile app only (`360×800`, `375×812`, `375×667` floor; ignore `stale/ielts/`). Pairs with `canonical-spacing.md`, `mobile-first-priority.md`, and `universal-localization.md`.

Every rule captures the exact delta between turns that failed (`BAD`) and turns the user approved (`GOOD`).

---

## R1 — Evidence Before Done (QA & Real Pixels)
*Contrast `CX-01`, `CX-08` · Fixes CAT-02 (22 chat-mentions), CAT-01, CAT-04.*

- **BAD (`64d6fc9e`, `4f436827`, `5a08e74b`):** Reporting "done / 35/35 PASS" or shipping captures without opening every PNG/MP4 (popup hid all 4 screenshots; `Today` still flashed 2 scrollbars).
- **GOOD (`a86d5ede`, `3d4221b6`, `03a43b2b`, `d77cbcb3`):** Checking concrete invariants (`0` collisions / `1.958` clips, Python↔TS hash parity), opening every capture, self-fixing what looks wrong, and aligning on 3–4 numbered decisions before building only what was approved.
- **Rule:** Clear onboarding/tour/discovery popups before capturing base screens. Open every screenshot/MP4 with `read_file` and discard popup-blocked or blank shots. Test top → mid → bottom scroll, **Dark & Light**, **EN & VI**, **`360px` & `375×667`**, and real taps/swipes/back/dialogs (including sub-skills). Report raw `X/Y` pass/fail; never say "done" while a failure remains.
- **Gate:** `tsc --noEmit` + `verify-i18n.cjs` + `npm run build` + `audit-360-overflow.cjs` + visually inspected screenshots/video of the changed flow.

## R2 — 360px Surface Clarity, Equal Grids & ≤4 Actions
*Contrast `CX-02`, `CX-03`, `CX-04`, `CX-05` · Fixes CAT-05 (33), CAT-01 (18), CAT-09 (13).*

- **BAD (`0f5fbc01`, `4f436827`, `f76ddff8`):** Stacked borders inside borders (`double outline`); squashed `105px` cards with a `180px` dead void just to brag "zero-scroll"; full-width `"VÀO ĐỌC →"` buttons repeated on every card; tabs sized to text length so active `Pillars` bloated past `Word`/`Quiz`.
- **GOOD (`0f5fbc01`, `4f436827`, `f76ddff8`):** One surface (`#12141a`) with **solid zero-stroke raised active pills** (`#242c3f`) on a hairline track; proportional grid fill (`1fr 1fr 0.85fr`, cards `~162–190px`); whole-card tap + **borderless `44×44px` corner chevron** with 1–2 word taglines; **`repeat(N, 1fr)` / `flex: 1 1 0; min-width: 0;`** so peer tabs never shift width.
- **Rule:** Set `width: 100%; max-width: 100%; min-width: 0;` on embedded flex-column hosts. Keep icon+label buttons inline (`inline-flex; align-items: center; white-space: nowrap`). Use **one primary accent — Indigo** (`#a5b4fc` Dark / `#5b5bd6` Light across `--accent-*` in `variables.css`) plus semantic status colors only, `--radius-btn: 10px` (circles `50%` exempt), and global `-webkit-tap-highlight-color: transparent`. Skip nested borders, thick divider bars, `✦`/`★`, raw `//` headers, and monospace on buttons. Large `ENGLISH SINGULARITY` header sits on **`Today` only**; sub-views use `.ios-back-bar` with the title beside `<`. Cap each view at **≤4 distinct action controls + 1 primary CTA** (repeating content grids/choices exempt); keep level pickers in `Settings`/`Me` and hints behind `?`.
- **Gate:** `scrollWidth === clientWidth` at `360px` & `375×667` (EN & VI); equal tab widths; ≤4 actions at Tier 1 & Tier 3; dark/light contrast intact.

## R3 — Back-Stack, Reset & True In-Place Updates
*Contrast `CX-07` · Fixes CAT-03 (12), CAT-06.*

- **BAD (`2abbbf8b`, `5a08e74b`, `97bc2f5b`):** Wrapping full `this.render()` in `withPreservedScroll()` still flickered; Back from `Today → sub-view` jumped to `Skills`/`Words` even while Tier 1 locked them; Zen Mode trapped mobile touch users.
- **GOOD (`5a847c3b`, `96bb846e`):** True **in-place DOM patching** (`updateSkyrimConstellation()` keeps `NebulaCanvas`, banner, and `scrollTop` untouched) and removing redundant wrappers (`spring-physics.ts` → `animejs`) instead of layering patches.
- **Rule:** Register every sub-view, modal, sheet, and full-screen/Zen mode on `web/src/core/back-stack.ts` with a visible touch Back/Close button. Route Back to the **actual caller** and stay tier-aware via `web/src/core/router.ts` (Tier 1 falls back to `Today`). Reset transient state on view exit; for in-place controls (Star Map `<`/`>`/dots, segmented tabs, toggles), patch only the changing DOM nodes — treat `withPreservedScroll()` (`web/src/core/preserve-scroll.ts`) as a fallback, not a replacement. Confirm before exiting an active test/quiz; selection popups mark `✓` and wait for explicit `Next`/`Done`.
- **Gate:** `Today → sub-view → Back → Today`, Tier 1 fallback, zero flicker/jump on in-place taps, exit confirm, and multi-tap selection re-pick.

## R4 — One Scroller, Pinned Popup & Safe Touch
*Contrast `CX-03` · Fixes CAT-06 (14), CAT-05.*

- **Rule:** Give each content view **one** vertical scroll container (no phantom double scrollbars on load). Keep native momentum + `attachElasticScroll()` (`web/src/core/gesture-kit.ts`) active, with right-side padding so scrollbars never touch cards or edges. Fit compact views proportionally without squashing heights for "zero-scroll."
- **Unified modal shell:** apply `--modal-backdrop-filter: blur(12px)`, entrance animation, scrollable body, and a **pinned bottom action footer**. Reserve `.apple-bottom-close-btn` (`width: 100%`) strictly for bottom footers — never header `✕` buttons.
- **Gesture safety:** swiping over an open toast/popup dismisses/blocks it rather than switching tabs underneath. Keep horizontal tab-swipe from firing during vertical scroll on `Me`/`Skills`. Expose an ON/OFF toggle for persistent floating overlays (`Notes`) inside both the overlay and `Settings`.
- **Gate:** `Today` & modals at `360×800` / `375×667` show 1 scrollbar, visible footer actions without scrolling, and blocked swipe-through over open toasts.

## R5 — Regression Guard, Native Audio & Zero Zombie
*Contrast `CX-07` · Fixes CAT-04 (10), CAT-07 (5), CAT-09, CAT-10.*

- **Protect ambient invariants:** when editing shell, background CSS, scroll, or router files, verify slow-drifting `NebulaCanvas` (`web/src/core/perspective-canvas.ts`), `attachElasticScroll()` (`web/src/core/gesture-kit.ts`), `back-stack.ts`, and idle-paused RAF/animations survive.
- **Clean deletions completely:** when removing/archiving a feature, grep and remove dead callers, links, notifications, settings rows, i18n keys, and stale screenshots in the same commit (no leftover `ielts.html` or 5-tab shots). Keep only current target-phone screenshot sets.
- **Android audio pipeline:** Android WebView `window.speechSynthesis` is silent. Play **pre-rendered Kokoro Opus clips** (`web/src/core/kokoro-audio-manifest.ts`, `web/public/audio/`) first, falling back to high-quality native Android TTS bridge voices. Rebuild APKs via `node web/scripts/build-apk.cjs --force` and run `node web/scripts/verify-android-tts-bridge.cjs` for any native audio/bridge edit.
- **Gate:** grep shows 0 dangling refs after removals; `build-apk.cjs --force` + `verify-android-tts-bridge.cjs` pass for native edits; ambient starfield + elastic scroll verified live.

## R6 — Everyday Learner Copy & Bilingual Data
*Contrast `CX-06` · Fixes CAT-08 (11), CAT-01.*

- **BAD (`65063f61`, `db31e9e8`, `884d116e`):** Dev/military/calque strings like `[THÓI QUEN // LỘ TRÌNH ĐỘNG HỌC]`, `STAGE 1 OF 5 · QUESTION 1 OF 3 (TOTAL 1/15)`, `SRS Due`, `NOVICE INITIATE`, `LÀM CHỦ TIẾNG ANH`, or Habits exercises stuck in Vietnamese when locale is EN.
- **GOOD (`884d116e`, `fa5d5a46`, `a409082d`):** Warm, concise pairs: `Due Today / Cần ôn hôm nay`, `Smart Review / Ôn thông minh`, `Browse All / Tra cứu`, `First Steps / Khởi đầu`, `Short timed speaking rounds / Luyện nói theo vòng ngắn`, friendly `tớ - cậu` / `bạn` tone.
- **Rule:** Keep **`ENGLISH SINGULARITY`**, `SRS`, `IPA`, `CEFR` untranslated. Match VI button/tab/pill length to EN slots on `360px`. Localize **exercise payloads, hints, notifications, and widget strings** into both EN & VI (`web/src/core/i18n-en.ts`, `i18n-vi.ts`, and module data), since `verify-i18n.cjs` alone does not catch single-language exercise data.
- **Gate:** `node web/scripts/verify-i18n.cjs` passes **and** EN + VI screen check confirms everyday wording, untouched brand name, balanced widths, and bilingual exercise data.
