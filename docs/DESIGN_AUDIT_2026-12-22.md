# Design Audit — English Singularity (Mobile, 376×812)

**Source:** [app-flow-human-dark-en.mp4](file:///e:/Eng/web/recordings/2026-12-22T07-13-20-human-dark-en/app-flow-human-dark-en.mp4) (`376×812`, dark mode default + light mode peek, EN, 68.7s, 10/10 automated checks PASS, 0 console errors)  
**Skill:** `/unslop-anything` (`treat`)  
**Goal:** Prettier, easier to scan, more breathable ("thoáng hơn"), and friendlier for new users ("thân thiện với new user hơn").

---

## Dr. Unslopovich's Diagnosis

- **Verdict:** Every screen is legible and overflow-free, yet the starfield dust behind text, dense box-in-box nesting, screaming light-mode indigo toggles, and intimidating SRS/linguistics jargon make a friendly learning app feel like a dark cockpit manual.
- **Stack:** Vanilla TypeScript + CSS (Vite, offline Android APK / iOS WebView shell, 4-tab mobile navigation: `Today`, `Skills`, `Words`, `Me`).
- **Reviewed:** `Today` (List + Star Map + Node drawer), `Skills` + `Writing` (Read/Rewrite/Compare), `Cambridge Drills`, `Sounds & Accents` (IPA + World Englishes), `Words / Collocations` (SRS + Lexicon search), `60-Second Blitz`, `Profile / Me` + `Settings` (Dark & Light) + `Progress / Badges`.
- **Score:** **15/24 — Admitted**  
  `Task path 3 · Truth 3 · Native fit 2 · States 3 · Access 3 · Specificity 1`
- **Performance:** Not profiled in this pass. Static note: full-screen animated particle canvas (`particle-canvas.ts`) renders behind scrollable text views on every screen.

---

## Design Flaws Found in the Test Video

### Critical / High-Impact (Readability & New-User Friendliness)

1. **Starfield / Particle dust behind text on every screen** (`00:00–01:02`)
   - **What happens:** Bright floating dots/stars sit directly behind small prose, reading passages, IPA instructions, collocation cards, and settings lists.
   - **Why it hurts:** Creates visual static behind body copy, weakens foreground/background contrast, and makes the app feel cluttered instead of calm and airy.
   - **Fix:** Soften the starfield significantly on content screens (or reduce opacity/visibility outside the Star Map / 3D Core hero), keeping dark surfaces clean obsidian `#080a0f` / `#111622`.

2. **Light-mode active toggle buttons scream in solid indigo** (`Settings`, `00:56`)
   - **What happens:** In Light Mode, `Full Mode (All Tabs & Tools): ON` and `Floating Quick Note: ON` render as solid `#43479b` indigo slabs with white text, visually overpowering the screen and looking identical to primary CTAs (`Start today's workout →`).
   - **Why it hurts:** Users cannot instantly distinguish a *preference toggle* from a *primary action button*, and the page feels loud and heavy.
   - **Fix:** Give active toggle states a soft tinted surface + crisp accent border/indicator (or compact pill switch) instead of solid CTA fill.

3. **Too much stacked chrome before real content**
   - **`Today` (`00:00`):** Top bar (`Singularity` + `≡`), `ROADMAP / TODAY: 0% / Level: B2` header, `WORKOUT • B2 / 3 LEFT` box with 3 checklist items + full-width button, 3-way segmented tabs (`List view` | `Star Map` | `3D Core`), and a `Practice by skill` card below. Four stacked layers compete above the fold.
   - **`Words / Collocations` (`00:42`):** Segmented tabs (`Active SRS Drill` | `Full Lexicon`), match count (`13 / 1,315 matches`), `Filter: All Categories` dropdown, search box, AND `ARCHIVE · 13 ENTRIES · 1 - 13 / 13` eat ~55% of the viewport—leaving less than 2 dictionary entries visible.
   - **`Writing` (`00:16–00:24`):** Top back bar + step bar + inner prompt card + bottom `PROMPT 1 / 5` + `Prev Prompt / Next Prompt` footer bar + bottom tab bar = triple stacked chrome on a 812px phone!

4. **Heavy card-inside-card nesting (`nested-cards`) & harsh borders**
   - **`Writing → Compare` (`00:22–00:24`):** Outer card → step card → original/user diff boxes → semantic evaluation card → 3 mini metric boxes (`Concept Recall`, `Sentence Complexity`, `Collocation Bonus`) → 4 rating buttons. Too many 1px white-alpha borders competing for attention.
   - **`Settings` (`00:54–00:56`):** 6 stacked full-width bordered buttons inside an `Appearance` accordion box feels like a desktop control panel crammed into a phone.
   - **Fix:** Flatten inner borders using tonal surface shifts (`--bg-surface` vs `--bg-sunk` / subtle dividers) and generous vertical breathing room instead of box-in-box outlines.

### Noticeable (New-User Confusion & Jargon)

5. **Intimidating / technical jargon without plain-English cues**
   - On `Today` (`00:00–00:04`): `3D Core`, `Clausal Mastery`, `Core Action Verb Hubs`, `0/10 Collocations`, `Inversion Rule`, `Speaking Take`. Notice `Level: B2` and `WORKOUT • B2` repeat the level right next to each other.
   - On `Skills` (`00:10`): `4-3-2 timed fluency rounds`, `Mediation`, `Escape Path`, `Cambridge Drills` aren't immediately obvious to a brand-new Vietnamese or global English learner.
   - On `Words` (`00:40–00:42`): `Active SRS Drill`, `SRS Due`, `Full Lexicon (1,315)`, `ARCHIVE · 13 ENTRIES` sound like database labels.
   - On `Sounds & Accents` (`00:32`): `TARGET F1: 280Hz  TARGET F2: 2250Hz` exposes acoustics lab numbers right above a beginner Vietnamese pronunciation tip.
   - On `Profile / Progress` (`01:00`): `NOVICE INITIATE` and `NEXT RANK PROGRESS` feel slightly stiff/RPG-heavy while `0%`, `0 XP`, `0-day streak` greet a brand-new learner with zeros everywhere.

6. **Excessive all-caps micro-labels (`tracked-caps-label`)**
   - Examples seen in video: `ROADMAP`, `TODAY: 0%`, `WORKOUT • B2`, `3 LEFT`, `SENTENCE STRUCTURE`, `COLLOC • EVERYDAY`, `ARCHIVE · 13 ENTRIES`, `STEP 2 · REWRITE FROM MEMORY`, `REGISTER: Professional Correspondence`, `TARGET F1`, `NOVICE INITIATE`.
   - When everything shouts in uppercase bold, nothing guides the eye.

7. **Clipped / awkward right-edge peek on `Profile` quick tools (`00:50–00:52`)**
   - The horizontal strip shows `Skill Analytics`, `30-Day Habit Log`, and abruptly slices `Exam P... / Statio...` at the right viewport edge with no fade hint or tighter card width.

8. **Writing screen cramped text spacing & dropdown polish (`Drills`, `00:28`)**
   - In `Drills` (`00:28`), the `Choose...` native `<select>` dropdowns sit tightly against the question prompts and the bottom `Check answers` bar feels close to the bottom dock.
   - In `Writing` (`00:16`), reading long paragraphs inside a dark bordered card right beneath the scrolling top bar feels slightly cramped horizontally.

### Minor

9. **Unclear interactivity on `Today` checklist rows (`00:00`)**
   - `0/10 Collocations`, `Inversion Rule`, `Speaking Take` display hollow circles that look like checkboxes, without a chevron or subtle tap affordance showing you can jump right into each task.
10. **Duplicate / competing visual accents**
    - Almost every button, icon tile, active tab, pill, and progress bar shares the same single lavender-indigo hue (`#a5b4fc` / `#43479b`), flattening visual priority between *actions*, *navigation*, and *status*.

---

## Worth Keeping (Strengths from the Video)

- **Zero horizontal overflow** across all 10 recorded steps at `376×812`.
- **Zero console/page errors** and crisp navigation back/forward transitions.
- **`60-Second Blitz` (`00:46–00:48`)** is clean, focused, spacious, and immediately intuitive — use it as the visual benchmark for how calm the rest of the app should feel!
- **Bilingual pronunciation tip** (`Sounds & Accents`, `00:32`) and **Collocations dual EN/VI layout** (`00:42`) are genuinely valuable for learners.

---

## Applied Fixes

### Pass 1 (Visual Calm & Hierarchy)
- **`web/src/assets/styles/variables.css`**: Changed Light Mode `--btn-active-bg` / `--btn-active-fg` / `--btn-active-border` from solid `#4f46e5` slabs to calm tinted surface `rgba(79, 70, 229, 0.10)` with crisp `#3730a3` text and subtle border.
- **`web/src/assets/styles/hud-base.css`**: Lowered `#nebula-bg-canvas` dark-mode opacity to `0.22` to eliminate distracting star dust behind text; refined `.ios-quick-rail` right-edge fade mask (`82%`) and `.ios-rail-tile` sizing (`130px`, `min-height: 84px`).
- **`web/src/assets/styles/ux-c.css`**: Increased breathing room in `.workout-panel` (`gap: 14px`), raised checklist row text from `12.5px` → `14px` with pill count badge (`border-radius: 9999px`), left-aligned `.settings-dossier .hud-btn` with taller padding.

### Pass 2 (New-User Friendly Copy & Flattened Nested Borders)
- **`web/src/core/i18n.ts`** (100% EN/VI parity preserved):
  - `SRS Due` → `Due Today` / `Cần ôn hôm nay`
  - `Active SRS Drill` → `Smart Review` / `Ôn thông minh`
  - `Full Lexicon ({total})` → `Browse All ({total})` / `Tra cứu ({total})`
  - `NOVICE INITIATE` → `First Steps` / `Khởi đầu`
  - `4-3-2 timed fluency rounds` → `Short timed speaking rounds` / `Luyện nói theo vòng ngắn`
  - `Inversion, Fronting & Clausal Mastery` → `Inversion, emphasis & clause patterns` / `Đảo ngữ, nhấn mạnh & cấu trúc câu`
- **`web/src/assets/styles/drills.css`**: Softened `.biomechanic-card` padding/radius, removed harsh nested border on `.biomechanic-tip`, bumped tip readability to `13px`, and muted acoustic `TARGET F1/F2` readout so learners focus on the Vietnamese pronunciation tip first.
- **`web/src/assets/styles/hud-base.css`**: Removed redundant outer border on `.settings-card-surface` inside Settings accordions and tightened kicker letter-spacing.

### Pass 3 (App-Wide De-Shouting & 26+ Humanized EN/VI Copy Pairs)
- **`web/src/core/i18n.ts` (100% EN/VI parity):** Replaced robotic/database/cockpit labels across navigation, settings, dictionary, writing, collocations, analytics, sounds, and hubs:
  - `Cockpit` → `Mock Tests` (`Thi thử`), `Tactical Cockpit` → `Exam Focus` (`Tập trung luyện thi`)
  - `Cognitive Mode` → `Study Mode` (`Chế độ học`), `Skill Radar Diagnostic` → `Quick Skill Check` (`Kiểm tra nhanh kỹ năng`)
  - `SRS Deck` → `Review Deck` (`Bộ thẻ ôn tập`), `Bookmark to SRS Deck` → `Save for Review` (`Lưu để ôn tập`), `In SRS Deck` → `Saved` (`Đã lưu`)
  - `ARCHIVE · {total} ENTRIES` → `{total} phrases` (`{total} cụm từ`), `SRS STATUS` → `Review Status` (`Tiến độ ôn tập`)
  - `UNIVERSAL LEXICON` → `Dictionary` (`Từ điển`), `Greco-Latin Root / Etymology` → `Word Root & Origin` (`Gốc từ & Nguồn gốc`)
  - `REGISTER:` → `Tone:` (`Giọng văn:`), `PRONUNCIATION GUIDE` → `How to say it` (`Cách phát âm`)
  - `WORKOUT` → `Today's Plan` (`Hôm nay`), `FOR YOU TODAY` → `For you today` (`Dành cho bạn hôm nay`)
  - `CEFR Mastery Trajectory` → `Progress Over Time` (`Tiến độ theo thời gian`)
  - `Mediation` → `Rephrase & Summarize` (`Tóm tắt & Diễn giải`)
  - `Lexicon & grammar` → `Words & grammar`, `Syntax drills & 12 tenses` → `Rules, examples & 12 tenses`
  - `4-pass articles & 60s skimming` → `Guided reading & quick skimming`
  - `Sentence rewriting & instant diff` → `Rewrite sentences & see changes`
  - `Dictation loops with speed control` → `Listen & type at your own pace`
  - `6-skill balance & recovery drills` → `See your strongest & weakest skills`
- **`web/src/assets/styles/hud-base.css` & `ux-c.css`**:
  - Switched `.hud-kicker, .telemetry-label`, `.settings-group-kicker`, `.btn-sound-toggle`, `.workout-banner-stats>.telemetry-label`, and `.workout-panel-header .telemetry-label` from harsh ALL-CAPS monospace (`0.08em`) to calm sentence-case sans (`12px–13px`, `0.01em`).
  - Expanded `.workout-banner.tree-command-panel` padding (`16px`), gap (`14px`), and corner radius (`16px`) for a softer, airier `Today` card.
- **`web/src/modules/ios-hubs.ts`**: Aligned fallback strings (`Preferences`, `Words & grammar`, `Rules, examples & 12 tenses`, `See your strongest & weakest skills`) with `i18n.ts`.

## Remaining Optional Follow-Ups
- Record a fresh `376×812` human walkthrough video (`app-flow-human-dark-en.mp4`) and light-mode sweep to visually confirm before/after deltas side by side.
- Consider collapsing `Words / Collocations` filter bar behind a single compact filter button on first load so more entries appear above the fold.

