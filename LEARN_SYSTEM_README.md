# Fretboard Quest Learn System

This document describes the current Learn system, the work completed across its development phases, how lesson mastery works, what is stored locally, and the technical limitations that remain.

## 1. Purpose

Learn is the structured education area of Fretboard Quest. It combines a complete beginner-to-advanced curriculum with interactive scale, chord, and fretboard tools. Its job is to answer four questions:

1. What should I learn next?
2. Why does it matter musically?
3. How do I demonstrate that I understand it?
4. What prerequisite should I repair when I am not ready?

The system is local-first. Curriculum data, progress, bookmarks, personal notes, mastery evidence, recommendations, and review dates are stored on the device. It does not require paid APIs, accounts, cloud storage, or copyrighted tabs and lyrics.

## 2. Main Learn navigation

Learn is divided into four persistent, mobile-friendly areas:

- **My Path** — sequenced courses, lessons, assessments, saved lessons, and capstones.
- **Scales** — interactive scale and interval exploration on the fretboard.
- **Chords** — chord construction, triads, inversions, and voice-leading work.
- **Fretboard** — ten progressively unlocked fretboard-learning worlds.

The global Back and Home controls remain available above Learn, while the bottom navigation provides direct access to Home, Learn, Practice, Songs, Progress, and Settings.

## 3. Curriculum architecture

The original collection of short explanations was expanded into a typed curriculum system. The model now includes:

- Skill levels
- Learning paths
- Courses
- Modules
- Lessons
- Learning objectives
- Prerequisites
- Explanations and demonstrations
- Guided, playing, and recall exercises
- Musical applications
- Common mistakes
- Completion checks
- Mastery requirements
- Course assessments
- Retry lesson links
- Review dates
- Capstone projects

Stable IDs connect prerequisites, next lessons, saved progress, bookmarks, notes, and review scheduling. Automated catalog validation checks duplicate IDs, missing objectives, empty modules, missing exercises, broken prerequisites, missing next-lesson links, prerequisite cycles, and invalid assessment retry links.

## 4. Curriculum coverage

### Phase 1 — Foundation architecture

Phase 1 introduced the course/module/lesson hierarchy, prerequisite graph, catalog validation, search, filters, persistent lesson state, bookmarks, personal notes, recently viewed lessons, mastery evidence, and safe schema migration.

The original educational ideas—string numbering, half and whole steps, B–C and E–F, enharmonic notes, the fret-12 octave, and octave shapes—were preserved and expanded into complete lessons.

### Phase 2 — Complete beginner through advanced beginner

Phase 2 delivered a sequential 19-course foundation catalog with more than 50 lessons across:

- Guitar orientation, care, and string numbering
- Tuning and clean first sounds
- Beat, pulse, and metronome foundations
- Open chords and chord transitions
- Chord colors and basic harmony
- Natural-note fretboard recall
- Half steps, whole steps, and note spelling
- First scales and pentatonic positions
- Complete-song workflow
- Sixteenth-note rhythm
- Power chords and barre chords
- Introductory ear training

### Phase 3 — Early intermediate and intermediate

Phase 3 added 16 courses and brought the catalog beyond 100 lessons. Topics include:

- Major and natural-minor scales
- Triads and seventh chords
- Phrase-based improvisation
- Lead-guitar articulation
- CAGED organization
- Complete fretboard mapping
- Triad voice leading
- Arpeggios
- Practical modes
- Functional harmony
- Genre rhythm
- Improvisation over chord changes
- Transcription-oriented ear training

The sequence deliberately teaches foundations before dependent concepts—for example, triads before arpeggios and major-scale function before modes.

### Phase 4 — Upper intermediate and advanced

Phase 4 added 14 courses covering:

- Extended chords
- Drop-2 and shell voicings
- Advanced voice leading
- Harmonic and melodic minor choices
- Altered dominant language
- Intervallic lead playing
- Advanced groove and transcription
- Arrangement and chromatic harmony
- Multi-chorus improvisation
- Diagram-free fretboard visualization
- Integrated technique
- Composition
- Performance preparation
- Personal musical style

Seven capstone templates support an original song, full arrangement, changing-harmony improvisation, worship arrangement, multi-chorus blues, chord melody, or complete performance set.

## 5. My Path

My Path is the guided curriculum surface. It includes:

