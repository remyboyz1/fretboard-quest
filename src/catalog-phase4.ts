import { course, type LessonSpec } from "./catalog-phase2";
import type { Course, SkillId, SkillLevelId } from "./catalog";

type AdvancedCourseSpec = {
  id: string;
  title: string;
  level: SkillLevelId;
  description: string;
  concepts: string;
  practice: string;
  application: string;
  skills: SkillId[];
  prerequisite: string;
};

function buildAdvancedCourse(spec: AdvancedCourseSpec): Course {
  const common = `${spec.id}.concepts`,
    integration = `${spec.id}.integration`;
  const lessons: LessonSpec[] = [
    {
      id: common,
      title: `${spec.title}: concepts and vocabulary`,
      objective: `explain, hear, and demonstrate ${spec.concepts}`,
      teach: `${spec.description} Study these sounds through their musical function: ${spec.concepts}. Name the target harmony, rhythm, or articulation before choosing a shape.`,
      play: spec.practice,
      apply: `Create a short original study that demonstrates two contrasting uses of ${spec.title.toLowerCase()}.`,
      mistakes: [
        "Adding complexity before function is clear",
        "Memorizing a shape without naming or hearing its role",
      ],
      skills: spec.skills,
      minutes: 14,
    },
    {
      id: integration,
      title: `${spec.title}: musical integration`,
      objective: `apply ${spec.title.toLowerCase()} across a complete musical form with controlled time and dynamics`,
      teach: `Integration means selecting only the vocabulary that serves the phrase, progression, arrangement, or performance. Plan an audible beginning, development, and resolution rather than displaying every available device.`,
      play: `Build the material in four-bar sections, join the sections without stopping, then record one complete no-restart take. ${spec.practice}`,
      apply: spec.application,
      mistakes: [
        "Using every device in every bar",
        "Restarting instead of practicing recovery and form",
      ],
      skills: [...spec.skills, "performance"],
      minutes: 16,
    },
  ];
  return course(
    spec.id,
    spec.title,
    spec.level,
    spec.description,
    lessons,
    spec.prerequisite,
  );
}

