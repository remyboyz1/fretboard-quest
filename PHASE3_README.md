# Fretboard Quest — Phase 3 README

## Overview

Phase 3 expands Fretboard Quest from three interactive pilot courses into a complete Level 0–6 guitar academy. It reuses the lesson engine created during Phases 2 and 2.5 instead of introducing another learning framework.

The three original pilots remain the reference implementations:

- First Chords
- Fretboard Foundations
- Minor Pentatonic Foundations

Every other catalog lesson is converted into a coach-led experience through a curriculum registry. Existing lesson objectives, explanations, exercises, mistakes, mastery thresholds, musical applications, course assessments, progress, bookmarks, and notes are preserved.

## Phase 3 goals

Phase 3 was designed to provide:

- A complete beginner-to-advanced curriculum.
- Interactive coaching for every catalog lesson.
- Topic-specific lesson experiences.
- Diagnostics and adaptive repair.
- Assistance fading.
- Independent performance evidence.
- Musical application.
- Recording or app-verified evidence.
- Delayed retention.
- Specialized genre and skill paths.
- Placement that can skip known prerequisites without fabricating mastery.
- Daily lesson planning.
- Goal-, style-, weakness-, and retention-aware recommendations.
- Local and offline operation wherever browser technology permits.

## Curriculum coverage

### Level 0 — Complete Beginner

- Meet the Guitar
- Tuning
- First Sounds
- First Rhythm

### Level 1 — Beginner

- Open Chord Mastery
- Beginner Rhythm Guitar
- Basic Music Theory
- First Songs
- Fretboard and scale foundations

### Level 2 — Advanced Beginner

- Chord Transition Fluency
- Power Chords
- Barre Chords
- Pentatonic Expansion
- Ear Training Foundations

### Level 3 — Early Intermediate

- Major Scale Mastery
- Natural Minor
- Triad Foundations
- Seventh Chords
- Lead Techniques
- CAGED Foundations
- Improvisation Foundations

### Level 4 — Intermediate

- Fretboard Connection
- Triad Mastery
- Arpeggios
- Functional Harmony
- Modal Foundations
- Intermediate Improvisation
- Intermediate Rhythm

### Level 5 — Upper Intermediate

- Advanced Chord Vocabulary
- Voice Leading
- Harmonic Minor
- Melodic Minor
- Advanced Lead
- Arrangement
- Advanced Ear Training

### Level 6 — Advanced

- Advanced Harmony
- Advanced Improvisation
- Advanced Technique
- Composition
- Performance
- Personal Style Development

## Batch migration strategy

The catalog was migrated in the required sequence:

1. Levels 0–1
2. Levels 2–3
3. Level 4
4. Level 5
5. Level 6
6. Specialized paths

The full test suite and production build were run at every batch boundary. Later levels were not enabled until the preceding batch passed.

## Architecture

### Existing systems retained

Phase 3 preserves the established:

- Lesson state machine
- Coach decision engine
- Validation model
- Assistance model
- Feedback routing
- Repair handling
- Retention scheduler
- Recording evidence system
- Mastery model
- Progress migration
- Mobile lesson renderer

### Curriculum registry

The registry in `src/lesson-registry.ts` connects authored catalog lessons to the existing coach.

Its responsibilities are:

- Return the original pilot definition when a lesson belongs to a reference pilot.
- Generate a topic-specific definition for every other catalog lesson.
- Reuse the lesson’s authored objective and exercises.
- Convert catalog mastery requirements into performance targets.
- Preserve the original musical application.
- Select honest validation and assistance types.
- Attach the course assessment as the project target.

Generated runtime IDs use the lesson ID, so progress in one lesson does not overwrite another lesson’s active coach session.

### Academy services

`src/academy-coach.ts` contains the local Phase 3 services:

- `recommendAcademyLessons`
- `buildDailyAcademyPlan`
- `placementLevel`
- `applyPlacementResult`
- `coursesForPath`
- Placement-domain definitions

These functions are deterministic and do not use paid APIs, cloud accounts, or subscription services.

## Standard lesson flow

Every migrated lesson contains:

1. Mission
2. Quick diagnostic
3. Guided attempt
4. Adaptive feedback
5. Focused repair when needed
6. Reduced assistance
7. Independent challenge
8. Musical application
9. Performance evidence
10. Coach reflection
11. Retention scheduling
12. Later-session retention

Instruction screens and navigation do not create mastery evidence.

## Topic-specific experiences

