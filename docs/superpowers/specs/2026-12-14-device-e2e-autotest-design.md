# On-Device Full-View E2E Autotest Suite Design

**Date:** 2026-12-14  
**Target:** English Singularity (`app.englishsingularity/.MainActivity`, 23 active routes, 4 bottom-nav tabs, overlays/drawers)  
**Scope:** Automated interactive & edge-case verification via ADB WebView CDP on connected Android devices (with `--headless` 360×800 fallback).

## Goals
1. Replace manual on-device QA with a repeatable `npm run test:device` suite.
2. Test from a clean cold-start state (resetting app storage before run unless `--keep-data` is passed).
3. Assert real state transitions (XP, SRS progress, mastery, undo, settings persistence, back-stack LIFO, audio/TTS bridge safety) and negative/edge cases (empty submit, wrong answer, mid-flow Back, double-tap).
4. Surface logic flaws and UI/state bugs in a structured Markdown/JSON report with failure screenshots (`reports/device-e2e-report.md`) before modifying app code.

## Architecture
- `web/e2e/device/driver.cjs`: ADB WebView CDP connection (`am start`, port forward, `pm clear` / storage reset, `input keyevent 4` real Back, screenshot capture, `pageerror`/`console.error` capture, overflow & touch-target probes, and state-assertion helpers).
- `web/e2e/device/flows/01-onboarding-shell.cjs`: Cold-start onboarding, 4-tab nav (`Today`, `Skills`, `Words`, `Me`), Header HUD, Settings modal, Notes floating pill, Lexicon drawer, Back-stack LIFO.
- `web/e2e/device/flows/02-tree-singularity.cjs`: Constellation Skill Tree & Mobile Skill Deck, node selection, dossier entry, mastery/unlock state.
- `web/e2e/device/flows/03-core-skills.cjs`: `#read`, `#write` (Franklin Copywork, empty submit, smart quotes, Myers Diff), `#listen`, `#speak` (TTS/audio bridge & recording state).
- `web/e2e/device/flows/04-words-grammar.cjs`: `#vocab` (flip, SRS rating, count delta, 4s undo), `#colloc`, `#grammar`, `#tenses`.
- `web/e2e/device/flows/05-practice-drills.cjs`: `#habits`, `#blitz`, `#mediate`, `#drills`, `#escape`, `#sounds`, `#email`.
- `web/e2e/device/flows/06-analytics-cockpit-settings.cjs`: `#analytics` (no `NaN%`/`undefined`), `#cockpit` (start exam + Back exit guard), `#settings` (theme/locale persistence across reload).
- `web/e2e/device/run-device.cjs`: CLI runner (`--headless`, `--keep-data`, `--filter=<flow>`, `--port=9222`), outputs `reports/device-e2e-report.md` and `.json`.

