# Learn Interactive Coach Redesign — Phase 1 UX Audit

Date: July 19, 2026  
Project: Fretboard Quest  
Scope: Existing Learn catalog, lesson rendering, mastery, practice integration, audio support, persistence, and 390 × 844 mobile use

## Executive finding

The current Learn system has a strong curriculum and sound data architecture, but its lesson experience is still passive and its practical mastery evidence is too easy to self-award.

The central failure is not missing content. It is the disconnect between the actions a lesson asks for and the evidence the application records.

For most catalog lessons, the application currently records:

- “Guided work done” when a learner presses a button
- “Playing work done” when a learner presses a button
- “Musical application complete” when a learner presses a button
- A “clean recall” when a learner presses a record-recall button

Those controls update progress without observing a guitar action, collecting a measurable result, recording a performance, or requiring a structured rubric. Even when a lesson includes a real fretboard exercise, completing that exercise is not connected back to the lesson evidence record.

The result is a curriculum users can move through rather than a coach they must perform for.

## 1. Current Learn inventory

### Main areas

Learn currently exposes four top-level areas:

1. My Path
2. Scales
3. Chords
4. Fretboard

### Existing strengths to preserve

- More than 100 authored lessons from complete beginner through advanced
- Stable lesson, module, course, and prerequisite IDs
- Search and combined filters
- Locked lesson previews with prerequisite explanations
- Bookmarks, notes, recently viewed lessons, and review dates
- Locally calculated fretboard, scale, chord, and harmony logic
- Ten progressive fretboard worlds
- Scale root-note highlighting and accessible legend
- Local-first persistence and PWA behavior
- Existing microphone pitch detection, metronome, recording, rhythm, and backing-track systems elsewhere in the app
- Automated validation for catalog links, prerequisites, course assessments, lesson structure, and migrations

These foundations should be reused by the activity engine rather than replaced.

## 2. Current lesson flow

The generic catalog renderer currently presents this sequence:

1. Lesson title and objective
2. Why-it-matters text
3. Optional prerequisite card
4. All explanation/demonstration/mistake sections in one vertical article
5. All exercises in one vertical section
6. Musical application text
7. Common mistakes
8. Completion check
9. Personal notes

This is a readable reference page, but it is not an adaptive lesson session. All information is available at once, the learner is not held in a current action state, and feedback does not change the route through the lesson.

## 3. Validation audit

### Guided work

**Current behavior:** The learner presses `Guided work done`.

**Recorded result:** `guidedCompleted = true`.

**Problem:** No attempt record, guitar action, answer, time, assistance level, or structured observation is captured.

**Risk:** High. This is a self-awarded completion flag.

### Playing work

**Current behavior:** The learner presses `Playing work done`.

**Recorded result:** `practiceCompleted = true`.

**Problem:** The app does not know whether the learner picked up the guitar, attempted the target, used a diagram, maintained tempo, experienced pain, or completed a clean repetition.

**Risk:** Critical. Practical performance is represented by a checkbox-equivalent action.

### Recall

**Current behavior:** Some exercises can launch a real fretboard practice mode, but the lesson separately exposes `Record clean recall`.

**Recorded result:** `successfulSessions += 1`, regardless of an actual practice result.

**Problem:** The real practice engine and the lesson evidence record are disconnected. The learner can press the recall button twice without completing or passing the launched exercise.

**Risk:** Critical. This can produce mastery without demonstrated recall.

### Musical application

**Current behavior:** The learner reads an application prompt and presses `Musical application complete`.

**Recorded result:** `applicationCompleted = true`.

**Problem:** No phrase, progression, tempo, repetition count, recording, rubric, or reflection is required.

**Risk:** Critical. Application is reported, not demonstrated.

### Lesson mastery

**Current rule:** Guided flag + playing flag + application flag + two recall button presses.

**Problem:** All required inputs can currently be self-awarded. The new checklist improves clarity but does not strengthen evidence.

**Risk:** Critical. A learner can master a practical lesson without making a verified attempt.

### Automatic next lesson

**Current behavior:** Once the weak mastery rule is satisfied, the next linked lesson opens automatically.

**Finding:** Navigation now works correctly, but it accelerates the impact of weak validation. Strong navigation must remain, but it must be triggered by the new evidence model.

## 4. Passive experience findings

### Long-scroll article structure

Lessons display multiple explanatory sections, exercises, application, common mistakes, completion, and notes in one continuous page. On a phone held near a guitar, the learner must repeatedly scroll and visually reacquire the relevant instruction.

### No current-action focus

The renderer does not maintain a staged lesson state such as Mission, Diagnostic, Guided Attempt, Repair, Memory, Application, or Retention.

### Action labels describe bookkeeping

