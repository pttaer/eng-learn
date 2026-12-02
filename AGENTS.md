# English Singularity & Academic IELTS - Workspace Guidelines

> **Authority:** Native Antigravity agent configuration and operational invariants.  
> **Strategic Product Priority:** [`.agents/rules/mobile-first-priority.md`](file:///e:/Eng/.agents/rules/mobile-first-priority.md) — **Mobile-First is our primary focus (phone & Android companion come before desktop).**  
> **Canonical Design Spec:** [`docs/TYPOGRAPHY_SPACING_RULES.md`](file:///e:/Eng/docs/TYPOGRAPHY_SPACING_RULES.md)  
> **Agent Layout Rule:** [`.agents/rules/canonical-spacing.md`](file:///e:/Eng/.agents/rules/canonical-spacing.md)  
> **Agent Localization Rule:** [`.agents/rules/universal-localization.md`](file:///e:/Eng/.agents/rules/universal-localization.md)

---

## 1. UI/UX Design System Invariants

1. **The Gold Standard Exemplar:** IELTS Academic Writing View ([`Mobile/1.0.0/37-mobile-ielts-writing.png`](file:///e:/Eng/Mobile/1.0.0/37-mobile-ielts-writing.png) / [`web/src/ielts/views/writing.ts`](file:///e:/Eng/web/src/ielts/views/writing.ts)) defines the canonical layout rhythm:
   - Screen Inset: single source of truth `--pad-screen-left: 12px;` and `--pad-screen-right: 12px;` (`24px` at `width > 768px`) in `variables.css`.
   - Card Surface: `padding: 16px`, `border-radius: 12px` (`--radius-lg`) or `16px` (`--radius-squircle-md`), `border: 1px solid var(--border-hairline)`, internal vertical gap `8px`.
   - Buttons: `padding: 8px 18px`, `border-radius: 10px` (or `--radius-btn` / `--radius-squircle-sm`), stacked with `8px`–`12px` gap. Tap floor ≥ 44px on touch devices. All buttons share the exact same radius token `--radius-btn: 10px` regardless of button width.
   - Layout Skeleton: Toolbars span the 1040px max workspace; cards and nav bars share one centered 760px column.
2. **Mobile-First & Breakpoints:** Base styles written for mobile. Exactly **one breakpoint boundary at 768px** (`max-width: 768px` for mobile, `(width > 768px)` for desktop). No arbitrary 600, 640, 800, 820, 840, or 900px queries.
3. **Mobile Safe Dock Clearance:** Views under fixed bottom navigation (both Main App `.hud-bottom-nav` 60px and IELTS Suite `.ie-bottom-nav` 64px, `--z-bottom-nav: 400`) keep `--safe-bottom-dock: 84px` + `env(safe-area-inset-bottom)` on `#workspace-mount` / `.ie-main` at ≤768px.
4. **Touch Floor & Input Zoom Prevention:**
   - Every interactive element on mobile has `min-height: var(--touch-target-min, 44px); min-width: var(--touch-target-min, 44px)`.
   - Form inputs, selects, and textareas use `font-size: max(16px, var(--font-body))` on mobile to prevent iOS Safari auto-zoom on focus.
5. **Apple-Calm Dynamics & Acoustic Haptics:**
   - Squircle tokens: `--radius-squircle-sm: 10px`, `--radius-squircle-md: 16px`, `--radius-squircle-lg: 24px`, `--radius-pill: 9999px`.
   - Native Web Audio haptics via `AcousticHaptics`: `tap()`, `flip()`, `chime()`, `nudge()`.
   - Universal 4-second Undo toast via `UndoManager` with hotkey `Z` (auto-suppressed when editing inputs).
6. **Defensive Input Normalisation:** Sanitize smart quotes (`’‘` -> `'`, `“”` -> `"`) and strip trailing punctuation in exercise engines so autocorrect never causes false negatives.
7. **Strict Prohibitions:**
   - No vertical stacking of horizontal tabs on mobile (use horizontal scroll).
   - No crushed tables (use horizontal scroll, `min-width: 600px; white-space: nowrap !important;`).
   - No fixed-height nested scroll boxes for content lists on mobile.
   - Never use `contain: size` on content slots.
   - Kickers: 11px floor (`--font-kicker`), 0.08em tracking, uppercase. Zero 9px/10px literals.
   - No double outlines / concentric borders (never place a bordered card or container directly inside another bordered card/surface; use surface tone shift or elevation instead of nested strokes).
   - No decorative diamond stars (`✦`) or black filled stars (`★`) on titles or kickers. Only clean text or 5-pointed white star (`☆`) when semantically necessary.
   - No redundant bottom action buttons in mobile grid tiles (use Card-as-Button with unbordered `44×44px` top-right arrow affordance).
8. **Canonical Z-Index, Contrast & Skeleton Shimmer:**
   - Layer stacking MUST bind to canonical scale tokens (`--z-sunk` through `--z-cursor`). No arbitrary `9999` or `10000` literals.
   - Status indicators pair semantic colors with WCAG 2.2 AAA contrast tokens (`--ink-good`, `--ink-on-good`, etc.).
   - Asynchronous loading states use `.skeleton-box` / `.skeleton-shimmer` with `--shimmer-base` and `--shimmer-highlight`.
9. **Card-as-Button Grid & Hero Balancing Invariants ([`docs/TYPOGRAPHY_SPACING_RULES.md`](file:///e:/Eng/docs/TYPOGRAPHY_SPACING_RULES.md) §12):**
   - **Card-as-Button:** The entire tile is clickable (`cursor: pointer`), indicated by an unbordered, backgroundless `44×44px` top-right arrow (`border: none; background: transparent;`). Never squeeze full-width buttons into tile bottoms.
   - **Hero vs. Grid Balance:** Distribute vertical budget proportionally. Summary heroes (e.g. Roadmap banner ~125px) absorb height so grid cards below remain compact (~170px) with balanced whitespace (~40px), eliminating cavernous voids.
   - **Defensive Multi-Row Telemetry:** Separate telemetry on narrow screens (Row 1: Kicker + Rank; Row 2: Metric + Count; Row 3: Progress track) to prevent text overlap. Clamp variable-length task text with `max-width`.
   - **Zero-Scroll vs. Adaptive Vertical Minimum Invariant:**
     - Every single-fit view (Constellation Tree/Deck, Star Map, Living Canvas, Speed Blitz, Flashcard / Atomic Card, Mediation Workbench, Placement Quiz) has a content-preferred minimum vertical size.
     - **Resolution Short / Content Overflow:** If the viewport vertical resolution is too small to fit the UI's preferred minimum vertical size, the view **MUST** enable vertical scrolling (`overflow-y: auto !important; scrollbar-width: thin; -webkit-overflow-scrolling: touch;`) with safe dock clearance `calc(var(--safe-bottom-dock, 84px) + env(safe-area-inset-bottom, 0px) + 16px)`. When scrolled to the bottom, the lowest card or action button must clear the fixed bottom navigation dock by ≥16px. Never crush cards with `min-height: 0` or clip content behind `#app`'s overflow.
     - **Resolution Sufficient / Single-Fit:** If the viewport height comfortably fits the UI's preferred vertical size, the view fits without scrolling, and the leftover bottom space serves as valid, clean breathing room.
     - **Strict Flexbox Hierarchy:** Never set `height: auto !important; min-height: 100% !important;` on `#workspace-mount`. `#workspace-mount` must retain `flex: 1 1 auto; min-height: 0; height: 100%; max-height: 100%; overflow-y: auto;` so it remains strictly bound to `#app`'s visible flex container. Inner views (`.skill-tree-view`, `.skill-tree-shell`) declare `height: auto; min-height: min-content;`.
   - **iPhone 6 (375×667px) Resilience Test:** Every view must remain fully flexible and functional down to 375×667px with zero horizontal overflow, no clipped cards, and smooth vertical scrolling when content exceeds viewport height.
10. **Badge & Pill Anti-Wrap Invariant:**
    - Inline badges, CEFR level chips, or category pills (`.skill-badge-pill`, `.hud-badge`, `.hud-pill`) strictly declare `white-space: nowrap; flex-shrink: 0; border: none;` using Apple-calm subtle background shifts (`var(--accent-gold-soft)`, etc.) to eliminate concentric double borders inside cards and prevent multi-line word breaks inside pills.
11. **Defensive Assessment Telemetry (No `undefined` / `NaN%`):**
    - All scorecard and exam receipt engines must defensively calculate finite numerical defaults from `rawScore` when detailed sub-scores or passage breakdowns are omitted. Never expose raw `undefined` or `NaN%` in UI receipts.
12. **Modal Language & Action Button Consistency:**
    - Maintain 100% language consistency across modal cards (e.g. `Close Score Report` for Cambridge tests, `Đóng báo cáo kết quả` for Vietnamese; never a lone `Đóng` in an English report); primary actions must declare clean semantic styling without disruptive programmatic focus rings.
13. **Universal Button Border-Radius Invariant (`--radius-btn: 10px`):**
    - Every single interactive button across the application (short chips like `B2`, medium action buttons, full-width CTAs like `Flip Reveal`, `Evaluate Reconstruction`, and `Apply Profile`) must share the exact same radius token: `border-radius: var(--radius-btn, 10px);`. Button width or length does not dictate radius. Circle icon buttons (`border-radius: 50%`) are the only exception.
14. **Focus-Ring & Outline Clearance Invariant:**
    - Coaxial dual-layer focus rings (`outline: 2px solid var(--focus-ring-inner); outline-offset: 2px; box-shadow: 0 0 0 2px var(--focus-ring-outer);`) must never collide with adjacent UI elements. Vertical button stacks enforce `gap: 12px !important;` (`.action-stack`, `.modal-actions`, etc.) to guarantee ≥8px negative space buffer around the outline. Action clusters maintain `margin-top: 18px`–`22px` from preceding text descenders or cards. Horizontal action strips with text hints (e.g. `.quiz-footer-strip`) collapse to `column-reverse` with 44px touch floor on narrow screens (≤768px).
15. **Button Icon Padding & Spacing Invariant (Symmetrical Centering & Anti-Lopsided Layout):**
    - Every button containing an icon MUST declare inline-flex with vertical and horizontal centering (`display: inline-flex !important; align-items: center !important; justify-content: center !important; gap: 8px !important;`). Never use ad-hoc `margin-left` or `margin-right` on text spans; `gap` controls icon-to-text distance cleanly. Padding must be symmetrically balanced (`padding: 10px 16px` or `8px 18px`), keeping icon distance from the left edge equal to text distance from the right edge. Icons must declare `flex-shrink: 0; display: block;` to lock onto the vertical center axis of font descenders without baseline sag. Step/roadmap rows must use structured flex cards (`align-items: center; justify-content: space-between;`) with `flex-shrink: 0; align-self: center !important;` on action buttons, preventing buttons from wrapping onto arbitrary second lines. Multi-button modals must preserve 100% language consistency across action and dismiss buttons.
16. **File Explorer Folder Tabs & Uniform Grid Distribution Invariant:**
    - Tab headers across multi-tab widgets/cards MUST declare an exact uniform grid distribution (`display: grid; grid-template-columns: repeat(N, 1fr); width: 100%; gap: 4px;` in CSS or `layout_width="0dp"` with equal `layout_weight="1"` in Android XML). Every single tab slot is mathematically identical (e.g. 25.0% width for 4 tabs), preventing active tab pills from stretching unevenly across states.
    - Each tab declares File Explorer index tab shoulders (`border-radius: 8px 8px 0 0`). The active tab shares the exact same elevated background tone (`#182030`) as the folder body below, featuring a top accent indicator (`box-shadow: inset 0 2.5px 0 0 var(--accent, #a5b4fc);`) and seamless zero-divider base (`border-bottom: 1px solid var(--folder-surface)` / `margin-bottom: -1px; z-index: 3`). Inactive tabs remain recessed behind (`#11151f`, muted `#64748b`). Tab labels pair 1 emoji/icon with 1 concise noun (`📖 Word`, `🧠 Quiz`, `🎯 Quests`, `⚡ Pillars`).
17. **Universal Popup & Modal Backdrop Blur Invariant (`--modal-backdrop` & `--modal-backdrop-blur: 12px`):**
    - Every modal, popup, dialog, action sheet, and guided tour overlay across the application MUST feature a unified frosted glass backdrop with Apple-calm blur (`background: var(--modal-backdrop, rgba(5, 7, 13, 0.78)) !important; backdrop-filter: blur(12px) !important; -webkit-backdrop-filter: blur(12px) !important;`).
    - Eliminates visual clutter, sharp background bleed-through, and text collisions behind active popups.
    - All floating toast notifications (`#notification-toast-container`, `.apple-toast`, etc.) and floating widgets (`.floating-note-bubble`) are automatically suppressed (`display: none !important;`) whenever any modal or tour popup is active.
18. **Canonical Scrollbar Gutter & Floating Inset Invariant:**
    - The scrollbar MUST NEVER touch adjacent UI elements (cards, buttons, sliders, text, or container borders) and MUST maintain comfortable floating spacing from the right edge of the screen.
    - Universal tokens declare `--scrollbar-size: 8px;` with `::-webkit-scrollbar-track { background: transparent; margin: 4px 0; }` and `::-webkit-scrollbar-thumb { background-color: var(--scrollbar-thumb); border-radius: var(--radius-full, 9999px); border: 2px solid transparent; background-clip: padding-box; }`, creating an inherent 2px transparent floating cushion around the thumb.
    - Page-level scroll containers (`#workspace-mount`) span 100% viewport width while content is safely inset by `--pad-screen-left` (12px) and `--pad-screen-right` (12px), guaranteeing ≥6px negative space between the nearest card/UI border and the scrollbar, and 2px clearance from the right screen boundary. Modals (`.completion-receipt-card`, etc.) enforce ≥16px horizontal padding so internal interactive controls never collide with the scroll track.
19. **Universal Localization & Immediate i18n Invariant:**
    - LOCALIZATION RULE: Every new or changed user-facing string MUST be localized immediately in all supported locales in the same change. No hardcoded UI text. A task is not done until the localization check passes.
    - Localization is a strict mandatory requirement across the entire application suite ([`.agents/rules/universal-localization.md`](file:///e:/Eng/.agents/rules/universal-localization.md)).
    - Every single new UI text element (labels, buttons, headings, subtitles, placeholders, tooltips, `title`, `aria-label`, alert dialogs, modal receipts, telemetry descriptors, confirmation prompts, and error/status messages) MUST be localized immediately upon introduction via `t('key')` or `data-i18n*` attributes in `web/src/core/i18n.ts`. Zero hardcoded literal strings in UI views.
    - Strict Symmetrical Dictionary Parity: every key added to `EN_DICTIONARY` must simultaneously be added to `VI_DICTIONARY` with high-quality Vietnamese translation (and vice versa), maintaining 100% mathematical key count equality and identical parameter tokens (`{param}`). Verify via `node web/scripts/verify-i18n.cjs`.
20. **Canonical Learning View Typography Scale Invariant:**
    - All learning views (Flashcards/AtomicCard, Vocabulary Dossier, Reading Dossier, Tenses & Grammar Gauntlet, Drills, IELTS Reading, Writing, Vocab) strictly bind to the 7-tier cognitive readability tokens:
      - Stimulus target word: `--font-learn-stimulus` (`clamp(20px, 3.8vw, 24px)`), line-height `1.25`, weight `700`.
      - Focus prompt/question: `--font-learn-prompt` (`clamp(17px, 2.4vw, 20px)`), line-height `1.5`, weight `600`.
      - Reading prose/passages: `--font-learn-prose` (`clamp(15.5px, 1.8vw, 16.5px)`), line-height `1.72`, max-width `68ch`.
      - Semantic definition: `--font-learn-def` (`15px`), line-height `1.6`, weight `400`.
      - Vietnamese translation: `--font-learn-vn` (`15px`), line-height `1.6`, weight `600` (diacritic-safe).
      - Context exemplar: `--font-learn-example` (`14.5px`), line-height `1.6`, italic.
      - Scaffolding & IPA: `--font-learn-scaffold` (`13px`), monospace or sans.

---

## 2. Specification-to-Code Fidelity Mandate

- Never quote or document design tokens from memory or speculative design plans.
- Always cross-reference exact names and values in [`web/src/assets/styles/variables.css`](file:///e:/Eng/web/src/assets/styles/variables.css) (`--shadow-tactile`, `--border-hairline`, `--pad-modal`, etc.) and implementation TypeScript engines.
- When updating [`docs/TYPOGRAPHY_SPACING_RULES.md`](file:///e:/Eng/docs/TYPOGRAPHY_SPACING_RULES.md), update [`.agents/rules/canonical-spacing.md`](file:///e:/Eng/.agents/rules/canonical-spacing.md), [`CLAUDE.md`](file:///e:/Eng/CLAUDE.md), and [`AGENTS.md`](file:///e:/Eng/AGENTS.md) in lockstep sync.
- When adding or modifying UI strings, always update [`web/src/core/i18n.ts`](file:///e:/Eng/web/src/core/i18n.ts) and verify parity using `node web/scripts/verify-i18n.cjs`.

---

## 3. IELTS App Architectural Rules

- IELTS is an isolated suite (`web/ielts.html`, `web/src/ielts/`), Academic only.
- Audio listening uses browser SpeechSynthesis text-to-speech only.
- All scoring is 100% computed locally offline. Zero external API calls, zero LLM dependencies.
- Every question must carry an explanatory `why` with the exact passage evidence line.

