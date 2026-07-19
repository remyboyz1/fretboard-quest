# Phase 2.5 Pilot Refinement Report

## Decision

The three pilots have been refined, but Phase 3 is **not approved yet**. Automated and code-level acceptance is strong; the required real-person, real-guitar learning validation is still outstanding. Improvement and willingness to return cannot be truthfully inferred from TypeScript tests.

## Refinements implemented

### Less reporting, more playing

The generic repetition/tempo/stopping form was replaced by a quick post-attempt choice:

- Clean and steady
- One rough spot
- Not ready yet

Tempo comes from the assigned exercise and active playing duration is captured automatically. Only activity-specific questions remain, such as weak chord direction, root awareness, a second scale starting point, or one precise reflection. Pause clears the current attempt timer so idle time cannot count as playing.

### Fretboard retry spacing

An incorrect position now:

1. Displays the correct note.
2. Advances to unrelated positions.
3. Returns after two intervening questions.
4. Must be answered correctly before the round can finish.
5. Still appears in later independent and retention work.

This replaces immediate repetition and reduces screen-pattern memorization.

### Recording flow

- Supported browsers record locally.
- An interrupted recording does not erase lesson progress.
- Pausing safely cancels the active recorder.
- Unsupported browsers stay inside the lesson and use the same quick self-review; another app is not required.
- The UI explicitly labels an unrecorded take as reported, not measured.
- Recording evidence does not grant mastery by itself.

### Mastery integrity

The UI separates today's completion from mastery. The engine now requires all three evidence classes before mastery:

- successful independent activity;
- successful musical application;
- successful retention activity in a later session.

Mastery progression is monotonic, so an independent exercise after application cannot downgrade or overwrite application evidence. Navigation, mission screens, recordings, rapid button presses, old completion flags, and same-day retention cannot create mastery.

## Threshold review

### First Chords

| Stage            | Threshold                                        |
| ---------------- | ------------------------------------------------ |
| Diagnostic       | 4 clean G-C changes, 50 BPM, 20 seconds          |
| Silent placement | 6 clean placements, 25 seconds                   |
| String check     | 3 complete clean checks, 25 seconds              |
| Slow changes     | 8 clean changes, 60 BPM, 45 seconds              |
| Direction check  | 4 changes each way, 55 BPM, weak direction named |
| Independent      | 8 changes from memory, 60 BPM, 45 seconds        |
| Application      | 8-bar progression, 60 BPM, at least 32 seconds   |
| Retention        | 4 memory cycles in a later session, 60 BPM       |

These thresholds are demanding enough to expose stops but short enough for a beginner to retry without fatigue.

### Fretboard Foundations

| Stage            | Threshold                                                       |
| ---------------- | --------------------------------------------------------------- |
| Diagnostic       | 6 correct targets, >=80%, <=7 seconds average, >=3 strings      |
| Mixed strings    | 8 correct, >=85%, <=6 seconds, >=4 strings                      |
| Reduced markers  | 8 correct, >=85%, <=5.5 seconds, >=4 strings                    |
| Random regions   | 9 correct, >=85%, <=5 seconds, >=4 strings, all 3 regions       |
| Root application | 8 correct, >=90%, <=5.5 seconds, >=3 strings, >=2 regions       |
| Independent      | 9 correct, >=90%, <=5 seconds, >=4 strings, all 3 regions       |
| Retention        | 9 correct later, >=85%, <=5 seconds, >=4 strings, all 3 regions |

Accuracy, response time, strings, and fret regions are now enforced rather than merely labelled as measured.

### Minor Pentatonic Foundations

The pilot enforces root identification, separate ascending and descending checks, two starting points, diagram removal, phrase resolution, musical application, a 30-second recording target where recording is supported, and later-session recall. Timed playing minimums now prevent immediate form submission from satisfying scale drills.

## Dishonest-user test results

| Attempt                                      | Result                                                    |
| -------------------------------------------- | --------------------------------------------------------- |
| Navigate through mission/instruction screens | No mastery evidence                                       |
| Rapidly press attempt controls               | Minimum active duration fails                             |
| Pause and wait                               | Timer resets; idle time is excluded                       |
| Refresh during count-in                      | Count-in recovers and active timing starts afterward      |
| Leave and return                             | Saved lesson position and prior evidence remain           |
| Skip in-app recording when unsupported       | Self-review remains available, honestly labelled reported |
| Save a recording                             | Does not grant mastery                                    |
| Repeat only assisted/easy work               | Cannot satisfy independent + application chain            |
| Attempt retention on the same day            | Cannot grant mastery                                      |
| Attempt retention without application        | Cannot grant mastery                                      |
| Import legacy “mastered” flags               | Preserved as history; no new performance mastery          |

Structured self-report can never prove that a person physically played. The app therefore labels it as reported evidence, requires active time and multiple stages, and withholds mastery until independent, application, and delayed-retention evidence exist. Stronger physical verification would require reliable audio analysis, which is outside this refinement and is not falsely claimed.

## Pilot scoring matrix

The scores below are an **engineering/heuristic review**, not human learning-validation scores.

| Pilot            | Clarity | Playing time | Feedback | Adaptive | Friction | Application | Honesty | Improvement        | Replay value |   Provisional average |
| ---------------- | ------: | -----------: | -------: | -------: | -------: | ----------: | ------: | ------------------ | -----------: | --------------------: |
| First Chords     |       4 |            4 |        4 |        4 |        4 |           5 |       4 | Pending human test |            4 | 4.1 excluding pending |
| Fretboard        |       4 |            4 |        4 |        4 |        4 |           4 |       5 | Pending human test |            4 | 4.1 excluding pending |
| Minor Pentatonic |       4 |            4 |        4 |        4 |        4 |           5 |       4 | Pending human test |            4 | 4.1 excluding pending |

The prompt requires Improvement >=4. Because that column is pending, these provisional averages do not authorize Phase 3.

## Mobile findings for 390 x 844

- Primary actions and answer controls meet the 44 px minimum.
- The quick three-choice review removes numeric data-entry friction.
- Structured controls use a two-column mobile layout.
- Current instruction, assistance, validation, attempt count, and BPM are placed before the action.
- Fretboard questions and count-in use large central targets.
- Pause/resume and immediate feedback remain available.

A rendered device pass is still required to confirm that every activity fits without scrolling under the exact Android browser chrome, font scaling, and keyboard configuration.

## Manual UX protocol still required

Test each pilot with three people or three explicitly role-played sessions:

1. Struggling beginner: fail three times, use full help, report an unstable pulse, and report pain once.
2. Skilled learner: pass the diagnostic without hints and confirm the independent jump.
3. Honest learner: practice naturally for 15 minutes and measure the before/after target.

For improvement, use an actual before/after measure:

- Chords: clean G-C changes in 60 seconds at the same BPM.
- Fretboard: accuracy and average response time on a fresh randomized set.
- Pentatonic: clean ascending/descending runs plus a blind rubric comparison of the first and final phrase.

Record enjoyment, useful feedback, playing-time share, and willingness to return tomorrow. Phase 2.5 passes only when every category is >=3, each pilot averages >=4, Playing Time and Improvement are >=4, and the learner's objective before/after result improves.
