# On-Device Full-View E2E Report

- **Mode:** `android-device` (`192.168.1.31:5555`)
- **Timestamp:** 2026-12-14T09:09:14.737Z
- **Duration:** 172772ms
- **Result:** 36/36 passed (0 failed)

## All Checks Passed

## All Checks (36)

| ID | Flow | Name | Status | Severity | Duration |
| --- | --- | --- | --- | --- | --- |
| F01-01 | 01-onboarding-shell | Cold-start onboarding & empty-name guard | PASS | logic-flaw | 4335ms |
| F01-02 | 01-onboarding-shell | 4-Tab bottom nav & progressive unlock check | PASS | logic-flaw | 4450ms |
| F01-03 | 01-onboarding-shell | Floating Note popup open, write, save & minimize | PASS | ui-bug | 2464ms |
| F01-04 | 01-onboarding-shell | Real Android Back-stack LIFO navigation | PASS | logic-flaw | 5413ms |
| F01-05 | 01-onboarding-shell | Header HUD Level & Progression modals open/close on Back | PASS | ui-bug | 2872ms |
| F01-06 | 01-onboarding-shell | Commute Audio controls & Quick Skill Check full quiz completion | PASS | logic-flaw | 13319ms |
| F01-07 | 01-onboarding-shell | Skills Help popup & Dossier Quick Guide popup open/close | PASS | ui-bug | 2520ms |
| F01-08 | 01-onboarding-shell | Input font-size >= 16px & modal layering across key views | PASS | ui-bug | 5286ms |
| F02-01 | 02-tree-singularity | Today/Skill Tree render, CTA touch target & dossier launch | PASS | logic-flaw | 4064ms |
| F02-02 | 02-tree-singularity | Singularity canvas view render & zero overflow | PASS | ui-bug | 2215ms |
| F02-03 | 02-tree-singularity | Skill Tree deck toggle, node interaction & XP telemetry | PASS | logic-flaw | 2508ms |
| F03-01 | 03-core-skills | Reading dossier split-tab, vocab drawer & Back isolation | PASS | logic-flaw | 7352ms |
| F03-02 | 03-core-skills | Writing Copywork empty-submit guard, smart quotes & Myers Diff | PASS | logic-flaw | 3366ms |
| F03-03 | 03-core-skills | Listening dossier mode switch, audio trigger, speed & reset | PASS | logic-flaw | 2693ms |
| F03-04 | 03-core-skills | Speaking dossier mode tabs, navigation & coach toggle | PASS | logic-flaw | 3259ms |
| F03-05 | 03-core-skills | Reading controls & Writing Copywork reset/persistence | PASS | logic-flaw | 2139ms |
| F03-06 | 03-core-skills | Android TTS bridge & audio playback stability | PASS | runtime-error | 3232ms |
| F04-01 | 04-words-grammar | Vocabulary atomic card flip, SRS rating & Lexicon drawer | PASS | logic-flaw | 4138ms |
| F04-02 | 04-words-grammar | Collocations search, speak, drill mode & UI health | PASS | logic-flaw | 2117ms |
| F04-03 | 04-words-grammar | Grammar transform input, flip & UI health | PASS | logic-flaw | 1768ms |
| F04-04 | 04-words-grammar | 12 Tenses gauntlet choice, codex toggle & zero overflow | PASS | logic-flaw | 2373ms |
| F04-05 | 04-words-grammar | Collocations empty search & Grammar special-char boundary | PASS | logic-flaw | 4222ms |
| F05-01 | 05-practice-drills | Habits mission log render & interaction | PASS | logic-flaw | 1589ms |
| F05-02 | 05-practice-drills | Blitz dossier start, answer & exit guard | PASS | logic-flaw | 3214ms |
| F05-03 | 05-practice-drills | Mediation empty-submit guard, exemplar & evaluation | PASS | logic-flaw | 2731ms |
| F05-04 | 05-practice-drills | Drills empty-check guard, pick option, check & back | PASS | logic-flaw | 2586ms |
| F05-05 | 05-practice-drills | Escape Path, Sounds & Email Builder deep interactions & UI health | PASS | ui-bug | 4851ms |
| F05-06 | 05-practice-drills | Blitz/Drills Back exit cleanup & no stuck overlays | PASS | logic-flaw | 4440ms |
| F06-01 | 06-analytics-cockpit-settings | Analytics telemetry (no NaN/undefined) & SERL drill | PASS | logic-flaw | 2065ms |
| F06-02 | 06-analytics-cockpit-settings | Exam Cockpit full test: answer, Back guard, submit & score | PASS | logic-flaw | 5307ms |
| F06-03 | 06-analytics-cockpit-settings | Settings CEFR/theme/locale update & reload persistence | PASS | logic-flaw | 6031ms |
| F06-04 | 06-analytics-cockpit-settings | Vietnamese (VI) locale switch & key views UI health | PASS | ui-bug | 11943ms |
| F06-05 | 06-analytics-cockpit-settings | Settings & Notification popups open, interact & dismiss | PASS | ui-bug | 3004ms |
| F06-06 | 06-analytics-cockpit-settings | Reload persistence of profile, locale & settings | PASS | logic-flaw | 4015ms |
| F06-07 | 06-analytics-cockpit-settings | Scroll up/down, overlap, occlusion & Back audit (Hubs + Core) | PASS | ui-bug | 14596ms |
| F06-08 | 06-analytics-cockpit-settings | Scroll up/down, overlap, occlusion & Back audit (Labs + Me) | PASS | ui-bug | 13927ms |
