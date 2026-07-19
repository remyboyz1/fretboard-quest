# Curriculum audit and phased coverage

## Baseline audit

Before the catalog architecture, Learn contained six short rotating explanations, ten fretboard practice worlds, and independent theory and harmony labs. The exercise engines were useful, but the learning experience had no path/course/module hierarchy, lesson objectives, prerequisite graph, assessments, lesson persistence, bookmarks, search, filtering, or content validation. Opening content was not distinguished from demonstrating skill. Advanced theory appeared before beginner orientation, and coach goals did not select catalog material.

The six legacy explanations covered string numbering, half/whole steps, B–C and E–F, enharmonics, fret 12, and octave shapes. They were preserved educationally: the implemented foundation lessons expand the same concepts into guided, playing, recall, and musical-application work. The existing Theory Lab, Harmony Lab, and fretboard worlds remain available below the catalog.

## Phase 1 architecture delivered

- Typed path, level, course, module, lesson, section, exercise, assessment, prerequisite, objective, mastery, assignment, progress, bookmark, note, dependency, and recommendation models.
- Stable lesson IDs, centralized TypeScript curriculum data, skill dependencies, catalog validation, and automated broken-link/duplicate/content checks.
- Search and combined level/topic/duration filtering.
- Locked-lesson previews with a specific prerequisite explanation and route back to the prerequisite.
- Persistent viewed state, bookmarks, recently viewed IDs, practice/application evidence, mastery status, and review due date using schema v4.
- Safe migration from schemas v1–v3; existing mastery, sessions, settings, coach data, theory data, songs, and achievements remain intact.
- Four fully authored foundation lessons across two assessed courses. These are complete examples, not placeholders.

## Coverage after Phase 1

| Area                        | Current authored coverage                                          | Planned phase                      |
| --------------------------- | ------------------------------------------------------------------ | ---------------------------------- |
| Complete beginner           | Instrument orientation, string map, fret/pitch movement            | Phase 2 completes all five courses |
| Beginner                    | Natural-note landmarks and octave navigation                       | Phase 2                            |
| Advanced beginner           | Architecture only                                                  | Phase 2                            |
| Early/intermediate          | Existing interactive scale/harmony labs, not yet catalog courses   | Phase 3                            |
| Upper intermediate/advanced | Architecture only                                                  | Phase 4                            |
| Specialized genres          | Coach, rhythm, harmony, and improv tools exist; paths not authored | Phase 5                            |
| Placement/recommendations   | Existing onboarding diagnostic is separate from catalog dimensions | Phase 6                            |

## Quality findings to carry forward

- Theory and harmony engines are accurate local calculation tools but need sequenced lesson wrappers and assessments.
- Practice-session results are not yet attributed to catalog exercises; Phase 6 must connect session evidence to recall/mastery and adaptive review.
- The current diagnostic does not produce nine independent placement dimensions.
- No implemented lesson requires a microphone. Self-check remains the honest fallback for playing demonstrations.
- Offline behavior is strong because all catalog data and logic ship in the PWA bundle.

## Phase 2 coverage

Phase 2 now provides a sequential 19-course foundation catalog: five Complete Beginner courses, seven Beginner courses (including the existing natural-note course), and seven Advanced Beginner courses. More than 50 authored lessons cover instrument orientation and care, tuning, clean first sounds, beat and metronome work, open chords, chord colors and transitions, fretboard recall, theory, first scales, complete-song workflow, sixteenth-note rhythm, power chords, barre chords, five pentatonic positions, and ear-training foundations.

Every Phase 2 course ends with an assessment and every lesson includes a concise explanation, physical demonstration, guided task, playing task, recall task, original musical application, common mistakes, completion check, cross-session mastery requirement, and a valid prerequisite path. No lesson depends on copyrighted song material, network access, or microphone validation.

## Phase 3 coverage

Phase 3 adds all eight Early Intermediate and eight Intermediate courses, bringing the authored catalog above 100 lessons. The sequence connects major and natural-minor scales, triads, seventh chords, rhythm development, phrase-based improvisation, lead articulation, CAGED, complete fretboard mapping, triad voice leading, arpeggios, practical modes, functional harmony, genre rhythm, chord-change improvisation, and transcription-oriented ear training.

The progression deliberately teaches triads before arpeggios, major-scale function before modes, stable sixteenth-note control before intermediate grooves, and chord-tone identification before improvisation over changes. Every course has a retry assessment and every locked lesson retains a valid path back to its required foundation.

## Phase 4 coverage

Phase 4 completes seven Upper Intermediate and seven Advanced courses. It covers extended chords, drop-2 and shell voicings, advanced voice leading, harmonic/melodic minor choices, altered dominant language, intervallic lead playing, advanced groove, transcription, arrangement, chromatic harmony, multi-chorus improvisation, diagram-free visualization, integrated technique, composition, performance, and personal style.

Seven selectable capstones provide local planning entry points for an original song, full arrangement, changing-harmony improvisation, worship arrangement, multi-chorus blues, chord melody, or performance set. Every capstone requires goals, recordings, self-assessment, technical analysis, final performance, reflection, and a future plan.

## Migration plan

Schema v4 adds `catalogProgress`, `lessonBookmarks`, `lessonNotes`, and `recentlyViewedLessons`. Migration initializes these collections only when absent. It does not rewrite existing fretboard mastery or coach progress. Stable IDs must never be reused; future renamed lessons require an explicit old-ID-to-new-ID migration map.