const specs: AdvancedCourseSpec[] = [
  {
    id: "upper.chords",
    title: "Advanced Chord Vocabulary",
    level: "upper-intermediate",
    description:
      "Choose extensions and compact voicings from harmonic function.",
    concepts:
      "major/minor 6, major/minor 9, dominant 9/13, add9, sus2/sus4, slash chords, altered dominants, shell and drop-2 voicings, chord extensions, and omitted tones",
    practice:
      "Build each quality from its formula, reduce it to essential guide tones, and voice-lead ii–V–I on two string sets.",
    application:
      "Revoice an original verse with shells and its chorus with wider drop-2 colors.",
    skills: ["chords", "theory", "ear"],
    prerequisite: "intermediate.ear.progression-rhythm",
  },
  {
    id: "upper.voice-leading",
    title: "Advanced Voice Leading",
    level: "upper-intermediate",
    description: "Control each voice through complex chord movement.",
    concepts:
      "guide-tone thirds/sevenths, common tones, nearest voicings, inversions, drop-2 movement, triad pairs, and introductory chord melody",
    practice:
      "Write every voice of a four-chord progression and keep common tones while moving other voices by the smallest useful interval.",
    application:
      "Harmonize an original melody twice: once with compact guide-tone shells and once as chord melody.",
    skills: ["chords", "triads", "theory"],
    prerequisite: "upper.chords.integration",
  },
  {
    id: "upper.scales",
    title: "Advanced Scale Choices",
    level: "upper-intermediate",
    description:
      "Select scale color from chord function rather than isolated patterns.",
    concepts:
      "harmonic minor, melodic minor and their practical modes, altered, Lydian dominant, diminished, whole-tone, and chromatic approaches",
    practice:
      "Compare one dominant chord under four scale choices, isolate each defining tension, and resolve it to a named target.",
    application:
      "Write lines through ii–V–i and altered V–I where every chromatic note has a documented destination.",
    skills: ["scales", "theory", "improvisation"],
    prerequisite: "upper.voice-leading.integration",
  },
  {
    id: "upper.lead",
    title: "Advanced Lead Guitar",
    level: "upper-intermediate",
    description:
      "Develop position-independent vocabulary and intentional articulation.",
    concepts:
      "intervallic playing, string skipping, sequence variation, double stops, pedal tones, legato, hybrid picking, economy picking, controlled speed, and articulation",
    practice:
      "Move one motif through three octaves and perform it with alternate, legato, hybrid, and economy approaches at clean logged tempos.",
    application:
      "Compose a solo section contrasting stepwise, intervallic, and double-stop phrases without losing motif identity.",
    skills: ["technique", "improvisation", "fretboard"],
    prerequisite: "upper.scales.integration",
  },
  {
    id: "upper.groove",
    title: "Advanced Rhythm and Groove",
    level: "upper-intermediate",
    description: "Layer syncopation while preserving an audible pulse.",
    concepts:
      "polyrhythm introduction, displacement, odd groupings in 4/4, advanced syncopation, ghost notes, funk muting, neo-soul and gospel rhythm, advanced 6/8, and layered parts",
    practice:
      "Accent groups of three and five over 4/4, then apply short voicings and ghost notes without moving the quarter-note pulse.",
    application:
      "Arrange two complementary guitar layers for an original 6/8 or sixteenth-note groove.",
    skills: ["rhythm", "chords", "repertoire"],
    prerequisite: "upper.lead.integration",
  },
  {
    id: "upper.ear",
    title: "Advanced Ear Training",
    level: "upper-intermediate",
    description: "Transcribe harmony and form in deliberate listening passes.",
    concepts:
      "extended chords, inversions, modulation, secondary dominants, modes, melody, chords, bass lines, and multi-bar rhythm transcription",
    practice:
      "Use separate passes for form/pulse, bass, guide tones, quality, extensions, melody, and detailed rhythm; verify only after committing an answer.",
    application:
      "Produce and perform a lead sheet for an original eight-bar recording after a delayed listening session.",
    skills: ["ear", "theory", "repertoire"],
    prerequisite: "upper.groove.integration",
  },
  {
    id: "upper.arrangement",
    title: "Arrangement",
    level: "upper-intermediate",
    description: "Choose guitar roles for solo, vocalist, and band contexts.",
    concepts:
      "solo guitar, vocalist support, band space, frequency conflicts, voicing choice, combined rhythm/lead, intros, outros, dynamics, and fills",
    practice:
      "Arrange one progression for solo guitar, singer duo, and full band, reducing density as the imagined ensemble grows.",
    application:
      "Perform a complete arrangement with planned intro, section contrast, fills only in available space, and a rehearsed ending.",
    skills: ["repertoire", "rhythm", "performance"],
    prerequisite: "upper.ear.integration",
  },
  {
    id: "advanced.harmony",
    title: "Complete Harmonic Understanding",
    level: "advanced",
    description: "Analyze and create coherent chromatic harmony.",
    concepts:
      "secondary dominants, modal interchange, borrowed chords, tritone substitutions, diminished passing chords, altered dominants, substitutions, reharmonization, modulation, pivot chords, chromatic harmony, and voice-leading analysis",
    practice:
      "Reharmonize one diatonic progression three ways and annotate bass, guide-tone, melody, and functional consequences.",
    application:
      "Harmonize an original melody in two contrasting ways and modulate through a defensible pivot.",
    skills: ["theory", "chords", "songwriting"],
    prerequisite: "upper.arrangement.integration",
  },
  {
    id: "advanced.improv",
    title: "Advanced Improvisation",
    level: "advanced",
    description: "Control tension and narrative across changing harmony.",
    concepts:
      "playing through changes, guide-tone lines, enclosures, chromatic approaches, upper-structure triads, triad pairs, outside playing, tension/resolution, motivic, rhythmic, thematic, and multi-chorus development",
    practice:
      "Write a guide-tone line, add accountable enclosures, then develop one motif through three choruses with a planned climax.",
    application:
      "Record a multi-chorus solo whose outside passage and final thematic return are clearly audible.",
    skills: ["improvisation", "arpeggios", "triads"],
    prerequisite: "advanced.harmony.integration",
  },
  {
    id: "advanced.visualization",
    title: "Advanced Fretboard Visualization",
    level: "advanced",
    description: "See harmonic options from any location without fixed shapes.",
    concepts:
      "instant intervals and chord tones, multiple scale choices, superimposed triads, guide-tone lines, distant-position connection, multiple octaves, and any-key playing",
    practice:
      "From random roots, locate intervals and guide tones in four directions, then carry one idea through three octaves and distant regions.",
    application:
      "Perform an original line in all twelve keys without returning to one default starting shape.",
    skills: ["fretboard", "theory", "improvisation"],
    prerequisite: "advanced.improv.integration",
  },
  {
    id: "advanced.technique",
    title: "Advanced Technique",
    level: "advanced",
    description: "Connect demanding technique to sound and phrase purpose.",
    concepts:
      "high-speed alternate picking, advanced legato, sweep and economy picking, hybrid picking, string skipping, controlled tapping, harmonics, slide articulation, and advanced bending/vibrato",
    practice:
      "Test short clean bursts for each technique, log tempo/tension, and stop when articulation or muting degrades.",
    application:
      "Write an eight-bar study using three advanced techniques because their attack, sustain, or register serves the music.",
    skills: ["technique", "performance", "improvisation"],
    prerequisite: "advanced.visualization.integration",
  },
  {
    id: "advanced.composition",
    title: "Composition and Songwriting",
    level: "advanced",
    description: "Develop and revise complete original material.",
    concepts:
      "progressions, melody, motifs, form, harmonic rhythm, riffs, hooks, tension, contrast, modulation, arrangement, and revision",
    practice:
      "Generate one progression, motif, and riff; develop three variants; then map their roles across a complete form.",
    application:
      "Record version one, document keep/cut/clarify/develop decisions, and produce a demonstrably revised version two.",
    skills: ["songwriting", "theory", "repertoire"],
    prerequisite: "advanced.technique.integration",
  },
  {
    id: "advanced.performance",
    title: "Advanced Performance",
    level: "advanced",
    description: "Prepare and review resilient no-restart performances.",
    concepts:
      "setlists, endurance, stage and mistake recovery, click/tracks, dynamics, band communication, mock performance, recording review, and journaling",
    practice:
      "Run a timed mini-set with transitions, count-ins, tuning points, planned errors, recovery landmarks, cues, and no restarts.",
    application:
      "Record a complete mock set and create three evidence-based corrective practice tasks from the review.",
    skills: ["performance", "repertoire", "rhythm"],
    prerequisite: "advanced.composition.integration",
  },
  {
    id: "advanced.style",
    title: "Personal Style Development",
    level: "advanced",
    description: "Transform influences into a documented personal vocabulary.",
    concepts:
      "influences, phrasing analysis, personal vocabulary, genre combination, tone, rhythmic and melodic identity, original solos, and portfolio creation",
    practice:
      "Analyze influence traits by interval, rhythm, articulation, harmony, and form; transform one trait at a time inside original phrases.",
    application:
      "Curate and record three contrasting original works with reflection, revision evidence, and a future development plan.",
    skills: ["performance", "improvisation", "songwriting"],
    prerequisite: "advanced.performance.integration",
  },
];

