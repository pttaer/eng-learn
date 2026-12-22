Dr. Unslopovich's diagnosis
Verdict: The app reports 50% lesson mastery for a user with 0 XP, hides bright star particles straight behind transparent mobile text rows, and truncates six subtitles mid-word across its 4-tab hubs.
Stack: Plain HTML + CSS + TypeScript + Vite (`animejs`) · Android APK, iOS WebView/PWA (`360×800`, `375×812`)
Reviewed: `Today`, `Skills`, `Words`, `Profile` (`Me`) — top tasks: daily workout & switching into skill/lexicon practice — from live headless Chrome screenshots (`375×812` dark & light, Beat 1 locked + Tier 3 unlocked) plus `360×800` overflow checks and `detect.js` scan (122 files, 62 hits).
Score: 14/24 Admitted  Task path 2 · Truth 1 · Native fit 3 · States 2 · Access 3 · Specificity 3
Performance: Not profiled. Static lead: `dist/assets/index-djHcxLiG.js` is `2,657.50 kB` (single main bundle), which risks slow cold-start parsing on mid-range Android WebView; `collocations.json` and `lexicon-dictionary.json` are statically imported in entry-adjacent modules despite dynamic imports.

Critical
- `web/src/modules/constellation-engine.ts:94-100` Fresh user with `0 XP`, `0-day streak`, and `0` reviews sees `TARGET: 50% (24/48 lessons)`, `Reading 50% · 4/8`, `Writing 50% · 4/8`, `Listening 40% · 2/5`, `Speaking 50% · 4/8` because mastery is derived from the default `B2` CEFR level instead of completed lessons -> Compute lesson counts and percentages solely from real completed activity/reviews; show `0%` / `New` until the user completes lessons (or label clearly as `Target level: B2` separately from completion).
- `web/src/modules/ios-hubs.ts:310-325` / `web/src/modules/ios-hubs.ts:480-496` On Beat 1 (fresh user before packs unlock), `#skills` and `#words` render nearly empty screens over stars while the bottom nav leaves `Today` highlighted -> Either render a clear locked/unlock-hint state explaining how to unlock, or redirect deep links to `Today` when a pack is locked.

Noticeable
- `web/src/assets/styles/hud-base.css:3950-3954` Mobile `@media (max-width: 768px)` overrides `.ios-grouped-list` to `background: transparent`, so in dark mode bright white/yellow dots from `#nebula-bg-canvas` bleed directly behind and through row text (`Writing`, `Listening`, `Reading`, `Settings & Data Management`, `PREFERENCES`) -> Give mobile lists a solid or high-opacity surface (`var(--bg-surface)` / `rgba(17,22,34,0.92)`), or dim/suppress `#nebula-bg-canvas` stars behind scrolled text hubs.
- `web/src/modules/ios-hubs.ts` & `web/src/core/i18n.ts:2754,5879` Six subtitles truncate awkwardly mid-phrase with `...` at `375px` (`4-pass articles, 60s skimming &...`, `Guided sentence rewriting & line-by-...`, `Active dictation loops with speed...`, `Summarize messages, tables & polit...`, `Spot literal VN-English habits & natural...`, `Level, audio, reminders & JSON...` which also leaks `JSON` jargon) -> Rewrite each EN/VI subtitle to 3–6 crisp words that fit cleanly on 1 line with zero ellipsis.
- `web/src/modules/ios-hubs.ts` (`Skills`, `Profile`) & `web/src/modules/skill-tree-view.ts` `Today` and `Skills` duplicate the same 5 rows (`Reading`, `Writing`, `Listening`, `Speaking`, `Mediation` with `B2 >`) with inconsistent chrome (`Today`: title `Singularity` + `≡`; `Skills`: `0d` + `?` + `≡`; `Words`/`Profile`: `0d` + `≡`) -> Unify header chrome across all 4 tabs and give `Today` (daily plan/next step) a clearly different job from `Skills` (full practice directory).
- `web/src/modules/ios-hubs.ts` (`MeHubView` quick rail) `Skill Analytics & SERL` exposes unexplained acronym `SERL`; `Exam Pra[ctice] Station` clips mid-word at the right edge of `375px` -> Replace `SERL` with plain words (e.g., `Skill Analytics`), and adjust rail tile width/padding/copy so the next card peeks clearly without chopping mid-word.
- Detector & visual tells: `28` `tracked-caps-label` hits (`ROADMAP`, `SKILL AREAS`, `CORE SKILLS`, `PRACTICE LABS`, `PREFERENCES`), `19` `glow-shadow` hits, uniform tinted `icon-tile` squares on every row in `Skills` (tones barely distinguishable in dark mode), `4` `emoji-icon` flag headers in `web/src/modules/world-englishes-panel.ts:155-158` -> Convert section kickers to sentence case, reduce unused glow shadows, and either differentiate icon tints or drop uniform boxed icons where they add visual noise.

Minor
- `web/src/modules/skill-tree-view.ts` Unlocked `List view ▾` pill sits alone on the left above `SKILL AREAS` with no paired control -> Align cleanly right or integrate into the section header row.
- `web/src/modules/ios-hubs.ts` Bottom nav uses label `Profile` while code/chart/AGENTS call it `Me` -> Pick one label consistently.
- `web/src/modules/audio-synthesizer.ts:31,897` & `web/src/core/semantic-paraphrase-evaluator.ts:49` False-positive detector hits (`sparkle` sound effect name and paraphrase synonym word list, not UI sparkle icons or marketing copy).

Ask first
- `Today` vs `Skills` structure: Keep `Reading/Writing/Listening/Speaking/Mediation` in both tabs, or keep `Today` focused strictly on the 1 daily workout + continue card and move the 5 skill rows exclusively to `Skills`? (Changes what returning users see on `Today`.)
- Starfield background in dark mode: Keep the animated `#nebula-bg-canvas` visible behind lists (with solid card backing), or reserve the starfield strictly for the constellation map & onboarding and use a calm solid `#080a0f` canvas on text hubs?

Waived
- `glass-everywhere` (modal/bottom-nav `--modal-backdrop-blur: 12px`) kept as recorded in `.unslop-anything/chart.md`.

Worth keeping
- Zero horizontal overflow (`scrollWidth === clientWidth`) across all 4 tabs at both `375×812` and `360×800`.
- Zero touch targets under `44×44px` and zero inputs under `16px` font-size on the 4 captured root tabs.
- Light theme contrast and clean spacing on `Today` and `Profile` look noticeably calmer than dark mode once data/truncation are fixed.

Not checked
- Live device runtime profiling (scroll FPS, cold start, memory on Android WebView).
- Unlocked `#words` screenshot (route capture fell back to `Today` in the quick second pass; Beat 1 `#words` was captured and inspected).
- Deep child routes (`#drills` already treated 2026-12-15, `#read`, `#write`, `#listen`, `#speak`, `#vocab`, `#colloc`, `#grammar`, `#settings`, `#analytics`, `#cockpit`) and Vietnamese (`vi`) screenshots / largest OS font scaling.
- `Skills` `?` help popup interaction state.
