Dr. Unslopovich's diagnosis
Verdict: Five single-task screens scroll needlessly on a 375x812 phone because each one stacks a back bar, a redundant dossier banner, multiple filter rows, and 100px of extra bottom padding inside an already-bounded mount.
Stack: Plain HTML + CSS + TypeScript + Vite (`animejs`) — Android APK, iOS WebView/PWA (360x800, 375x812)
Reviewed: Singularity routes (`#me`, `#sounds`, `#colloc`, `#listen`, `#tenses`, `#escape`, `#grammar`, `#write`, `#tree`) on running build in headless Chrome at 375x812 (dark mode, VI locale)
Score: 17/24 Outpatient  Task path 3 · Truth 4 · Native fit 3 · States ~3 · Access ~3 · Specificity 1
Performance: Not profiled.

Critical
- web/src/assets/styles/ux-c.css:52 `#workspace-mount` reserves `calc(var(--safe-bottom-dock, 84px) + 16px)` = `100px` bottom padding inside a flex container whose `clientHeight` is already `744px` above `.hud-bottom-nav`, pushing compact views into vertical scroll -> reduce bottom padding to `16px` (or `env(safe-area-inset-bottom)` + `16px`) when the bottom nav is outside the scroll flow.
- `#tenses` (`tenses-dossier.ts` / `dossiers.css`): at 375x812, `scrollHeight` is `1223px` vs `744px` (`+479px`) because of the segment switcher + redundant `12 THÌ ĐỘNG TỪ` banner + mode toggle + tense filter strip + telemetry bar above the card, pushing all A/B/C/D answer choices off-screen -> collapse the redundant dossier banner on mobile drill mode and tighten vertical gaps so the question + all 4 choices fit in `<=744px`.

Noticeable
- `#colloc` (`scrollH: 987/744`, `content: 815px`): redundant `CỤM TỪ TỰ NHIÊN / LUYỆN NHỚ SRS` banner + 2-button mode toggle + chip filter row + tall card padding cut off the bottom of the flashcard CTA ("Lật xem đáp án") -> hide/collapse the redundant banner on mobile and tighten card padding so the flashcard fits without scrolling.
- `#sounds` (`scrollH: 955/744`, `content: 783px`): only `39px` over `744px` (excluding the `100px` bottom padding) due to redundant `BÀI TẬP THỰC HÀNH / PHÁT ÂM & GIỌNG ĐỌC` header and 2-line instruction text -> drop the redundant header below `.ios-back-bar` and tighten grid gaps (preserving 44px touch targets) so all 44 IPA cells fit in 1 screen.
- `#listen` (`scrollH: 1026/744`, `content: 854px`): redundant `LUYỆN NGHE • LUYỆN NGHE • CHÉP CHÍNH TẢ` banner + duplicate tracked-caps label above `[Nghe tự nhiên] [Nghe điền từ]` push the submit/flip button below the fold -> remove duplicate header/label and compact card spacing to fit `<=744px`.
- `#escape` (`scrollH: 1174/744`, `content: 1002px`): redundant `BÀI TẬP THỰC HÀNH` header + a tall 3-button intro card (`65%` of viewport) push the actual Step 1 exercise off-screen -> turn the 3-step selector into a compact horizontal segmented pill bar and drop the redundant prose/banner.

Minor
- `emoji-icon` (231 hits in `detect.js`, e.g. 🎯 🧩 ⚡ in `#escape`) and `tracked-caps-label` (27 hits) across dossier headers -> replace decorative emojis with Lucide/SVG icons from `utils/icons.ts` and drop redundant tracked-caps eyebrows where `.ios-back-bar` already names the screen.

Waived
- `glass-everywhere` (`--modal-backdrop-blur: 12px`) kept because of intentional HUD modal/bottom-nav separation, recorded in `.unslop-anything/chart.md`.

Worth keeping
- `#skills`, `#words`, `#vocab`, `#blitz`, `#mediate` already fit within `744px` with zero scroll.
- Dark/light Celestial HUD palette, Vendored `Inter` & `JetBrains Mono`, 4-tab mobile IA, and 44px touch targets.

Not checked
- Performance / frame timing (not profiled).
- Light mode, 200% text scaling, and `375x667` / `360x800` screenshots (only `375x812` dark VI inspected in this pass).
