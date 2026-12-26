# Manual Gesture Testing Checklist (Real Device: iPhone / Safari & Android WebView)

> Status: **Not yet manually tested on physical device** — verify each item on a real iPhone (Safari) before release.

- [ ] **speak (Hold-to-speak):** Press and hold `▶ Start` to record, release to finish & score; verify iOS Safari does NOT show text selection, loupe, or copy/callout menu.
- [ ] **speak (Mic permissions):** Test first-time mic permission prompt and denied-mic state; confirm no frozen timer or unhandled error.
- [ ] **settings (Pickers):** Scroll the page starting on the Level and daily time rows; the page scrolls and neither value changes. Tap a row to open its sheet, then press Back; only the sheet closes.
- [ ] **read (Pass swipe vs Tap word):** Swipe horizontally across the passage to switch between Pass 1–4 with dot indicator; tap a highlighted word to hear pronunciation and long-press (450ms) to open the vocabulary drawer without triggering a swipe.
- [ ] **tenses (Auto-advance):** Select the correct MCQ answer and confirm it auto-advances after ~950ms; select a wrong answer and confirm it stays so you can read the explanation.
- [ ] **write & mediate (Checking):** Type, then pause for a few seconds; nothing is checked until you tap the check button.
- [ ] **VoiceOver / Accessibility:** Enable VoiceOver on iOS Safari and verify all `⋯` fallback buttons and sheet items announce clear `aria-label` descriptions.