Primary controls say what record will be changed rather than what the learner should do. Examples include `Guided work done`, `Playing work done`, and `Musical application complete`.

### Feedback is not diagnostic

The generic lesson renderer does not capture or respond to:

- Clean versus buzzing notes
- Stopping between chord changes
- Stable versus unstable pulse
- Hint dependence
- Tempo
- Repetition counts
- Specific weak transitions
- Pain or excess tension
- Incorrect root awareness
- Ability to perform from memory

### Repair paths are textual, not executable

Lessons contain common-mistake text, but a failed attempt does not generate an isolated activity, reduce tempo, shorten the task, restore assistance, or route to a prerequisite repair.

### Assistance does not fade

Catalog lessons do not progress from full diagram to partial hint to memory performance. The Scales Lab can switch labels, but that support-removal state is not part of lesson evidence.

### Diagnostic does not branch a lesson

The onboarding foundation check changes starting context, but individual lessons do not begin with a practical diagnostic that can skip known material or choose a repair path.

## 5. Interaction audit

Every generated catalog lesson contains nominal guided, play, and recall entries. Structurally this meets an interaction count, but educationally it does not meet the new requirement.

The same generic controls are used regardless of topic. A chord transition, scale fragment, rhythm cell, ear comparison, triad construction, and technique motion all receive essentially the same evidence interface.

This creates two problems:

1. The interaction type does not match the skill.
2. The evidence cannot support a credible claim about ability.

## 6. Mobile usability audit

### What currently works

- Large global navigation targets
- Responsive catalog grids
- Single-column lesson content
- Mobile fretboard windows
- Readable dark theme and safe-area padding

### Problems for a learner holding a guitar

- Lessons are long pages instead of one-action screens.
- The primary action is not consistently anchored near the bottom thumb zone.
- Multiple unrelated buttons can be visible simultaneously.
- Current tempo, assistance, validation type, and retry count are not persistently visible.
- A learner cannot pause and resume an activity attempt as a first-class state.
- Leaving a lesson does not manage microphone/recording resources because catalog lessons do not own an attempt lifecycle yet.
- The learner must look at text during activities that should move attention back to the instrument.

## 7. Topic-template gaps

### Fretboard lessons

Existing real fretboard drills are useful, but their results are not attributed to the originating lesson. Cross-string coverage, region coverage, marker-free performance, speed, and later retention are not combined into lesson mastery.

### Chord lessons

No chord-specific attempt captures string clarity, transition direction, clean-change count, tempo, diagram dependence, tension, or a local recording.

### Scale lessons

The Scales Lab correctly calculates notes and roots, but catalog scale mastery does not require ascending and descending performance, two starting points, root awareness, hint removal, metronome use, phrasing, or delayed recall.

### Rhythm lessons

The local metronome and rhythm tools exist, but catalog rhythm lessons do not receive timing attempts, tap evidence, subdivision results, or recorded groove evidence.

### Triad lessons

The harmony engine can calculate notes, inversions, voicings, and voice-leading movement. Catalog lessons do not yet turn those capabilities into construction and movement challenges.

### Ear lessons

Audio and pitch tools exist, but catalog ear evidence is still self-awarded and is not repeated across changing roots and sessions.

### Improvisation lessons

Backing tracks and constraints exist in Practice, but catalog improvisation lessons do not capture constraint adherence, phrase completion, space, target notes, motif development, ending quality, recording, or reflection.

### Technique lessons

No lesson-specific evidence model records motion concept, safe tension, pain, controlled tempo, clean repetitions, or gradual tempo progression.

## 8. Evidence and language honesty

The current system does not falsely claim that a microphone analyzed a chord, which is good. However, status labels such as `mastered` overstate what the stored flags prove.

The redesigned system must label evidence as one of:

- App-verified
- Partially verified
- Recorded and self-reviewed
- Structured self-assessment

Feedback must separately state:

- What the app measured
- What the learner reported
- What the coach inferred from history

## 9. Current persistence and migration risk

Existing `CatalogProgress` stores viewed, guided, practice, recall, application, assessment, session count, tempo, accuracy, confidence, review date, and last-demonstrated date.

This data must be preserved, but historical flags cannot satisfy new independent-performance mastery.

Required migration interpretation:

| Existing evidence | New interpretation |
| --- | --- |
| Viewed | Introduced |
| Guided completed | Attempted with unspecified assistance |
| Playing completed | Attempted; not independently verified |
| Application completed | Application reported; not verified |
| Recall successes | Preserve as knowledge evidence |
| Existing mastered | Preserve legacy status, mark retention review due unless stronger metrics exist |

No current data should be erased or silently promoted.

## 10. Pilot course selection

The specification requires three representative pilots before catalog-wide conversion.

### Pilot 1 — First Chords

Course ID: `foundations.first-chords`

