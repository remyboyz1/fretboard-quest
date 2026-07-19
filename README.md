# Fretboard Quest

A mobile-first, offline-capable guitar fretboard learning game built with React, TypeScript, Vite, and a PWA service worker.

## Product plan and interaction

The app centers on active recall: onboarding → adaptive daily quest → immediate feedback → granular mastery → targeted review → musical application. Portrait mode uses a focused four-fret window so targets remain comfortably tappable instead of shrinking the whole neck. Landscape layouts expand naturally. The six primary destinations are Home, Learn, Practice, Songs, Progress, and Settings; active sessions hide navigation.

## Architecture

- `src/music.ts`: single pitch-class engine, standard/alternate-tuning-ready position model, enharmonic display, stable IDs.
- `src/engine.ts`: deterministic questions, weighted weak-item selection, confidence-weighted mastery, review due dates.
- `src/store.ts`: versioned device-local schema, corrupted-data fallback, validated JSON import/export.
- `src/App.tsx`: accessible screens, navigation, practice tools, song workspace, and settings.
- `src/coach.ts`, `src/theory.ts`, `src/harmony.ts`: daily planning and centralized theory/harmony models.
- `src/rhythm.ts`, `src/audio.ts`, `src/improv.ts`: local metronome, pitch detection, Guided Play, and backing tracks.
- `src/songs.ts`, `src/reminders.ts`: device-local song/recording storage and reminder scheduling.
- `vite.config.ts`: web manifest, installability and offline precache.

Progress is deliberately stored by pitch position and mode (`string-6-fret-3:name`), not merely by note. Mastery blends correctness, response speed, repeated stability, recency and hint independence, then applies a 22% confidence update so lucky answers cannot cause mastery. Mistakes reduce the score and become due quickly; successful streaks expand the review interval. The seeded question generator prioritizes low-score skills while retaining variation.

## Setup and development

Requires Node 20+. Run `npm install`, then `npm run dev`. Run `npm test` for music-engine tests and `npm run build` for production. Deploy the `dist` folder to any static host (Cloudflare Pages, Netlify, Vercel, GitHub Pages). On a supported phone browser, open the deployed HTTPS site and choose **Add to Home Screen**; after the first load it works offline.

## Feature checklist

- Accurate 0–12 fretboard, sharps/flats/both, left-hand presentation
- Onboarding and personalized duration
- Daily Quest, Name the Note, Find the Note, string/zone entry points
- Adaptive selection, hints, immediate feedback, XP, learning worlds
- Versioned local progress, accessible heat map, import/export/reset
- Dark/light themes, safe areas, reduced motion, keyboard focus, large targets
- Installable PWA and offline cache

## Expanded learning system

For the complete curriculum, mastery, navigation, Scales, Chords, Fretboard worlds, persistence, accessibility, and QA documentation, see [LEARN_SYSTEM_README.md](LEARN_SYSTEM_README.md).

The second product pass adds an eight-question diagnostic, multi-dimensional skill keys, authored Daily Quest phases, retry-gap insertion, cross-session mastery gates, String Trainer, Fret Zone, Note Hunt, Octave Explorer, Survival entry, calculated teaching feedback, session history and evidence-based summaries. Progress now includes string analytics, retention history, targeted heat-map practice and earned achievements.

Device data uses a versioned schema with a synchronous local cache plus an IndexedDB durability mirror. Imports are validated and the current profile is backed up before application. Sessions preserve every completed answer immediately. The PWA precaches its complete application shell, uses system fonts offline, detects updates, supports 12 or 24 frets, and offers optional local sound and haptic feedback.

Accessibility includes semantic grid cells, keyboard-operable controls, live feedback announcements, non-color heat-map symbols, focus rings, high contrast, large text, reduced-motion support, safe areas, and phone-sized targets.

## Current limitations

There is no cloud sync, account, MIDI input, copyrighted tab/lyric download, reliable chord recognition, polyphonic transcription, automatic technique analysis, or background push server. Survival shares the adaptive session structure rather than using a separate full arcade presentation. Octave Explorer accepts pitch-class equivalents rather than requiring a specific MIDI register. The locally generated backing tracks prioritize useful harmonic practice over realistic instruments.

