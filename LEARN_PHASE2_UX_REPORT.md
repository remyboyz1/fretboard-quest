# Phase 2 Pilot UX and Acceptance Report

## Scope

Phase 2 changes only the three requested pilot experiences:

- First Chords
- Fretboard Foundations
- Minor Pentatonic Foundations

The rest of the learning catalog continues to use the existing lesson experience.

## What is implemented

- A persisted lesson-attempt state machine with pause, resume, count-in recovery, retry, repair, independent challenge, musical application, completion-today, and retention-scheduled states.
- A decision engine that can retry, reduce tempo, restore or remove assistance, open repair work, advance, schedule retention, or stop safely when pain is reported.
- Three topic-specific pilot sequences rather than one generic lesson template.
- App-verified fretboard answers, including stored accuracy and response time and immediate repetition of missed positions.
- Structured performance evidence for chord and scale work.
- Local browser recording when microphone permission and MediaRecorder support are available, plus an honest external-recorder fallback.
- A required recording review rubric. A recording alone never grants mastery.
- Assistance fading, diagnostic skipping, musical application, project evidence, and delayed retention.
- Migration defaults that preserve existing catalog progress without converting old completion flags into new evidence.

## Automated acceptance results

- 14 test files pass.
- 122 tests pass.
- Production TypeScript and Vite build passes.
- Tests cover false mastery prevention, assistance versus independence, musical application, later-session retention, repair routing, tempo reduction, pain-safe stopping, migration behavior, recording-duration targets, and distinct pilot structures.

## Mobile code audit (390 x 844 target)

- Primary controls are at least 44 px high.
- The current instruction, assistance, validation type, attempt number, and tempo are kept visible near the top.
- Count-in and fretboard answer controls use large thumb targets.
- Mobile structured evidence uses a compact two-column layout to reduce scrolling.
- Pause is available throughout an active lesson.
- The microphone recorder is cancelled when the coach unmounts or the learner pauses.

## Honest validation status

The implementation and automated acceptance checks are complete, but Phase 2 is **not yet certified as fully complete** under the prompt's definition of done. A human learner holding a guitar must still complete all three pilots on a real 390 x 844 Android viewport. This environment cannot play guitar, judge whether the learner became measurably better, or honestly answer the subjective manual questions on the learner's behalf.

The following must therefore be recorded during device testing:

1. Did it feel like a lesson rather than a slideshow?
2. Did it make the learner pick up the guitar?
3. Did feedback adapt after weak and strong attempts?
4. Was the feedback useful?
5. Did assistance visibly fade?
6. Was musical application unavoidable?
7. Was retention scheduled?
8. Could mastery be falsely earned?
9. Would the learner use the lesson again?
10. Was the learner measurably better after 15 minutes?

## Recommended manual test order

1. First Chords: intentionally fail the same transition three times, verify repair, then finish the progression and recording review.
2. Fretboard Foundations: answer several positions incorrectly, confirm they repeat, then verify marker-free independent recall.
3. Minor Pentatonic Foundations: use the diagram first, then verify root-only and memory stages, two starting points, phrase creation, and the 30-second recording target.
4. During each pilot, refresh during count-in, navigate away during an attempt, return, pause, background the app, and resume.
5. Advance the device clock only in a disposable test profile or wait until the displayed retention time; verify mastery is unavailable before the later-session retention check.