The registry recognizes the following lesson families:

- Chords
- Rhythm
- Scales
- Fretboard
- Ear training
- Theory
- Technique
- Songs and repertoire
- Triads
- Arpeggios
- Improvisation
- Performance and songwriting

Examples of differences:

### Chords

- Placement and sound
- Reduced fingering prompts
- Memory changes
- Progression application

### Rhythm

- Listen, count, and play
- Metronome attempts
- Reduced verbal prompts
- Groove application

### Scales

- Root awareness
- Fragments
- Diagram removal
- Phrase application

### Fretboard and theory

- App-verified positions
- Accuracy and response-time measurement
- Multiple strings and regions
- Marker removal
- Root application

### Triads

- Construction
- Location
- Inversion
- Voice-leading application

### Improvisation

- Constraint
- Phrase creation
- Diagram removal
- Development and resolution

### Performance

- Section rehearsal
- Independent run-through
- Performance take
- Specific repair reflection

## Diagnostics

Every lesson starts with a diagnostic attempt.

When a learner meets the diagnostic target:

- Introductory guided material may be skipped.
- The learner moves to an independent challenge.
- Assistance changes to memory mode.
- Musical application and retention are still required.

A diagnostic can shorten instruction, but it cannot directly award mastery.

## Repair routing

Repair activities are marked as repair-only.

They are not shown during the normal success sequence. After repeated failure:

1. The coach stores the failed activity index.
2. The matching repair exercise opens.
3. The learner isolates a smaller movement or concept.
4. Successful repair returns to the original failed activity.

This also corrects the earlier pilot behavior in which repairs could appear in the ordinary forward lesson sequence.

## Assistance fading

Assistance moves toward independent recall through levels such as:

- Full support
- Partial support
- Finger hints
- Markers
- Reduced markers
- Root-only support
- Position boundaries
- Memory

Assisted success remains different from independent success. If the learner still needs full visual support, the coach can restore assistance or require another attempt.

## Performance evidence

Migrated lessons include at least one source of evidence beyond opening or reading a page:

- App-verified fretboard responses; or
- Locally recorded performance evidence.

Recording is stored locally when the browser supports microphone access and `MediaRecorder`.

When recording is unavailable:

- The learner stays inside the lesson.
- An external app is not required.
- The learner performs an uninterrupted take.
- The result is labelled as structured self-review.
- The app does not claim that audio was measured.

A recording alone never grants mastery.

## Mastery protection

Mastery requires evidence of:

1. Independent performance
2. Musical application
3. Retention in a later session

The model prevents mastery through:

- Reading lesson content
- Opening screens
- Navigation
- Mission buttons
- A timer expiring
- A recording by itself
- Same-day retention
- Assisted-only work
- Legacy completion flags
- Placement waivers

Mastery progression is monotonic. Later independent work cannot erase already earned application evidence.

## Placement system

The Learn screen includes placement across:

- Chords
- Rhythm
- Fretboard
- Scales
- Theory
- Ear training
- Improvisation

Placement selects an appropriate starting level and can waive earlier prerequisites.

Important distinction:

- A placement waiver marks skipped work as familiar and assessment-passed.
- It does not mark skipped lessons as mastered.
- Existing mastery remains unchanged.
- Waived prerequisites permit navigation into the recommended level.

The saved diagnostic report explains this distinction to the learner.

## Daily Practice Coach

The Learn screen builds a daily lesson mix using the learner’s configured available minutes.

Priority order:

1. Overdue retention
2. Review-due or developing skills
3. Current learning goals
4. Preferred genres
5. Recently viewed lessons
6. Next unstarted foundation

Each block identifies its role:

- Retention
- Weakness repair
- Goal work
- Continue learning

The generated plan never exceeds the saved daily-time budget.

## Recommendation engine

Recommendations use locally stored:

- Catalog progress
- Retention dates
- Weak skills
- Goals
- Preferred styles
- Recently viewed lessons
- Lesson duration

The highest-value recommendation is displayed on the Learn screen with a direct start or continue action.

## Specialized paths

Phase 3 adds:

- Worship Guitar
- Blues Guitar
- Rock Guitar
- Acoustic Guitar
- Gospel and R&B
- Funk Guitar
- Jazz Foundations
- Fretboard Mastery
- Ear Training Mastery

Each path opens a dedicated path view showing:

- Courses in the path
- Course descriptions
- Lesson sequence
- Lesson status
- Mastered lesson count
- Start or continue action
- Back navigation