## Personal Guitar Coach upgrade status

Phase 1 is complete. Stored data now uses schema v3; loading v1 or v2 data adds coach defaults while preserving fretboard mastery, settings, achievements, and session history. The local coach includes a multi-goal learner profile, style/instrument/tuning preferences, self-assessment, exact-time-budget daily plans, hands-on exercise instructions, a pauseable exercise timer, quick goals, locally stored journal reflections, and generated weekly reviews.

Phase 2 is also complete. `src/theory.ts` is the centralized local scale and interval engine. Scales are stored as pitch-class formulas relative to a root; note names are derived through the existing enharmonic spelling engine, degrees are mapped from the formula index, and positions are calculated across the generated fretboard rather than stored as diagrams. The Learn screen includes nine scales, prioritized from minor pentatonic through major/natural minor/pentatonic/blues and later modes, plus note/degree/fingering/hidden views, root highlighting, movable fret windows, deterministic ascending/descending/thirds/groups/phrase exercises, interval checks, and locally persisted theory mastery.

Phase 3 is complete. `src/harmony.ts` defines chord formulas and derives chord notes, degrees, and every matching fretboard position through the shared pitch-class engine. It includes major, minor, dominant/major/minor sevenths, suspended, add9, and power chords. Triad voicings are calculated for four three-string sets by finding compact combinations containing all three chord tones; inversions are identified from the lowest sounding MIDI note. Voice-leading scores sum fret movement between corresponding voices, allowing the trainer to select the nearest next voicing. The progression engine transposes scale degrees and displays chord names, Roman numerals, and Nashville numbers.

Phase 4 is complete. `src/rhythm.ts` contains the local timing engine, tap-tempo calculation, meter/subdivision math, rhythm patterns, and adaptive tempo-ladder rules. The Practice screen now includes a user-started Web Audio metronome from 30–240 BPM, first-beat/group accents, 4/4, 3/4, 6/8, 2/4 and 12/8 meters, quarter/eighth/triplet/sixteenth subdivisions, volume and optional vibration, visual beat pulses, seven reading patterns, supportive clean/needs-work progression, and a locally persisted best clean BPM for each pattern.

Phase 5 is complete. `src/audio.ts` implements local autocorrelation pitch estimation, frequency/MIDI/note conversion, cents deviation, normalized confidence, configurable guitar-range filtering, and stable-note acceptance. The Practice screen includes a chromatic tuner with manual string targets, automatic detected notes, reference tones, Standard/Drop D/half-step/full-step/DADGAD/Open G/custom tunings, favorite tunings, and locally stored detection settings. Guided Play supports self-check, microphone-assisted, and strict modes; self-check remains fully functional without permission.

Phase 6 is complete. `src/improv.ts` provides deterministic creative-constraint generation, bounded custom progression parsing, major and natural-minor progression transposition, chord-tone targeting, style-aware scale suggestions, and a local backing engine. The Practice screen combines randomized note/technique/rhythm/phrase/target constraints with keys, eight styles, 40–180 BPM, loop/length/volume controls, six common progressions plus custom scale degrees, favorites, completed-prompt tracking, a four-beat count-in, synthesized chord pads and percussion, and synchronized current/upcoming chord, Roman numeral, Nashville number, chord-tone, and scale guidance.

Phase 7 is complete. `src/songs.ts` defines song projects, sections, five readiness states, recording metadata, completion and storage summaries, a separate IndexedDB recording-blob store, and the local `MediaRecorder` lifecycle. Songs is now a primary destination. Projects include title, artist, key, capo, tuning, tempo, meter, progression/chord notes, personal notes, goals, and custom sections. Each section has its own status, difficulty flag, chord notes, instruction, and 30-second to five-minute loop timer. Optional recordings can be named, played, reviewed, exported, and deleted; project deletion also removes its recording blobs.

Phase 8 is complete. `src/reminders.ts` implements selected-day scheduling, timezone-safe recalculation, overnight quiet hours, once-per-day delivery guards, permission/unsupported states, and a complete disable flow. Settings includes an explanation before permission, preferred time, days, quiet hours, optional follow-up and weekly review settings, next-reminder preview, and a test notification. The local fallback checks reminders when the app is open or resumed. Final polish adds hash-deep-link restoration, Songs and Settings PWA shortcuts, six-item mobile navigation, global keyboard focus visibility, enforced reduced-motion behavior, and expanded compatibility/privacy documentation.

