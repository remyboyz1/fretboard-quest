# Fretboard Quest QA and release-readiness audit

Audit date: 2026-07-18  
Environment: Windows, Node 24.14.0, pnpm 11.9.0, Chromium-based Codex in-app browser

## Practice v2 follow-up audit

The guided Practice, Drills, and Tools reorganization was re-audited after implementation. Two defects were found and fixed: five-minute saved routines previously ignored their selected focus, and inserting a needs-work repair could exceed the chosen session duration. Short routines now place the selected skill between warm-up and review. Repair logic divides the original activity into repair and retry blocks whose combined minutes equal the original allocation.

Automated coverage verifies exact plan budgets, five-minute rhythm/chord/song focus, longer routine priority, and repair/retry duration conservation. Rendered testing at a 390×844 viewport verified the three Practice destinations, seven routine presets, five-minute routine switching, repair timeline updates, 60→64 BPM advancement after three clean rounds, local tempo restoration after changing trainers, 48px primary controls, no horizontal overflow, and no browser console warnings or errors. Microphone, chord quality, technique cleanliness, bending, vibrato, and muting remain honestly self-checked unless a supported single-pitch workflow can provide reliable evidence.

## Recommendation

**Conditional release candidate.** The local production build, automated suite, dependency audit, onboarding smoke test, practice route, persistence recovery, and cached offline app shell pass. No open blocker or critical defect was found. Release first as a limited web/PWA beta, not as a claim of device-certified audio coaching. Real iOS/Android installation, physical guitar/microphone behavior, interruption handling, and scheduled notification delivery still require a device matrix.

## Final evidence

- Frozen install: passed (`pnpm install --frozen-lockfile`).
- Source formatting: passed (`prettier --check src`). A lint command is not configured.
- Type check and production build: passed (`tsc -b && vite build`).
- Automated tests: 11 files, 87 tests, all passed.
- Production dependency audit: no known vulnerabilities.
- Production bundle: 310.42 kB JavaScript (97.48 kB gzip), 36.47 kB CSS (7.74 kB gzip).
- PWA: generated service worker; 7 entries / 345.61 KiB precached.
- Production smoke: completed onboarding and 12-question diagnostic, created a practice plan, and loaded the Practice Lab.
- Offline smoke: after priming the production cache and stopping the web server, a direct navigation to `#practice` loaded the cached app shell with the `Practice lab` heading.
- No environment files, application API keys, analytics initialization, or application network fetches were found.

## Defects fixed

### QA-001 — Rhythm rests did not affect playback

- Severity/feature: Medium; Rhythm Lab.
- Preconditions: Choose a rhythm pattern containing rests and start playback.
- Reproduction: Observe that every subdivision clicked even where the UI showed a rest.
- Expected/actual: Rest steps should remain silent; playback clicked continuously.
- Root cause: The visual pattern was never passed to the metronome scheduler.
- Fix: Added pattern steps/accents to scheduler options and suppressed clicks on rests while retaining timing pulses.
- Retest: Rhythm scheduler tests pass; production build passes.
- Regression risk: Low–medium; timing code. Covered by unit tests.

### QA-002 — Count-in setting was ignored

- Severity/feature: Medium; Rhythm Lab.
- Preconditions: Select a non-zero count-in and start playback.
- Reproduction: Pattern began immediately.
- Expected/actual: Requested count-in bars should play first; none played.
- Root cause: `countInBars` existed in state but was absent from scheduling.
- Fix: Added count-in step calculation and scheduling, and exposed the active count-in in the UI.
- Retest: Count-in scheduler tests pass.
- Regression risk: Low–medium; shared scheduler, covered by tests.

### QA-003 — Newer IndexedDB state could be discarded

- Severity/feature: High; persistence/recovery.
- Preconditions: IndexedDB contains a newer settings-only/profile update than localStorage, without a higher answered-question count.
- Reproduction: Reload after localStorage falls behind.
- Expected/actual: Newer durable state should win; recovery only compared `answered`, so newer state could be ignored.
- Root cause: No profile timestamp and an incomplete freshness heuristic.
- Fix: Added `updatedAt`, timestamped profile writes, exported migration logic, and compare timestamp/onboarding/answer progress. LocalStorage quota failures no longer prevent the IndexedDB write.
- Retest: New migration/recovery tests pass.
- Regression risk: Medium; profile migration. Defaults and legacy payloads are covered.

### QA-004 — Follow-up and weekly reminder controls did not deliver reminders