Paths reuse matching catalog courses based on skills, goals, genres, titles, and curriculum content. They do not duplicate lesson data.

## Navigation

The Learn experience supports:

- My Path
- Browse Lessons
- Capstones
- Daily Practice Coach
- Placement
- Specialized path details
- Course and lesson navigation
- Back navigation

Opening a specialized path no longer jumps directly into an arbitrary lesson. It opens the path’s course overview first.

## Progress and migration

Existing profile data is preserved, including:

- Catalog progress
- Lesson notes
- Bookmarks
- Recently viewed lessons
- Capstone plans
- Coach profile
- Goals
- Styles
- Historical lesson evidence
- Lesson runtime checkpoints

Old mastered flags are stored as historical evidence but cannot fabricate new performance mastery in the coach engine.

## Offline behavior

The project continues to use the existing Vite PWA build.

The production build generates:

- Web app manifest
- Service worker
- Offline precache

Lesson content, curriculum logic, recommendations, placement, practice planning, recording metadata, and progress tracking run locally.

Browser limitations still apply:

- Microphone permission may be denied.
- `MediaRecorder` support varies.
- Browsers cannot guarantee background execution.
- Audio quality cannot be judged reliably without dedicated analysis.
- Structured self-review cannot prove that a person physically played.

The app labels these limitations honestly.

## Testing

Current automated result:

- 16 test files passing
- 141 tests passing
- Production TypeScript build passing
- Vite production bundle passing
- PWA service worker generation passing

Coverage includes:

- State-machine integrity
- False-mastery prevention
- Assisted versus independent evidence
- Musical application
- Later-session retention
- Pain-safe stopping
- Tempo reduction
- Assistance restoration
- Repair routing metadata
- Fretboard thresholds
- Recording duration
- Migration defaults
- Every Level 0–6 lesson resolving to the coach
- Topic-specific activity selection
- Required evidence stages
- Specialized path course resolution
- Daily-practice time limits
- Overdue-review recommendation priority
- Goal and style recommendations
- Placement-level calculation
- Placement waivers without false mastery

The production build currently reports a non-blocking JavaScript bundle-size warning of approximately 517 kB. Future code splitting should target route-level systems without changing learning behavior.

## Important runtime fix

The first specialized-path detail implementation exposed a React hook-order crash. Recommendation and daily-plan hooks were initially declared below conditional lesson/path returns. Opening a path changed the number of hooks rendered and triggered the app’s recovery screen.

All hooks now run before conditional returns, preserving React’s required hook order.

## Manual validation checklist

Automated tests cannot certify physical learning quality. Each course should still be tested on a 390 × 844 Android viewport with a real guitar.

Verify:

1. The learner spends most of the session playing.
2. The diagnostic meaningfully adjusts the starting point.
3. Repeated failure opens a useful repair.
4. Successful repair returns to the failed skill.
5. Assistance visibly fades.
6. Independent performance is required.
7. Musical application is unavoidable.
8. Recording or verified evidence is honest.
9. Retention is scheduled.
10. Mastery remains unavailable until later retention.
11. Controls work while holding a guitar.
12. The course improves an objective before/after measure.

## Main Phase 3 files

- `src/lesson-registry.ts` — catalog-to-coach conversion and topic templates
- `src/academy-coach.ts` — placement, recommendations, daily plan, and path resolution
- `src/CatalogView.tsx` — Learn screen integration and specialized path UI
- `src/lesson-coach.ts` — retained runtime, evidence, repair, and mastery logic
- `src/LessonCoach.tsx` — retained mobile activity renderer
- `src/catalog.ts` — catalog, specialized paths, filtering, and prerequisite rules
- `src/lesson-registry.test.ts` — catalog migration coverage
- `src/academy-coach.test.ts` — academy-service and specialized-path coverage
- `LEARN_PHASE3_MIGRATION_REPORT.md` — concise migration and validation report

## Safe future development

Future work should extend the registry and existing renderer rather than creating another engine.

Recommended next refinements:

1. Manual Android and guitar validation by course.
2. Topic-specific audio prompts for ear-training activities.
3. More precise advanced-technique and rhythm metrics.
4. Route-level code splitting.
5. Path-specific ordering and prerequisite visualization.
6. Measured course-project rubrics.
7. Accessibility testing with large text and screen readers.

Do not replace the state machine, mastery chain, retention requirement, validation labels, or canonical pilot architecture without a dedicated migration plan.