export type CapstoneProject = {
  id: string;
  title: string;
  brief: string;
  evidence: string[];
  suggestedWeeks: number;
};
export const capstoneProjects: CapstoneProject[] = [
  [
    "original-song",
    "Record a complete original song",
    "Compose, arrange, rehearse, and record an original piece.",
  ],
  [
    "full-arrangement",
    "Arrange and perform a full song",
    "Create a complete original arrangement plan without copying tabs or lyrics.",
  ],
  [
    "complex-improv",
    "Improvise over changing harmony",
    "Record a multi-chorus improvisation with chord-tone analysis.",
  ],
  [
    "worship-arrangement",
    "Create a worship guitar arrangement",
    "Build a dynamic vocalist-aware arrangement with number-system notes.",
  ],
  [
    "blues-choruses",
    "Create a multi-chorus blues solo",
    "Develop call/response, targeting, and a clear solo arc.",
  ],
  [
    "chord-melody",
    "Build a chord-melody arrangement",
    "Harmonize an original melody using voice-led chord voicings.",
  ],
  [
    "performance-set",
    "Record a multi-song performance set",
    "Prepare and perform a no-restart set with recovery and review.",
  ],
].map(([id, title, brief]) => ({
  id,
  title,
  brief,
  suggestedWeeks: 4,
  evidence: [
    "Plan and practice goals",
    "Local recordings",
    "Self-assessment and technical analysis",
    "Final performance",
    "Reflection and future improvement plan",
  ],
}));

export const phase4Courses: Course[] = specs.map(buildAdvancedCourse);
