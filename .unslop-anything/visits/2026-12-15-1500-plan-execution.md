Dr. Unslopovich's follow-up
Verdict: Drill screens now fit one 375x812 screen; emoji and sparkle chrome are gone; touch devices no longer get desktop hover effects or glow halos.
Reviewed: `#tenses #colloc #listen #sounds #escape #today #me #mediate` on built app, headless Chrome 375x812 + 375x667, dark, EN. Detector re-run on `web/src`.

Fixed
- Double/triple `--safe-bottom-dock` padding on nested `.dossier-workspace` + `min-height: 100%` caused needless scroll (`dossiers.css`, `ux-c.css`). 375x812: all five drill routes fit.
- emoji-icon 278 -> 6 (kept media glyphs ▶ ⏸ ⏹ ↕ ↩); sparkle-icon UI uses -> 0 (Today tab now `calendar`).
- hover-only 94 -> 6: 123 `:hover` rules wrapped in `@media (hover: hover)` (detector still counts hover-scale inside the guard).
- glow-shadow 58 -> 24: pure `0 0 Npx` glow layers removed; constellation `.node-mastered` glow kept (brand).
- Notification titles: "SRS Review Due" / "Bảo vệ chuỗi học (N Days)" prefixes -> plain EN/VI; buzzwords and narrated sim labels rewritten.

Still open
- 375x667: `#tenses` (+88px), `#sounds` (+69px), `#escape` (+83px) still scroll.
- `.mediation-dossier-shell` bottom ~30px under the nav (pre-existing).
- template-punctuation 51, tracked-caps-label 40, edge-stripe 24, animate-layout 20.
- `cognitive-scaffolding-mode.ts` `getModeMeta()` is unused (dead code with emoji).

Not checked
- Light mode, 200% text, real device, VI locale screenshots.