- A recommended starting or continuing lesson
- Up to three unlocked next steps
- A beginner-to-advanced level roadmap
- Per-level mastered lesson counts
- Bookmarked lessons
- Recently viewed lessons
- Locked lesson previews
- A direct link to the missing prerequisite
- Browse and Capstone views

### Browse lessons

The full catalog can be searched and filtered by:

- Text query
- Skill level
- Topic
- Duration
- Microphone requirement

Catalog cards show level, duration, skills, current status, lock state, and whether previewing is available.

### Lesson anatomy

Every authored lesson contains:

1. A measurable learning objective
2. A “why it matters” explanation
3. Explanation, demonstration, and common-mistake sections
4. Guided guitar work
5. Playing work
6. Recall evidence
7. A musical application
8. A completion check
9. Personal notes stored locally
10. Prerequisite and next-lesson relationships

## 6. Lesson mastery and automatic progression

Opening or reading a lesson is not treated as mastery. A lesson requires four types of evidence:

- Guided work completed
- Playing work completed
- Musical application completed
- Two successful recall records

The completion section now displays all four requirements as a visible checklist. Completed requirements turn green, and clean recall displays `0/2`, `1/2`, or `2/2`.

Lesson states progress through:

- Not started
- Introduced
- Practicing
- Familiar/strong
- Mastered
- Review due

When the final mastery requirement is recorded, Learn now automatically opens the lesson’s explicit `nextLessonId`. If a lesson does not define an explicit link, it advances to the next lesson in catalog order. Completing the final catalog lesson returns the learner to the path view.

This fixes the earlier behavior where a lesson could become mastered without taking the learner forward.

## 7. Prerequisites and review

Required prerequisites are checked against demonstrated mastery, not merely whether a lesson was opened. A locked lesson can still be previewed, but Learn explains the missing foundation and offers an **Open prerequisite** action.

Mastered lessons receive a future review date. Lessons with weaker evidence receive an earlier review date. Review-due data also feeds the Progress system and adaptive practice recommendations.

## 8. Lesson persistence

The following lesson information is stored locally:

- Viewed state
- Mastery status
- Guided-work completion
- Playing-work completion
- Musical-application completion
- Recall count
- Assessment result
- Best tempo and accuracy, where available
- Confidence
- Successful session count
- Last demonstrated date
- Review due date
- Bookmarks
- Personal lesson notes
- Recently viewed lesson IDs
- Capstone plan status

Schema migration initializes missing Learn collections without overwriting earlier fretboard mastery, practice sessions, songs, coach preferences, or achievements.

## 9. Scales and Interval Lab

The Scales area provides a locally calculated interactive fretboard. The user can change:

- Root key
- Scale type
- Note-name labels
- Scale-degree labels
- Suggested finger labels
- Hidden-label testing
- Visible fret window
- Exercise pattern

Scale facts show the formula, notes, and number of root positions across the selected fret range. Exercises include ascending, descending, thirds, groups of three, and phrase-oriented patterns.

### Permanent root-note identification

Root notes are now visually different from every other scale tone:

- **Gold with a strong double outline** — root notes
- **Blue with a lighter outline** — other scale tones

A visible legend always names the root, such as `Root · A`. Root positions are also announced as “root note” through accessible labels, so the distinction does not depend only on color.

Example: the root of **A minor** is **A**. Every A position on the displayed fretboard uses the gold root treatment.

The distinction remains active when labels show note names, degrees, fingerings, or are hidden for testing.

## 10. Chords and Harmony Lab

The Chords area calculates harmony locally and supports:

- Chord formulas and chord tones
- Fretboard chord-tone positions
- Triad voicings and inversions
- Voice-leading comparison
- Common-tone preservation
- Progression movement analysis
- Practical chord-tone identification

Note spelling follows the global sharps/flats/both preference. Fret range also affects the positions available to harmony and scale tools.

## 11. Fretboard worlds

The Fretboard area contains ten progressive worlds:

1. Open Strings
2. Natural Notes — Frets 0–4
3. Natural Notes — Frets 5–8
4. Natural Notes — Frets 9–12
5. Full Natural Fretboard
6. Sharps & Flats
7. Chromatic Fretboard
8. Octave Mastery
9. Speed Recognition
10. Fretboard Master

Worlds unlock from actual progress. Available worlds launch the appropriate note-naming, zone, or octave practice configuration. Locked worlds explain that prerequisite mastery must be built first.

