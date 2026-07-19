# Fretboard Quest — Phase 4 README

## Overview

Phase 4 turns the existing Progress area into **My Guitar Journey**: a local-first dashboard that remembers demonstrated skills, practice history, identity, goals, reflections, records, reviews, capstones, and long-term growth.

No lesson engine or curriculum framework was added. Phase 4 reads the evidence already produced by lessons, practice sessions, songs, recordings, retention checks, goals, journal entries, and capstones.

## My Guitar Journey

The default Progress view now shows:

- Guitar identity
- Current academy level
- Total focused practice time
- Active days this week
- Retention due
- Evidence-based milestone count
- Local practice story
- Recommended next action
- Current goals
- Current specialized path
- Current capstone
- Monthly summary
- Personal records
- Recent milestones
- Honest readiness scores
- 28-day consistency heatmap
- Fretboard, rhythm, and lead-guitar skill trees

Dashboard widgets can be enabled or hidden. Widget preferences are stored in the local learner profile and migrated safely for existing users.

## Guitar identity

Identity is derived from the learner’s saved goals and preferred styles. Examples include:

- Worship Guitarist
- Blues Player
- Lead Guitarist
- Songwriter
- Future Performer
- Developing Guitarist

Identity language describes current development rather than assigning a permanent label.

## Timeline and milestones

The History view now uses meaningful evidence-based milestones instead of page activity.

Examples:

- First lesson mastered
- Open-string map learned
- First chord
- First song
- First barre chord
- First solo
- First independent performance
- First musical application
- First later-session retention
- Ten retention reviews
- First ten practice hours
- First capstone
- First composition

Opening pages and clicking navigation do not unlock milestones.

## Personal records

Records are calculated locally from fretboard sessions, lesson attempts, tempo records, retention evidence, and practice history:

- Fastest note recall
- Highest accuracy
- Longest practice session
- Best metronome tempo
- Retention reviews completed
- Days practiced this month
- Longest independent performance

The app reports only metrics available in stored evidence. It does not claim to measure tone or musical quality automatically.

## Weekly and monthly reviews

The Reviews view generates both summaries locally.

Each review includes:

- Focused minutes
- Active days
- Sessions
- Retention completed
- Lessons mastered
- Strongest area
- Weakest area
- Biggest practice emphasis
- Most practiced genre
- Highlight
- Supportive recommendation

Messaging is momentum-based and never punishes inactivity or a broken streak.

## Skill trees

Skill trees currently cover:

### Fretboard

- Open strings
- Natural notes
- Accidentals
- Octaves
- Intervals
- Root mapping
- Chord tones
- Full-neck mastery

### Rhythm

- Quarter notes
- Eighth notes
- Sixteenth notes
- Syncopation
- Groove
- Polyrhythm

### Lead Guitar

- Pentatonics
- Phrasing
- Bends
- Vibrato
- Chord-tone targeting
- Modal playing
- Advanced improvisation

Nodes show locked, in-progress, mastered, or retention-due states using real catalog progress.

## Goals

The existing measurable goal system remains available inside My Guitar Journey. Learners can:

- Create an outcome
- Set a numerical target
- Record progress
- Mark completion
- Launch practice directly

The dashboard summarizes current goals and connects them to recommendations.

## Practice heatmaps and analytics

The Analytics view includes:

- Annual practice heatmap
- 30-day practice-time chart
- Skill distribution
- Existing accuracy history
- Practice-time ranges
- Retention and readiness evidence
- Genre distribution in monthly reviews

Charts use responsive native HTML and CSS. No chart library or cloud analytics package is loaded.

## Guitar journal

The Journal view stores locally:

- Today’s win
- Current challenge
- Next small action
- Entry date

Past reflections are displayed in reverse chronological order. Existing journal data is preserved.

## Capstone showcase

The Showcase view displays completed capstones with:

- Completion record
- Date available in the current capstone model
- Related local recordings
- Skills used

If no showcase entry exists, the learner can navigate directly to capstones.

The current capstone schema stores `startedAt` and status, but not a dedicated completion timestamp, reflection, or notes. Completed capstones therefore use the best historical date currently available. A future schema migration can add richer showcase metadata without changing lesson mastery.

## My Practice Story

The app generates a local narrative using the first and latest milestones, total focused minutes, and retention count.

If evidence is still limited, it gives a neutral invitation to begin rather than pretending progress exists.

## Smart notifications

The existing optional reminder system now includes:

- Scheduled practice reminders
- One optional gentle follow-up
- Weekly review availability
- Monthly journey-summary availability
- Retention-ready reminder wording

Notifications remain:

- Disabled until explicitly enabled
- Permission-based
- Quiet-hours-aware
- Local
- Non-punitive
- Limited while the app is open or resumed

Browser limitation: a local web app cannot guarantee notifications while fully closed. iPhone web notifications generally require installing the PWA to the Home Screen.

## Accessibility

Phase 4 uses the app’s existing:

- Large-text mode
- High-contrast theme
- Reduced-motion preference
- Keyboard-accessible buttons and controls
- Semantic headings
- Tab roles and selected states
- Text alternatives for chart values through labels and tooltips

Mobile tabs scroll horizontally to preserve usable thumb targets at the 390 × 844 target.

## Performance

The Journey and analytics interface is lazy-loaded.

Production output now includes a separate `ProgressSystem` chunk of approximately 31 kB uncompressed instead of placing the entire dashboard into the startup bundle.

No third-party charting or analytics library was added. The PWA service worker precaches the lazy chunk for offline use.

The main bundle still reports a non-blocking size warning at approximately 505 kB. Additional route-level splitting remains useful future work.

## Data and privacy

All Phase 4 calculations use local profile data:

- Practice sessions
- Lesson attempts
- Catalog progress
- Retention timestamps
- Tempo records
- Fretboard accuracy and response time
- Goals
- Journal entries
- Song projects
- Recordings metadata
- Capstone plans
- Preferences

No cloud analytics, tracking pixels, remote recommendation service, or paid API was added.

## Main files

- `src/journey.ts` — Journey analytics, milestones, reviews, records, identity, skill trees, story, heatmaps, and showcase data
- `src/ProgressSystem.tsx` — Journey dashboard and Phase 4 views
- `src/reminders.ts` — Optional reminder scheduling
- `src/App.tsx` — Lazy route integration and local notification checks
- `src/engine.ts` — Persistent widget preferences
- `src/store.ts` — Existing-profile migration defaults
- `src/journey.test.ts` — Journey engine tests
- `src/reminders.test.ts` — Notification scheduling tests

## Validation

- 17 test files pass.
- 147 tests pass.
- Production TypeScript build passes.
- Vite production build passes.
- The Journey dashboard is code-split.
- PWA manifest, service worker, and offline precache are generated.

Tests cover:

- Milestone generation
- Evidence-only milestone unlocking
- Weekly review generation
- Monthly review generation
- Skill-tree states
- Personal records
- Annual heatmaps
- Guitar identity
- Practice stories
- Local practice totals
- Monthly notification timing
- Reminder opt-out behavior
- Widget migration
- All earlier lesson, mastery, migration, recommendation, placement, and catalog tests

## Honest limitations

- Historical practice data cannot be reconstructed if it was never recorded.
- Self-reported lesson evidence remains labelled as self-reported.
- Browser recording support varies.
- Browser notifications cannot be guaranteed while the app is closed.
- Genre analytics depend on catalog genre tags and demonstrated lesson progress.
- Capstones need a future schema field for a precise completion date and dedicated showcase reflection.
- Real improvement still requires physical guitar validation; analytics summarize evidence and do not replace listening or teaching judgment.
