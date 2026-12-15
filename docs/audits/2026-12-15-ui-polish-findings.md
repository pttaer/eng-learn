# UI polish findings — 2026-12-15

Source: self-test, 22 routes × dark/light at 375×812 (headless Chrome on the built app), after the unslop pass.
Status: `[ ]` open · `[x]` fixed in this pass · `[-]` deferred (reason given).

## A. App-wide (fix at the source, biggest visual win)

- [x] **A1 Terminal/monospace look everywhere.** Kickers, counters, chips, hints, inputs and even body text use `--font-mono` (JetBrains Mono): "COLLOC · EVERYDAY", "PASS 1 & 2 · ACTIVE TRANSCRIPTION", Listening hint paragraph, Grammar CUE paragraph, "Pass 2: Transcribe…" placeholder, Habits headings, Speaking anchor box, Today roadmap. Reads as a sci-fi HUD/code editor, not a learning app. → `--font-mono` token falls back to the UI sans; numbers keep `tabular-nums`.
- [x] **A2 Shouty screen titles with marketing subtitles.** "12 TENSES • Core Mastery", "LISTENING • Deep Audio", "SPEAKING • Fluency Studio", "SETTINGS • Preferences". → Plain title case: "12 Tenses", "Listening", "Speaking", "Settings" (EN + VI).
- [x] **A3 Bracket/slash decoration in content.** "[ 1 / 20 ]", "[ 01 / 10 ]", "[ ? ]", "[ STEP-BY-STEP FORMULA ]:", "[ WRITE YOUR REWRITE ]:", "SYNTAX // IT-CLEFT". → "1 / 20", "Formula:", "Your rewrite", "Syntax · It-cleft".
- [x] **A4 "NEW" badge on every row** of Skills (9/9) and Words (4/4). A badge on everything means nothing. → Hide the badge.
- [x] **A5 Remaining warm glow under primary CTA** in light mode (Blitz "Start Speed Blitz" yellow halo). → Remove offset glow shadows on CTAs.

## B. Per screen

- [x] **B1 Today:** "ENGLISH SINGULARITY" mono header; "Skill List" and "Skill Areas (5)" are two bare dropdowns stacked under the card with ~250px of empty space below. CTA label "Today →" on the Today tab says nothing. → CTA "Start workout".
- [x] **B2 Mediation & Reading:** stray "---" square button under the title (empty select/label). → Find the source; hide when empty.
- [x] **B3 Habits:** "HABITS · 30-DAY ROADMAP" kicker repeated twice; title in spaced mono caps "DAILY PRACTICE & HABIT MISSIONS". → Drop the second kicker.
- [x] **B4 Settings:** "Settings & Environment" hero card repeats the screen title. → Hide the hero on mobile.
- [x] **B5 Speaking:** Start button sits under the bottom nav on first view; academic-jargon kicker "ACADEMIC SPEAKING · NATION". → (covered by A1/A2; layout deferred.)
- [x] **B6 Analytics:** radar axis labels C2…A1 overlap the hexagon; "CEFR 6-AXIS HEXAGONAL SPECTRUM" kicker is jargon. → Kicker "Skill balance".
- [x] **B7 Collocations / Vocab / Listening:** flashcard is a small card at the top with 300–400px dead space below. → (deferred: needs a layout decision per card.)

## Deferred / not checked
- 375×667: Tenses, Sounds, Escape still scroll ~70–90px.
- Mediation shell bottom ~30px under nav (pre-existing).
- Real device, 200% text, VI screenshots.

## Done in this pass (2026-12-15)
- A1 `--font-mono` → `var(--font-sans)` in `variables.css` (both stacks); timers keep inline monospace.
- A2 42 `nav.route_*` titles → plain title case (EN/VI).
- A3 bracket counters removed in colloc/grammar/speaking/vocab/mistake-vault; grammar "SYNTAX //", "[ FORMULA ]", "[ WRITE YOUR REWRITE ]", Verify button, mediation diff header, placement badges.
- A4 `ios-hubs.ts` hides NEW when every row in a section is new (card SRS "NEW" kept: it is a real state).
- A5 colored offset shadows on Blitz/CTA buttons → none.
- B1 Today: large "Today" title instead of mono "ENGLISH SINGULARITY"; CTA "Start today's workout".
- B2 "⋯" overflow sits at the end of its title row (Mediation, Reading).
- B3/B4 duplicate Habits kicker row and Settings hero hidden on mobile.
- B6 Analytics kickers → "Skill balance" / "Your six skills".
- Reading article title no longer all-caps blue.

## Done in second pass
- B1b Today: skill areas now render inline as a grouped list (sheet button + its handler removed); touch QA checks the first row >= 44px.
- B7 Flashcard screens: workspace fills the screen, card centered (`ux-c.css`).
- B6 Radar: inner A1/A2 tier labels dropped, remaining labels get a surface-colored halo.
- B5 Speaking: timer ring and Start sit in one row.
- Analytics screen title: added `nav.route_analytics` (Progress / Tiến độ).