Metronome audio uses a short look-ahead Web Audio scheduler to reduce ordinary JavaScript timer drift, but browsers and operating systems can still throttle or suspend it when the tab is backgrounded or the device sleeps. Audio starts only from a user gesture. Vibration is optional and depends on browser/device support.

Microphone input is requested only when the player presses Enable microphone. Time-domain samples are analyzed in memory and are neither retained nor transmitted; stopping the tuner closes the audio context and every microphone track. Access generally requires HTTPS or an installed PWA, except browsers that treat localhost as secure. Permission denial and unsupported browsers fall back to self-check.

Pitch detection is intentionally limited to one reasonably clean sustained note. Phone microphone quality, room noise, distortion, harmonic-heavy tones, very low fundamentals, note attacks, and sustain decay affect frequency and confidence. The app does not claim chord recognition, polyphonic transcription, technique recognition, or perfect timing validation. Automated tests verify synthetic pitch analysis and fallback logic; a production phone and real guitar are still required to assess microphone hardware quality. Browsers cannot guarantee background timers or notifications; iPhone web notifications require an installed PWA and explicit permission. Audio is never uploaded automatically.

Backing tracks are generated in real time with Web Audio oscillators and simple synthesized percussion. They require no downloads or streaming and stop when the player presses Stop or leaves the screen. They are intentionally lightweight practice accompaniment rather than realistic instrument recordings, time stretching, or studio-quality production. Background-tab throttling and device sleep can interrupt playback.

Practice recording uses the browser-native `MediaRecorder` API and begins only after the player presses Record attempt and grants microphone permission. Encoded blobs stay in a separate IndexedDB store; searchable metadata remains in the versioned profile. The UI reports estimated encoded size. Recordings can be exported individually before clearing browser data or moving devices. The JSON progress backup contains song projects and recording metadata but not the large audio blobs, so recordings must be exported separately. Available codecs and recording quality vary by browser; iPhone, Android, and desktop browsers may produce different file formats.

## Installation and offline use

Production hosting must use HTTPS. On Android Chrome, open the site menu and choose **Install app** or **Add to Home screen**. On iPhone Safari, choose **Share → Add to Home Screen**. Open the installed app online once so the service worker can cache the application shell. After that, lessons, theory, practice logic, synthesized audio, progress, songs, and existing recordings work locally without a connection. A newly visited build or uncached asset still requires a connection. Do not clear the browser’s site data unless backups and recording exports are complete.

## Reminders and notifications

Open Settings, review the privacy explanation, and press **Enable notifications**. Choose days, a preferred time, and quiet hours. The app limits its primary reminder to once per local day and provides a global disable switch. Schedules are recalculated using the device’s current timezone.

This is a local PWA without a push server. It can check and display reminders while open or when resumed, but cannot guarantee delivery while fully closed or while the operating system suspends it. iPhone web notifications require an installed Home Screen PWA and explicit permission. Permission can also be blocked or revoked in browser/OS site settings.

## Privacy and permissions

No account, analytics service, advertisement SDK, cloud database, or paid API is used. Microphone access is requested only from Tuner/Guided Play or Record attempt. Tuner samples are analyzed in memory and discarded; recordings are saved only after the user explicitly records. Recordings and profile data remain in browser storage unless individually exported. Notification permission is requested only from Settings. The app does not transmit microphone audio or reminder schedules.

## Backup and restore

Use **Settings → Export progress** to download the versioned JSON profile. Import validates the file and creates a device-local backup of the current profile before applying it. The JSON contains settings, mastery, sessions, coach data, songs, section progress, goals, journal, tempo records, and recording metadata. Audio blobs are deliberately excluded; use each recording’s **Export** button to save those files separately. After restoring on another device, recording metadata may appear without playable audio unless the audio files were exported separately.

## Testing