Lessons:

- `foundations.chords.diagrams`
- `foundations.chords.core-shapes`
- `foundations.chords.c-g-changes`

Why selected: It requires physical setup, string clarity, transition timing, progressive assistance removal, structured self-assessment, and recorded evidence. It is the strongest test of honest Level C and Level D validation.

Continuous project: Perform an original eight-bar two-chord piece with a counted start, steady pulse, clean changes, and ending.

### Pilot 2 — Fretboard Foundations

Course ID: `beginner.fretboard`

Lessons:

- `beginner.fretboard.alphabet`
- `beginner.fretboard.low-roots`
- `beginner.fretboard.octaves`

Why selected: Much of the result can be verified by the existing fretboard engine. It tests Level A validation, timed recall, multiple regions, marker removal, prerequisite repair, and delayed retention.

Continuous project: Locate the roots of a I–IV–V progression across low strings and at least one octave location without counting from open strings.

### Pilot 3 — First Scales, minor-pentatonic focus

Course ID: `beginner.scales`

Lead lesson: `beginner.scales.minor-pentatonic`

Supporting lessons:

- `beginner.scales.major-family`
- `beginner.scales.minor-blues`

Why selected: It tests root awareness, full-to-reduced diagrams, sequence validation, metronome work, more than one starting point, phrase application, and delayed memory.

Continuous project: Record or self-review a 30-second A minor pentatonic performance containing two contrasting phrases, intentional space, and a clear root-aware ending.

## 11. Phase 2 activity-engine boundary

The activity engine should be implemented outside `CatalogView.tsx`. CatalogView should select a lesson and hand its activity definition to a dedicated coach session component.

Recommended modules:

- `src/lesson-activities.ts` — activity and evidence types
- `src/lesson-validation.ts` — validation registry and result normalization
- `src/lesson-feedback.ts` — feedback and repair rules
- `src/lesson-templates.ts` — topic-specific activity generation
- `src/lesson-migration.ts` — legacy evidence interpretation
- `src/LessonCoach.tsx` — staged mobile lesson shell
- `src/LessonActivityRenderer.tsx` — activity-specific UI dispatch
- `src/lesson-activities.test.ts` — engine behavior tests
- `src/lesson-migration.test.ts` — preservation and false-mastery tests

### Minimum core types

- `LessonActivity`
- `ActivityAttempt`
- `ValidationStrategy`
- `ValidationResult`
- `AssistanceLevel`
- `PerformanceMetric`
- `RetryStrategy`
- `FeedbackRule`
- `RetentionChallenge`
- `MusicalApplication`
- `SelfAssessmentRubric`
- `RecordingEvidence`

### Required engine invariants

1. Reading can only create Introduced state.
2. Starting an activity can only create Attempted state.
3. Timer completion never implies success.
4. Structured self-assessment stores reported evidence, not app-verified evidence.
5. Assisted and independent attempts remain distinct.
6. Application and drill success remain distinct.
7. Retention requires a later timestamp/session.
8. Failed attempts generate or select a repair activity.
9. Successful diagnostics can skip basic instruction.
10. Unsupported or denied audio must select a valid fallback.
11. Duplicate submissions must be idempotent.
12. Active audio and recording resources must stop on exit.

## 12. Phase 2 migration boundary

The new evidence schema should be additive. Existing `CatalogProgress` remains readable while new per-skill/per-activity evidence is introduced.

Recommended high-level additions:

- Activity attempts keyed by stable activity ID
- Validation level and measured/reported/inferred fields
- Assistance level
- Tempo and clean repetition metrics
- Attempt and success counters
- Musical application evidence
- Recording reference
- Retention schedule and result
- Legacy-evidence flag

The migration should run through the existing profile migration path and include explicit tests that old flags do not create new independent or mastered states.

## 13. Course-dashboard gap

Courses are currently represented indirectly through lesson cards and level counts. A pilot course dashboard must add:

- Current skill outcome
- Already-demonstrated abilities
- Next recommended activity
- Weak prerequisite
- Recent attempt result
- Upcoming retention challenge
- Continuous musical project
- Honest journey estimate

Course project evidence must be derived from relevant lesson attempts, not a separate completion checkbox.

## 14. Phase 1 conclusion

The Learn redesign should proceed. The catalog and music engines are sufficiently mature; the missing layer is an activity-and-evidence runtime.

The most important immediate correction is to stop translating generic button presses into practical mastery. The three pilot courses provide the correct validation range:

- First Chords tests recorded and structured performance evidence.
- Fretboard Foundations tests reliable app verification.
- First Scales tests partial verification, assistance fading, and musical application.

The remaining catalog must not be mass-converted until these pilots have been implemented and manually experienced at 390 × 844 while holding a guitar.