## 12. Personalization

Learn responds to profile settings:

- **Note spelling** changes scale, chord, theory, and fretboard labels.
- **Fret range** changes available positions and visible navigation.
- **Left-handed mode** reverses the fretboard orientation.
- **Fret markers** can be hidden to reduce landmark dependence.
- **Experience** affects diagnostic depth when the foundation check is retaken.
- **Instrument** changes acoustic/electric technique guidance in generated practice.
- **Goals, styles, and self-assessment** influence starting-path and practice recommendations.
- **Large text, contrast, and reduced motion** apply through global accessibility settings.

## 13. Connection to Practice and Progress

Lesson exercises can launch the relevant fretboard practice mode. Learn data also contributes to:

- Skill-area progress scores
- Mastered lesson counts
- Retention and review-due analysis
- Weakness recommendations
- Milestone history
- Adaptive Practice Now prioritization
- Next-best-action coaching

The distinction between viewed, practiced, strong, and mastered prevents reading a lesson from artificially inflating overall guitar ability.

## 14. Capstones

Capstone projects are locally managed evidence plans rather than automatic microphone judges. Each capstone can require:

- A written goal
- Practice recordings
- Self-assessment
- Technical analysis
- A final performance
- Reflection
- A future improvement plan

This keeps advanced assessment honest within browser limitations.

## 15. Browser and assessment limitations

- The app cannot reliably judge complex chord quality from a browser microphone.
- Pitch detection is most reliable for one clean note in a quiet room.
- Playing quality, tension, dynamics, tone, and musical phrasing still require honest self-assessment.
- Microphone permission is requested only when a microphone feature is explicitly started.
- No microphone is required to read or complete the main curriculum.
- Notifications cannot be guaranteed while the browser or installed PWA is fully closed.
- Local progress does not automatically synchronize across devices.

## 16. Offline and privacy behavior

All curriculum content and music-theory calculations ship with the PWA. Learn does not send lesson notes, progress, recordings, or profile information to a server. Progress can be exported as a local JSON backup from Settings.

Audio recordings are stored separately in local IndexedDB. Reset Everything removes recording blobs as well as lesson, practice, song, and progress metadata.

## 17. Quality assurance

The Learn work is covered by automated checks for:

- Curriculum structure
- Unique lesson IDs
- Valid prerequisites
- Valid next-lesson links
- Missing course assessments
- Retry lesson references
- Prerequisite cycles
- Required lesson interactions
- Required musical applications
- Mastery evidence rules
- Search and filter combinations
- Complete phase coverage
- Capstone evidence requirements
- Automatic next-lesson resolution

At the time of this document, the complete application suite contains **110 passing tests**, and the TypeScript production build succeeds.

## 18. Primary implementation files

- `src/CatalogView.tsx` — path, browse, lessons, completion evidence, and navigation
- `src/catalog.ts` — base curriculum types, data, mastery logic, and validation
- `src/catalog-phase2.ts` — beginner and advanced-beginner expansion
- `src/catalog-phase3.ts` — early-intermediate and intermediate expansion
- `src/catalog-phase4.ts` — upper-intermediate, advanced, and capstone expansion
- `src/App.tsx` — Learn navigation, Scales Lab, Chords Lab, and Fretboard worlds
- `src/theory.ts` — scale calculations and exercises
- `src/harmony.ts` — chord, triad, inversion, and voice-leading calculations
- `src/engine.ts` — profile, mastery, fretboard questions, and unlock state
- `src/store.ts` — migration and local persistence
- `src/catalog.test.ts` — curriculum and lesson-flow QA
- `src/style.css` — responsive Learn, catalog, scale, chord, and fretboard presentation

## 19. Safe extension rules

Future Learn work should preserve these rules:

1. Never reuse a retired lesson ID for different content.
2. Add an explicit migration when renaming a stable lesson ID.
3. Validate every new prerequisite and next-lesson link.
4. Do not mark reading or opening as mastery.
5. Keep musical application and cross-session recall evidence.
6. Avoid copyrighted tabs and lyrics.
7. Keep core curriculum and theory logic available offline.
8. Be explicit when browser audio cannot provide authoritative assessment.
9. Preserve existing progress during schema changes.
10. Test the 390×844 mobile layout before release.