- `pnpm test` runs deterministic music, practice, theory, harmony, rhythm, pitch, improvisation, song, and reminder tests.
- `pnpm run build` runs TypeScript project checks and creates the production PWA in `dist`.
- Real-device audio validation should include a quiet room, every open string, permission denial, stopping microphone tracks, a short recording, playback, export, and deletion.
- PWA validation should include installation over HTTPS, one online launch, airplane-mode relaunch, navigation across every primary destination, and an update from a previous stored schema.

## Roadmap beyond this release

Reasonable future additions include MIDI input, richer locally bundled instrument sounds, a dedicated ear-training curriculum, better recording comparison, optional user-managed file-system backup, and deeper technique libraries. Reliable polyphonic chord transcription, automatic bend/technique grading, cloud sync, social features, and guaranteed closed-app notifications remain intentionally outside the local-first core.

## Structured curriculum expansion

Catalog Phase 1 introduces a typed path → level → course → module → lesson architecture in `src/catalog.ts`, runtime content/dependency validation, persistent schema-v4 lesson progress, bookmarks, recent lessons, prerequisite explanations, and combined search/filtering. Four complete foundation lessons demonstrate the required teach → guide → play → recall → apply → assess format while preserving the existing Theory Lab, Harmony Lab, fretboard worlds, and all earlier progress. See `CURRICULUM_AUDIT.md` for the baseline audit, coverage report, migration plan, phased gaps, and known limitations. Beginner breadth is intentionally scheduled for Phase 2 instead of being represented by empty lesson cards.

Catalog Phase 2 adds the complete foundation journey through Advanced Beginner: 19 sequential courses and more than 50 fully structured lessons. All course content is original and local, every course has an assessment, and every lesson requires hands-on playing plus recall and musical application. The curriculum covers guitar orientation, care, tuning, first notes/rhythm/chords, open-chord fluency, beginner rhythm, fretboard foundations, theory, scales, song workflow, transition fluency, sixteenth-note rhythm, power and barre chords, full-neck natural-note expansion, five-position pentatonics, and foundational ear training.

Catalog Phase 3 adds eight Early Intermediate and eight Intermediate courses, taking the curriculum above 100 authored lessons. It covers connected major/minor scales, triads and inversions, seventh chords, developed rhythm, phrase construction, lead articulation, CAGED, complete fretboard visualization, triad voice leading, arpeggios, practical modes, functional harmony, genre-aware rhythm parts, chord-change improvisation, and transcription-centered ear training. Dependencies enforce the intended sequence while locked lesson descriptions remain previewable.

Catalog Phase 4 completes seven Upper Intermediate and seven Advanced courses plus a local capstone selector. Advanced work stays connected to harmonic function and musical application rather than technique or scale display. Capstones support original composition, arrangements, improvisation, worship, blues, chord melody, and multi-song performance, with required planning, recordings, analysis, final performance, reflection, and future goals.

## Practice system v2

Practice now separates coached work, targeted drills, and utilities. The coached session builds a visible time-budgeted queue from learner goals and offers saved foundation, fretboard, rhythm, chord, lead, song, and performance routines. Difficult saved song sections are inserted with their loop time, tempo, and chord notes. Each block supports clean continuation, replacement, or an immediate reduced-difficulty repair task, and completed sessions feed the local history, weekly review, journal, and end-of-session coaching.

Drills include the existing adaptive fretboard games plus configurable chord-change, scale, and technique trainers. The trainers remember best device-local tempos, require three clean rounds before adding 4 BPM, and lower tempo after a needs-work result. Free Practice remains available for custom fretboard sessions. Metronome/rhythm, tuner/ear input, and backing/improvisation are isolated under Tools so utilities do not overwhelm the default coaching flow. Playing quality remains honestly self-assessed where browser audio cannot reliably recognize chords, bends, muting, or technique.

## Phase 5 release candidate

Phase 5 reduces startup cost with route-level lazy loading, improves accessible loading feedback, hardens session recovery against corrupt or full browser storage, and makes PWA launch identity explicit. Final adversarial QA also closes stale-notification data loss and two false-mastery paths. The production build and 155 automated tests pass. See `FINAL_QA_V1_REPORT.md` for the RC2 verdict, defect record, measured bundle results, physical-device matrix, learner protocol, resource tests, and 90-day validation gate. Public V1.0 sign-off remains pending those real-world checks.