- Severity/feature: Medium; reminders.
- Preconditions: Permission granted; follow-up or weekly review enabled.
- Reproduction: Allow the configured time/window to arrive.
- Expected/actual: Enabled reminder type should be evaluated; values were stored but unused.
- Root cause: Reminder check only implemented the primary daily reminder.
- Fix: Added due calculations, once-per-day stamps, quiet-hour handling, and separate supportive copy for follow-up and weekly review.
- Retest: Reminder timing tests pass.
- Regression risk: Medium; browser notification delivery remains platform-controlled.

### QA-005 — Strict Guided Play behaved like assisted mode

- Severity/feature: Medium; Guided Play.
- Preconditions: Select strict mode and play a loosely tuned/brief note.
- Reproduction: The same acceptance rule was used in both modes; retry/hint/skip controls were missing.
- Expected/actual: Strict mode should demand higher accuracy and stability; it did not.
- Root cause: Both modes called the general validator.
- Fix: Strict validation now requires ±15 cents, 500 ms stability, and 0.9 confidence; added fretboard hint, retry, skip/next, and specific wrong-note feedback.
- Retest: General-versus-strict validation tests pass.
- Regression risk: Low–medium; strict mode is intentionally harder.

### QA-006 — Metronome setup did not persist

- Severity/feature: Medium; Rhythm Lab/persistence.
- Preconditions: Change BPM, meter, subdivision, volume, or pattern and leave the screen.
- Reproduction: Re-enter the lab.
- Expected/actual: Last setup should return; defaults were restored.
- Root cause: Settings lived only in component state.
- Fix: Added migrated `coach.metronomeSettings` and save-on-change initialization.
- Retest: Persistence suite and production build pass.
- Regression risk: Low; migration merges safe defaults.

### QA-007 — Pitch detector selected subharmonics for upper open strings

- Severity/feature: High; tuner/microphone coaching.
- Preconditions: Analyze a clean B3 or E4 periodic signal.
- Reproduction: Generated 246.94 Hz and 329.63 Hz tones were reported near 82 Hz and 66 Hz.
- Expected/actual: Detect the played fundamental; the global autocorrelation maximum selected a longer-period multiple.
- Root cause: Periodic signals correlate strongly at whole-period multiples, and the algorithm chose the absolute maximum.
- Fix: Retain the global confidence gate but select the earliest strong local correlation peak.
- Retest: Generated standard-tuning E2/A2/D3/G3/B3/E4 cases, silence, stability, cents, and strict validation all pass.
- Regression risk: Medium; real guitar spectra are more complex than sine waves and still require device testing.

## Coverage and remaining limitations

- Core theory helpers, fretboard positions, quiz generation, profile migration, reminders, rhythm scheduling, songs, audio recording helpers, and pitch validation have automated coverage.
- The browser smoke is a production E2E walkthrough, but there is no committed Playwright/Cypress suite or CI workflow. Add one before a broad public launch.
- There is no configured ESLint command. TypeScript and Prettier pass, but this is not equivalent to a semantic lint gate.
- Microphone pitch recognition was validated with generated tones, not a physical guitar, noisy room, Bluetooth headset, low-end phone, or every permission state. Chord recognition is not claimed: this detector is monophonic.
- Web notifications are best-effort. A closed browser/PWA, OS battery policy, iOS restrictions, and quiet/background execution can prevent delivery. The local due-state logic is tested; background delivery is not guaranteed.
- The cached app shell works offline after a successful online visit. First launch, microphone permission prompts, and browser-managed notification APIs are not offline guarantees.
- Installation was not verified on physical iOS/Android devices. The manifest currently relies on an SVG `any`/maskable icon; raster 192/512 and Apple touch icons should be added for the widest install compatibility.
- Browser-only spot checks cannot certify touch target behavior, safe-area insets, screen-reader output, audio routing, sleep/wake, phone-call interruption, or orientation across real hardware.

## Suggested pre-public-beta gate

1. Run a small real-device matrix: current iPhone Safari/PWA, current Android Chrome/PWA, one older/low-memory Android, wired and Bluetooth audio.
2. Record physical open strings and common noisy-room cases; add anonymized local fixtures to regression tests.
3. Add raster PWA icons and verify install/uninstall/update behavior.
4. Add committed browser E2E and CI jobs for install, type check, tests, build, and dependency audit.
5. Publish browser limitation copy beside microphone and reminder controls so users understand the reliability boundary.
