import type { Course, Lesson, Module, SkillId, SkillLevelId } from "./catalog";
import type { Mode } from "./engine";

export type LessonSpec = {
  id: string;
  title: string;
  objective: string;
  teach: string;
  play: string;
  apply: string;
  mistakes: string[];
  skills: SkillId[];
  mode?: Mode;
  minutes?: number;
};

export function authoredLesson(
  spec: LessonSpec,
  level: SkillLevelId,
  prerequisite?: string,
  nextLessonId?: string,
): Lesson {
  return {
    id: spec.id,
    title: spec.title,
    level,
    duration: spec.minutes ?? 9,
    objective: {
      id: `objective.${spec.id}`,
      statement: spec.objective,
      skill: spec.skills[0],
    },
    whyItMatters: `${spec.teach} This skill makes real practice safer, clearer, and more musical.`,
    prerequisites: prerequisite
      ? [
          {
            lessonId: prerequisite,
            reason: `Complete ${prerequisite.split(".").at(-1)?.replaceAll("-", " ")} first so this lesson builds on demonstrated control.`,
          },
        ]
      : [],
    sections: [
      { kind: "explanation", title: "How it works", content: spec.teach },
      { kind: "demonstration", title: "Watch your hands", content: spec.play },
      {
        kind: "mistakes",
        title: "Reset when this happens",
        content: `${spec.mistakes.join("; ")}. Slow down, release unnecessary tension, and repeat one clean attempt.`,
      },
    ],
    exercises: [
      {
        id: `${spec.id}.guided`,
        title: "Guided setup",
        type: "guided",
        instruction: `${spec.teach} Do it once without tempo, naming each action aloud.`,
      },
      {
        id: `${spec.id}.play`,
        title: "Play-it check",
        type: "play",
        instruction: spec.play,
      },
      {
        id: `${spec.id}.recall`,
        title: "No-prompt recall",
        type: "recall",
        instruction: `Hide the explanation and ${spec.objective.toLowerCase()}`,
        mode: spec.mode,
      },
    ],
    application: {
      instruction: spec.apply,
      minutes: 3,
      application: spec.apply,
    },
    commonMistakes: spec.mistakes,
    completionCheck: `Can you ${spec.objective.toLowerCase()} twice without stopping or checking the answer?`,
    mastery: [
      { metric: "cleanliness", target: 1, unit: "self-check" },
      { metric: "recall", target: 2, unit: "sessions" },
    ],
    nextLessonId,
    skills: spec.skills,
    genres: [],
    goals: ["build guitar foundations"],
    equipment: ["guitar"],
    microphone: "none",
  };
}

export function course(
  id: string,
  title: string,
  level: SkillLevelId,
  description: string,
  specs: LessonSpec[],
  entryPrerequisite?: string,
): Course {
  const lessons = specs.map((spec, index) =>
    authoredLesson(
      spec,
      level,
      index ? specs[index - 1].id : entryPrerequisite,
      specs[index + 1]?.id,
    ),
  );
  return {
    id,
    title,
    level,
    description,
    modules: [{ id: `${id}.core`, title: `${title} essentials`, lessons }],
    assessment: {
      id: `${id}.assessment`,
      type: specs.some((spec) => spec.skills.includes("ear"))
        ? "ear"
        : "playing",
      prompt: `Perform the core ${title.toLowerCase()} skills in sequence without stopping, then repeat the weakest step.`,
      retryLessonIds: lessons.map((lesson) => lesson.id),
    },
  };
}

export const meetGuitarPhase2Module: Module = {
  id: "foundations.instrument-care",
  title: "Holding, picking, and care",
  lessons: [
    authoredLesson(
      {
        id: "foundations.instrument.parts-and-types",
        title: "Guitar parts and acoustic vs electric",
        objective:
          "identify the headstock, tuners, nut, neck, frets, pickups or soundhole, bridge, and controls",
        teach:
          "Both acoustic and electric guitars share a neck, frets, strings, bridge, and tuning machines. Acoustics project through a hollow body; electrics use pickups and amplification.",
        play: "Point to every named part on your guitar, then trace the string from tuning machine to bridge.",
        apply:
          "Explain which two parts you touch to tune and which part creates or captures the sound.",
        mistakes: [
          "Calling the fret wire a fret",
          "Turning controls before identifying them",
        ],
        skills: ["instrument"],
        minutes: 7,
      },
      "complete-beginner",
      undefined,
      "foundations.instrument.posture",
    ),
    authoredLesson(
      {
        id: "foundations.instrument.posture",
        title: "Safe sitting and standing posture",
        objective:
          "hold the guitar with a neutral wrist and relaxed shoulders while sitting or standing",
        teach:
          "Support the instrument with your body or strap so the fretting hand stays free. Keep shoulders down, neck neutral, and the fretting wrist comfortably open.",
        play: "Set a two-minute timer; alternate sitting and standing while keeping the neck angle and hand reach consistent.",
        apply:
          "Play every open string seated, then standing, with the same relaxed sound.",
        mistakes: [
          "Using the fretting hand to hold the neck up",
          "Bending the wrist sharply",
          "Raising one shoulder",
        ],
        skills: ["instrument", "technique"],
      },
      "complete-beginner",
      "foundations.instrument.parts-and-types",
      "foundations.instrument.pick-and-fingers",
    ),
    authoredLesson(
      {
        id: "foundations.instrument.pick-and-fingers",
        title: "Holding a pick and using fingers",
        objective:
          "produce an even open-string sound with a pick and with alternating fingers",
        teach:
          "Expose only a small pick tip and use a relaxed thumb-index grip. For fingerstyle, alternate index and middle fingers while the hand floats naturally.",
        play: "Play strings 6–1 with four soft pick strokes, then repeat by alternating index and middle fingers.",
        apply:
          "Create an eight-note open-string pattern and play it once with each picking approach.",
        mistakes: [
          "Squeezing the pick",
          "Digging too deeply between strings",
          "Hooking the fingers under the string",
        ],
        skills: ["technique"],
        mode: "string",
      },
      "complete-beginner",
      "foundations.instrument.posture",
      "foundations.instrument.care",
    ),
    authoredLesson(
      {
        id: "foundations.instrument.care",
        title: "Basic care and safe practice",
        objective:
          "prepare a safe practice space and recognize when discomfort requires a break",
        teach:
          "Wash and dry your hands, keep liquids away, wipe strings after playing, use a stable stand or case, and build practice time gradually. Sharp pain, numbness, or tingling means stop and rest.",
        play: "Complete a pre-practice check: stable chair, clear cable area, comfortable strap, relaxed hands, and tuned instrument.",
        apply:
          "Write a two-minute warm-up and break rule you can follow every day.",
        mistakes: [
          "Practicing through sharp pain",
          "Leaning the guitar where it can fall",
          "Increasing duration too quickly",
        ],
        skills: ["instrument", "technique"],
        minutes: 6,
      },
      "complete-beginner",
      "foundations.instrument.pick-and-fingers",
    ),
  ],
};

const beginner0: Course[] = [
  course(
    "foundations.tuning",
    "Tuning",
    "complete-beginner",
    "Understand standard tuning and tune one string at a time with the local tuner",
    [
      {
        id: "foundations.tuning.meaning",
        title: "What tuning means and standard tuning",
        objective: "explain sharp, flat, and in tune and recall E–A–D–G–B–E",
        teach:
          "Tuning sets each open string to a target pitch. Below the target is flat; above it is sharp.",
        play: "Say the target before plucking each open string from 6 to 1.",
        apply: "Check all six strings before a short open-string phrase.",
        mistakes: [
          "Tuning the wrong string",
          "Plucking repeatedly while turning quickly",
        ],
        skills: ["instrument", "ear"],
      },
      {
        id: "foundations.tuning.tuner",
        title: "Using the built-in tuner safely",
        objective:
          "tune each string with small adjustments and verify the detected note",
        teach:
          "Pluck one clean string, wait for a stable reading, confirm the note name, then turn the correct tuner in small steps.",
        play: "Use the built-in tuner for all six strings, muting the others between plucks.",
        apply: "Tune, play a two-string interval, and recheck both strings.",
        mistakes: [
          "Following the meter before checking the note name",
          "Large peg turns",
          "Letting other strings ring",
        ],
        skills: ["instrument", "ear"],
        minutes: 10,
      },
      {
        id: "foundations.tuning.checking",
        title: "Why tuning moves and when to recheck",
        objective:
          "recognize common causes of tuning drift and build a reliable recheck habit",
        teach:
          "New strings stretch; temperature, firm fretting, bends, and hard picking also shift pitch. Tune before practice and recheck after energetic playing.",
        play: "Tune one string, bend it gently several times, then compare its reading.",
        apply:
          "Add a tuning checkpoint before and halfway through today’s practice.",
        mistakes: [
          "Assuming tuning lasts all session",
          "Pressing too hard while checking fretted notes",
        ],
        skills: ["instrument", "ear"],
      },
    ],
    "foundations.instrument.care",
  ),
  course(
    "foundations.first-sounds",
    "First Sounds",
    "complete-beginner",
    "Fret and pick clean single notes before learning chord shapes",
    [
      {
        id: "foundations.sound.fretting",
        title: "Fretting without buzz",
        objective:
          "fret a clean note close behind the fret wire using minimum comfortable pressure",
        teach:
          "Place the fingertip just behind the fret wire, arch the finger, and add pressure only until the buzz disappears.",
        play: "At fret 3 on each string, play, release pressure, and rebuild one clean note.",
        apply: "Play a slow 0–3 pattern on two strings with equal volume.",
        mistakes: [
          "Pressing on top of the wire",
          "Fretting too far back",
          "Squeezing with the thumb",
        ],
        skills: ["technique"],
        mode: "string",
      },
      {
        id: "foundations.sound.picking-muting",
        title: "Picking one string and muting the rest",
        objective:
          "pick a chosen string cleanly while preventing unused strings from ringing",
        teach:
          "Use a small pick motion and let either hand lightly touch strings that should stay silent.",
        play: "Pick the pattern 6–4–5–3 slowly; stop and reset after any accidental string.",
        apply:
          "Create a four-note pattern with intentional silence between notes.",
        mistakes: [
          "Swinging from the elbow",
          "Letting open strings ring together",
        ],
        skills: ["technique", "rhythm"],
        mode: "string",
      },
      {
        id: "foundations.sound.two-notes",
        title: "Moving between two notes and reading fret numbers",
        objective:
          "read and play a two-note fret-number pattern without losing hand position",
        teach:
          "A fret number tells you where to press; 0 means open. Prepare the next finger close to the string before moving.",
        play: "Loop 0–2, 0–3, and 2–3 on one string at a slow steady pulse.",
        apply: "Invent and repeat a four-beat riff using 0, 2, and 3.",
        mistakes: [
          "Reading fret numbers as finger numbers",
          "Lifting fingers far from the neck",
        ],
        skills: ["technique", "repertoire"],
      },
    ],
    "foundations.tuning.checking",
  ),
  course(
    "foundations.first-rhythm",
    "First Rhythm",
    "complete-beginner",
    "Feel beats and play steady quarter notes with the local metronome",
    [
      {
        id: "foundations.rhythm.beat-count",
        title: "Beat, pulse, and counting 1–2–3–4",
        objective: "clap and count four even beats without speeding up",
        teach:
          "The beat is a repeating pulse. In 4/4, group four equal beats and count 1, 2, 3, 4.",
        play: "Tap your foot and clap ten four-beat groups at 60 BPM.",
        apply: "Speak a four-word phrase with one word on each beat.",
        mistakes: [
          "Pausing after beat 4",
          "Counting faster than the metronome",
        ],
        skills: ["rhythm"],
      },
      {
        id: "foundations.rhythm.quarters-rests",
        title: "Quarter notes, rests, and downstrokes",
        objective:
          "play quarter-note downstrokes and silent quarter-note rests in time",
        teach:
          "A quarter note lasts one beat; a quarter rest is one beat of measured silence. Keep the strumming motion ready during rests.",
        play: "Mute the strings and play down, down, rest, down for eight measures.",
        apply:
          "Use downstrokes and rests to create a two-bar rhythm on one open string.",
        mistakes: [
          "Stopping the count during rests",
          "Making beat 1 louder by accident",
        ],
        skills: ["rhythm", "technique"],
      },
      {
        id: "foundations.rhythm.metronome",
        title: "Starting, stopping, and staying with a metronome",
        objective: "enter on beat one and play eight steady measures at 60 BPM",
        teach:
          "Listen for one full measure before entering. If you lose the pulse, stop, listen, and re-enter on the next beat one.",
        play: "Play four quarter-note downstrokes for eight measures, then stop exactly after beat 4.",
        apply: "Perform a counted intro, eight measures, and a clean ending.",
        mistakes: [
          "Starting before hearing the tempo",
          "Chasing the click after a mistake",
        ],
        skills: ["rhythm", "performance"],
      },
    ],
    "foundations.sound.two-notes",
  ),
  course(
    "foundations.first-chords",
    "First Chords",
    "complete-beginner",
    "Read diagrams, form core open chords, and make a first progression",
    [
      {
        id: "foundations.chords.diagrams",
        title: "Reading chord diagrams and clean strings",
        objective:
          "translate strings, frets, fingers, open strings, and muted strings from a chord diagram",
        teach:
          "Vertical lines represent strings and horizontal lines represent frets. Dots show fretted notes; O means open and X means do not play.",
        play: "Build Em from a diagram, pick each string separately, and adjust any buzz or mute.",
        apply: "Draw and explain an Em diagram from memory.",
        mistakes: ["Reversing string orientation", "Strumming an X string"],
        skills: ["chords", "technique"],
      },
      {
        id: "foundations.chords.core-shapes",
        title: "Em, E, Am, A, and D",
        objective:
          "form five open-chord shapes and check every required string",
        teach:
          "Build chords from the lowest useful finger upward and keep fingertips arched. Compare related shapes to notice economical movement.",
        play: "Form each chord, pick through its strings, release, and rebuild it three times.",
        apply: "Play Em–A–D with four slow downstrokes per chord.",
        mistakes: [
          "Flattening fingertips",
          "Strumming below the D chord root",
          "Holding breath",
        ],
        skills: ["chords", "technique"],
      },
      {
        id: "foundations.chords.c-g-changes",
        title: "C, G, and two-chord changes",
        objective:
          "form C and G and change between two chosen open chords in time",
        teach:
          "Look for common or nearby fingers, move all fingers toward the next shape together, and prioritize a clean beat one over speed.",
        play: "Loop G–C, Em–G, and A–D for one minute each at a comfortable tempo.",
        apply:
          "Perform an original eight-bar two-chord progression with four quarter-note strums per chord.",
        mistakes: [
          "Moving one finger at a time",
          "Stopping the strumming hand",
          "Choosing speed over clarity",
        ],
        skills: ["chords", "rhythm", "repertoire"],
      },
    ],
    "foundations.rhythm.metronome",
  ),
];

const beginner1: Course[] = [
  course(
    "beginner.open-chords",
    "Open Chord Mastery",
    "beginner",
    "Expand chord vocabulary and make changes economical",
    [
      {
        id: "beginner.chords.major-minor",
        title: "Major and minor open-chord review",
        objective:
          "play the common major and minor open chords cleanly from memory",
        teach:
          "Major and minor quality changes when a chord’s third changes. On the guitar, compare related shapes and listen for the brighter or darker color.",
        play: "Cycle C, A, G, E, D, Am, Em, and Dm; arpeggiate every chord before strumming.",
        apply:
          "Create a progression containing two major and two minor chords.",
        mistakes: [
          "Skipping string-by-string checks",
          "Using more pressure than needed",
        ],
        skills: ["chords", "ear"],
      },
      {
        id: "beginner.chords.color",
        title: "Dominant 7, sus2, sus4, and add9 colors",
        objective:
          "add seventh, suspended, and add9 colors to familiar open chords",
        teach:
          "A dominant seventh adds tension, sus chords replace the third, and add9 adds color without removing the third.",
        play: "Compare E–E7, D–Dsus2–Dsus4, and C–Cadd9 while sustaining common fingers.",
        apply:
          "Decorate a four-chord progression with two controlled color changes.",
        mistakes: [
          "Treating every added note as a new hand shape",
          "Losing the underlying pulse",
        ],
        skills: ["chords", "theory"],
      },
      {
        id: "beginner.chords.transitions",
        title: "Anchor fingers and timed transitions",
        objective:
          "use anchor fingers and minimum motion to make clean timed chord changes",
        teach:
          "An anchor finger stays planted or slides to a nearby string; guide fingers lead the rest of the hand. Practice the exact motion between two shapes.",
        play: "Count clean changes for C–Am, G–Em, and A–D in three one-minute rounds.",
        apply: "Play a four-chord loop at the fastest tempo that stays clean.",
        mistakes: [
          "Lifting the whole hand high",
          "Measuring speed without cleanliness",
        ],
        skills: ["chords", "rhythm"],
      },
    ],
    "foundations.chords.c-g-changes",
  ),
  course(
    "beginner.rhythm",
    "Beginner Rhythm Guitar",
    "beginner",
    "Build eighth-note motion, accents, styles, and meter awareness",
    [
      {
        id: "beginner.rhythm.eighths",
        title: "Eighth notes and continuous down-up motion",
        objective:
          "strum counted eighth notes with an uninterrupted down-up motion",
        teach:
          "Count 1-and-2-and-3-and-4-and. Downs land on numbers and ups on ands, even when a stroke is omitted.",
        play: "Mute the strings and play continuous eighths at 60 BPM for one minute.",
        apply: "Apply an original D-DU-UDU pattern to G–C.",
        mistakes: ["Reversing stroke direction", "Freezing on omitted strokes"],
        skills: ["rhythm", "technique"],
      },
      {
        id: "beginner.rhythm.accents-mutes",
        title: "Rests, accents, and muted strums",
        objective:
          "place rests, accents, and muted strokes without changing tempo",
        teach:
          "Accents shape a groove; rests create space; muted strums keep rhythmic motion audible without pitch.",
        play: "Accent beats 2 and 4, then replace beat 4 with a muted stroke.",
        apply:
          "Build a two-bar pop or rock groove with one rest and two accents.",
        mistakes: [
          "Accenting by tensing the arm",
          "Losing subdivision during rests",
        ],
        skills: ["rhythm"],
      },
      {
        id: "beginner.rhythm.meters-styles",
        title: "Pop, worship, rock, 3/4, and 6/8 feels",
        objective:
          "distinguish and perform basic 4/4, 3/4, and 6/8 accompaniment feels",
        teach:
          "4/4 groups four beats, 3/4 groups three, and 6/8 often feels as two large pulses of three. Style comes from accent and motion, not only chord choice.",
        play: "Play one minute each of steady rock eighths, spacious worship 6/8, and waltz 3/4.",
        apply:
          "Choose a feel for a four-chord progression and perform soft and loud versions.",
        mistakes: [
          "Counting 6/8 like slow 3/4",
          "Using one dynamic for every style",
        ],
        skills: ["rhythm", "repertoire"],
      },
    ],
    "beginner.chords.transitions",
  ),
  course(
    "beginner.fretboard",
    "Fretboard Foundations",
    "beginner",
    "Map natural notes, markers, roots, and octaves",
    [
      {
        id: "beginner.fretboard.alphabet",
        title: "Natural notes and the musical alphabet",
        objective:
          "use the A–G alphabet and B–C/E–F half steps to calculate nearby notes",
        teach:
          "The musical alphabet repeats after G. B–C and E–F are one fret apart; every other neighboring natural pair is two frets apart.",
        play: "Start on each open string and speak natural notes through fret 5.",
        apply: "Find all E and A notes from frets 0–5.",
        mistakes: [
          "Continuing past G to H",
          "Adding a blank fret between B–C or E–F",
        ],
        skills: ["fretboard", "theory"],
        mode: "name",
      },
      {
        id: "beginner.fretboard.low-roots",
        title: "Low E and A-string root notes",
        objective:
          "find natural root notes on strings 6 and 5 within five seconds",
        teach:
          "Many movable chords and progressions are named from roots on the two lowest strings. Use fret markers and octave 12 as checkpoints.",
        play: "Call and find C, D, E, F, G, A, and B on strings 6 and 5.",
        apply: "Map the roots for a I–IV–V progression in A and G.",
        mistakes: ["Counting from fret 0 every time", "Ignoring fret markers"],
        skills: ["fretboard", "chords"],
        mode: "find",
      },
      {
        id: "beginner.fretboard.octaves",
        title: "Fret 12, octave shapes, and all-string naturals",
        objective:
          "use octave landmarks to locate natural notes across all six strings",
        teach:
          "Fret 12 repeats each open string. Cross-string octave shapes transfer known low-string roots to higher strings, with a one-fret adjustment around the B string.",
        play: "Find three locations for each of C, E, and G and say the string/fret coordinates.",
        apply: "Trace one chord’s root notes across the full neck.",
        mistakes: [
          "Forgetting the B-string adjustment",
          "Memorizing dots without note names",
        ],
        skills: ["fretboard"],
        mode: "octave",
      },
    ],
    "fretboard.octaves.fret-12",
  ),
  course(
    "beginner.theory",
    "Basic Music Theory",
    "beginner",
    "Connect intervals, keys, scales, and chord formulas to the neck",
    [
      {
        id: "beginner.theory.steps-accidentals",
        title: "Sharps, flats, half steps, and whole steps",
        objective:
          "name chromatic notes and measure one- and two-fret distances",
        teach:
          "A sharp raises a note one half step; a flat lowers it. Enharmonic names can describe the same pitch, while context decides the useful spelling.",
        play: "Play and name every fret from open to fret 12 on one string.",
        apply:
          "Build a four-note phrase containing two whole steps and one half step.",
        mistakes: [
          "Treating sharp and flat as different frets",
          "Counting fret wires instead of spaces",
        ],
        skills: ["theory", "fretboard"],
        mode: "name",
      },
      {
        id: "beginner.theory.major-scale",
        title: "Major scale formula, keys, and degrees",
        objective:
          "build a major scale with W–W–H–W–W–W–H and label degrees 1–7",
        teach:
          "A key organizes notes around a tonal center. The major-scale step formula produces seven degrees with stable numerical relationships.",
        play: "Build and play C major on one string, speaking degree numbers.",
        apply: "Create a melody that begins and resolves on degree 1.",
        mistakes: [
          "Counting the starting note as a step",
          "Confusing finger numbers with degrees",
        ],
        skills: ["theory", "scales"],
      },
      {
        id: "beginner.theory.chord-formulas",
        title: "Intervals and root–third–fifth chord construction",
        objective:
          "explain how roots, thirds, and fifths form major and minor chords",
        teach:
          "A major triad uses 1–3–5; a minor triad lowers the third to ♭3. The root names the chord and the fifth stabilizes it.",
        play: "Play single-note 1–3–5 and 1–♭3–5 shapes, then compare their sound.",
        apply: "Analyze the note roles in C, Am, G, and Em.",
        mistakes: [
          "Calling the lowest played note the root in every voicing",
          "Lowering the fifth instead of the third",
        ],
        skills: ["theory", "chords", "triads"],
      },
    ],
    "beginner.fretboard.octaves",
  ),
  course(
    "beginner.scales",
    "First Scales",
    "beginner",
    "Play foundational scale shapes with roots, degrees, and time",
    [
      {
        id: "beginner.scales.minor-pentatonic",
        title: "Minor pentatonic position one",
        objective: "play position one from memory and identify every root note",
        teach:
          "Minor pentatonic uses 1–♭3–4–5–♭7. Position one is a compact first vocabulary, not the whole fretboard.",
        play: "Play A minor pentatonic up and down at 60 BPM, saying root whenever A appears.",
        apply: "Create two three-note phrases separated by silence.",
        mistakes: [
          "Running the shape without roots",
          "Letting adjacent strings ring",
        ],
        skills: ["scales", "fretboard"],
        mode: "find",
      },
      {
        id: "beginner.scales.major-family",
        title: "One-octave major and major pentatonic",
        objective:
          "play a one-octave major scale and derive its five-note major pentatonic",
        teach:
          "Major pentatonic keeps degrees 1, 2, 3, 5, and 6 from the major scale. Removing 4 and 7 creates open melodic space.",
        play: "Play G major, then G major pentatonic from the same root while naming degrees.",
        apply: "Write a four-beat major-pentatonic answer phrase.",
        mistakes: [
          "Changing roots between comparisons",
          "Ignoring degree numbers",
        ],
        skills: ["scales", "theory"],
      },
      {
        id: "beginner.scales.minor-blues",
        title: "Natural minor and blues-scale introductions",
        objective:
          "hear and play the difference between natural minor, minor pentatonic, and blues scale",
        teach:
          "Natural minor has seven notes; minor pentatonic removes two; the blues scale adds the ♭5 as tension that normally resolves.",
        play: "Compare each A-based scale slowly over an A minor pulse.",
        apply:
          "Use the blues note once in a short phrase and resolve it by step.",
        mistakes: [
          "Resting too long on the ♭5",
          "Practicing faster than notes stay clean",
        ],
        skills: ["scales", "ear", "improvisation"],
      },
    ],
    "beginner.theory.chord-formulas",
  ),
  course(
    "beginner.songs",
    "First Songs",
    "beginner",
    "Turn chords and rhythms into complete performances without copyrighted material",
    [
      {
        id: "beginner.songs.structure",
        title: "Progressions, sections, and song maps",
        objective:
          "write a section map and chord progression for a complete song structure",
        teach:
          "A progression is a repeating chord order; a song map organizes intro, verse, chorus, bridge, and ending. Practice sections separately before joining them.",
        play: "Create an original verse and chorus using I–V–vi–IV in any key.",
        apply: "Write a complete eight-section song map with repeat counts.",
        mistakes: [
          "Practicing only from the beginning",
          "Changing the progression every repetition",
        ],
        skills: ["repertoire", "chords"],
      },
      {
        id: "beginner.songs.loop-capo",
        title: "Looping transitions, capo use, and simplification",
        objective:
          "isolate a difficult transition and choose a capo or simpler voicing without changing musical function",
        teach:
          "Loop the smallest failing movement. A capo transposes open shapes; simplified voicings preserve essential chord function while reducing technical load.",
        play: "Loop one difficult change for ten clean repetitions, then place it back in a four-chord loop.",
        apply:
          "Transpose a familiar four-chord shape set with a capo and record the new sounding key in notes.",
        mistakes: [
          "Using the capo without retuning",
          "Looping the whole song instead of the problem",
        ],
        skills: ["repertoire", "chords", "technique"],
      },
      {
        id: "beginner.songs.performance",
        title: "Playing through mistakes and finishing a song",
        objective:
          "perform a complete beginner song structure in time without stopping",
        teach:
          "Performance practice values recovery and form. If a chord fails, keep the rhythm, simplify briefly, and rejoin at the next clear landmark.",
        play: "Perform your song map with a counted intro and ending; mark, but do not stop for, errors.",
        apply:
          "Record or self-review one full take and choose one section for tomorrow’s loop.",
        mistakes: [
          "Restarting after every error",
          "Speeding up in easy sections",
          "Ending without a planned cutoff",
        ],
        skills: ["repertoire", "performance", "rhythm"],
      },
    ],
    "beginner.scales.minor-blues",
  ),
];

const beginner2: Course[] = [
  course(
    "advanced-beginner.transitions",
    "Chord Transition Fluency",
    "advanced-beginner",
    "Build clean two-, three-, and four-chord movement under time",
    [
      {
        id: "advanced.transitions.isolation",
        title: "Two-chord isolation and minimum motion",
        objective:
          "diagnose and reduce wasted motion in a difficult two-chord change",
        teach:
          "Freeze both shapes, compare every finger’s path, and rehearse the silent movement before adding sound.",
        play: "Use five perfect slow changes, then a 60-second measured round.",
        apply: "Improve the weakest transition in your current song project.",
        mistakes: [
          "Repeating failed full progressions",
          "Moving fingers higher than necessary",
        ],
        skills: ["chords", "technique"],
      },
      {
        id: "advanced.transitions.progressions",
        title: "Three- and four-chord transition chains",
        objective:
          "play three- and four-chord loops while preparing the next shape early",
        teach:
          "A chain is only as reliable as its weakest link. Identify shared fingers and mentally name the next chord before the bar ends.",
        play: "Loop vi–IV–I–V for eight rounds at a clean tempo.",
        apply:
          "Create two different orders from the same four chords and perform both.",
        mistakes: [
          "Practicing only the easiest pair",
          "Looking away before the hand arrives",
        ],
        skills: ["chords", "rhythm"],
      },
      {
        id: "advanced.transitions.clean-speed",
        title: "Timed changes: clean before fast",
        objective:
          "raise transition tempo without losing chord clarity or pulse",
        teach:
          "Increase tempo only after repeated clean rounds. When quality drops, reduce speed, repair the motion, then retest.",
        play: "Complete three clean rounds, add 4 BPM, and find today’s sustainable tempo.",
        apply:
          "Log the tempo for a full four-chord progression and one isolated pair.",
        mistakes: [
          "Counting partial chords as clean",
          "Increasing tempo after one lucky round",
        ],
        skills: ["chords", "rhythm", "performance"],
      },
    ],
    "beginner.songs.performance",
  ),
  course(
    "advanced-beginner.rhythm",
    "Rhythm Expansion",
    "advanced-beginner",
    "Add sixteenths, syncopation, dynamics, and genre grooves",
    [
      {
        id: "advanced.rhythm.sixteenths",
        title: "Sixteenth notes, ghost motion, and accents",
        objective:
          "maintain 1-e-and-a motion while selecting accents and sounded strokes",
        teach:
          "Sixteenths divide each beat into four. The hand keeps moving even when ghost strokes miss the strings.",
        play: "Mute the strings and accent 1, the and of 2, and 4 at 55 BPM.",
        apply:
          "Create a one-bar groove with four sounded and twelve ghost motions.",
        mistakes: ["Stopping on silent subdivisions", "Accenting by rushing"],
        skills: ["rhythm", "technique"],
      },
      {
        id: "advanced.rhythm.syncopation",
        title: "Syncopation and anticipated changes",
        objective:
          "place chord changes on offbeats while keeping the underlying pulse",
        teach:
          "Syncopation emphasizes weaker subdivisions. An anticipated change arrives on the and before the expected beat and sustains through it.",
        play: "Change chords on the and of 4 for eight bars, counting aloud.",
        apply: "Apply one anticipated change to a pop or worship progression.",
        mistakes: [
          "Counting the anticipation as a new beat one",
          "Shortening the sustained chord",
        ],
        skills: ["rhythm", "chords"],
      },
      {
        id: "advanced.rhythm.style-grooves",
        title: "Palm-muted rock, 6/8 worship, and funk introduction",
        objective:
          "perform three contrasting grooves with appropriate muting and dynamics",
        teach:
          "Rock often uses controlled palm-muted eighths, worship 6/8 uses two broad pulses, and funk relies on continuous sixteenth motion with short sounds.",
        play: "Spend one minute on each groove at a stable tempo and record the clean BPM.",
        apply:
          "Arrange one progression in two styles and explain what changed rhythmically.",
        mistakes: [
          "Muting rock notes completely",
          "Letting funk chords ring too long",
          "Flattening 6/8 accents",
        ],
        skills: ["rhythm", "repertoire"],
      },
    ],
    "advanced.transitions.clean-speed",
  ),
  course(
    "advanced-beginner.power-chords",
    "Power Chords",
    "advanced-beginner",
    "Use root-fifth shapes for movable rock rhythm",
    [
      {
        id: "advanced.power.construction",
        title: "Root–fifth construction and two-note shapes",
        objective: "build a power chord from any low-E or A-string root",
        teach:
          "A power chord uses root and perfect fifth, omitting the third so it is neither major nor minor.",
        play: "Build G5, A5, C5, and D5 as two-note shapes and name each root.",
        apply: "Write a four-bar progression using four power chords.",
        mistakes: [
          "Adding an accidental major third",
          "Losing track of the root string",
        ],
        skills: ["chords", "theory", "fretboard"],
      },
      {
        id: "advanced.power.moving-muting",
        title: "Three-note shapes and unused-string muting",
        objective:
          "move two- and three-note power chords while silencing every unused string",
        teach:
          "The optional octave thickens the sound. Fretting fingers can lightly touch adjacent unused strings while the picking hand controls lower strings.",
        play: "Move a three-note shape through frets 3, 5, 7, and 8 with rests between chords.",
        apply: "Create a stop-start riff that proves the rests are silent.",
        mistakes: [
          "Pressing muted strings into pitches",
          "Dragging noisy slides between every chord",
        ],
        skills: ["chords", "technique"],
      },
      {
        id: "advanced.power.rock",
        title: "Palm-muted power-chord progressions",
        objective:
          "combine open and palm-muted power chords in a steady rock progression",
        teach:
          "Rest the picking-hand edge near the bridge for controlled muting. Move slightly to adjust sustain without changing tempo.",
        play: "Play two muted beats and two open beats per chord through I–♭VII–IV.",
        apply:
          "Write an eight-bar rock rhythm with a dynamic lift in bars 5–8.",
        mistakes: [
          "Muting too far from the bridge",
          "Tensing the wrist",
          "Ignoring string noise during changes",
        ],
        skills: ["chords", "rhythm", "repertoire"],
      },
    ],
    "advanced.rhythm.style-grooves",
  ),
  course(
    "advanced-beginner.barre",
    "Barre Chord Foundations",
    "advanced-beginner",
    "Develop movable E- and A-family shapes without pain",
    [
      {
        id: "advanced.barre.preparation",
        title: "Index preparation, partial barres, and tension",
        objective:
          "hold a clean partial barre with a neutral wrist and no sharp pain",
        teach:
          "Use the firmer side of the index finger, position near the fret, and let arm weight assist. Release often; discomfort is information, not a challenge to overpower.",
        play: "Hold two-string, then three-string barres for five relaxed repetitions.",
        apply: "Alternate an open chord with a partial-barre voicing.",
        mistakes: [
          "Squeezing continuously",
          "Collapsing the wrist",
          "Practicing through pain",
        ],
        skills: ["technique", "chords"],
      },
      {
        id: "advanced.barre.e-shapes",
        title: "Movable E-shape major and minor",
        objective: "place major and minor E-shape barres from low-E roots",
        teach:
          "The index replaces the nut while the remaining fingers form an E or Em shape. The low-E note names the chord.",
        play: "Build F, G, Am, and Bm E-family shapes and arpeggiate each.",
        apply:
          "Play a I–vi–IV–V progression using at least two E-family barres.",
        mistakes: [
          "Muting the middle strings",
          "Forgetting to identify the root",
        ],
        skills: ["chords", "fretboard", "technique"],
      },
      {
        id: "advanced.barre.a-shapes",
        title: "Movable A-shape major/minor and transitions",
        objective:
          "use practical A-family barres and change between root strings safely",
        teach:
          "A-family shapes use string 5 as the root. A compact partial barre is acceptable when the musical task does not require the highest string.",
        play: "Build C major and D minor from A-family shapes, then alternate with G and Am E-family shapes.",
        apply: "Transpose a four-chord open progression into movable shapes.",
        mistakes: [
          "Forcing every string to ring",
          "Overextending the ring finger",
          "Losing root awareness",
        ],
        skills: ["chords", "fretboard", "technique"],
      },
    ],
    "advanced.power.rock",
  ),
  course(
    "advanced-beginner.fretboard",
    "Fretboard Expansion",
    "advanced-beginner",
    "Recall all strings, accidentals, octaves, and zones",
    [
      {
        id: "advanced.fretboard.middle-strings",
        title: "Natural notes on D and G strings",
        objective:
          "find natural notes on strings 4 and 3 without counting from open",
        teach:
          "Use octave links from known E/A roots and memorize anchor notes at marked frets.",
        play: "Run random note calls on D and G strings in frets 0–12.",
        apply:
          "Find the roots and thirds of a G–C–D progression on the middle strings.",
        mistakes: [
          "Always counting from open",
          "Using only visual marker guesses",
        ],
        skills: ["fretboard"],
        mode: "find",
      },
      {
        id: "advanced.fretboard.high-strings",
        title: "Natural notes on B and high E strings",
        objective:
          "find natural notes on strings 2 and 1 while accounting for the B-string tuning shift",
        teach:
          "The high E repeats low-E note names at each fret. The B string provides distinct nearby melody landmarks.",
        play: "Alternate random targets between strings 2 and 1 for two minutes.",
        apply: "Map a C major triad’s notes on the top two strings.",
        mistakes: [
          "Treating B like the other fourth-tuned strings",
          "Confusing the two E strings",
        ],
        skills: ["fretboard"],
        mode: "find",
      },
      {
        id: "advanced.fretboard.speed-zones",
        title: "Accidentals, octave navigation, and timed zones",
        objective:
          "find natural or accidental notes in any four-fret zone within five seconds",
        teach:
          "Name accidentals from the nearest stable natural note and use octaves to verify. Train small zones before randomizing the full neck.",
        play: "Complete one minute in each fret zone, recording correct answers rather than guesses.",
        apply: "Choose a song key and locate every root across frets 0–12.",
        mistakes: [
          "Using only one enharmonic name",
          "Expanding the zone before recall is stable",
        ],
        skills: ["fretboard"],
        mode: "name",
      },
    ],
    "advanced.barre.a-shapes",
  ),
  course(
    "advanced-beginner.pentatonic",
    "Pentatonic Expansion",
    "advanced-beginner",
    "Connect five positions horizontally and phrase with roots",
    [
      {
        id: "advanced.pentatonic.positions",
        title: "Minor pentatonic positions 1–5 and roots",
        objective:
          "play all five minor-pentatonic positions and identify roots in each",
        teach:
          "The five positions are overlapping views of one pitch set. Root awareness keeps the shapes connected to key and sound.",
        play: "Play each A minor position slowly, pausing and naming every A.",
        apply: "End one short phrase on a root in each position.",
        mistakes: [
          "Treating position numbers as scale degrees",
          "Skipping root identification",
        ],
        skills: ["scales", "fretboard"],
      },
      {
        id: "advanced.pentatonic.connect",
        title: "Connecting adjacent positions and one-string playing",
        objective:
          "shift between adjacent pentatonic positions and play the scale horizontally",
        teach:
          "Shared boundary notes create safe shift points. One-string playing reveals interval spacing and breaks box dependence.",
        play: "Ascend in one position and descend in the next; then play A minor pentatonic on string 2.",
        apply: "Write a phrase that crosses one position boundary only once.",
        mistakes: [
          "Sliding without a rhythmic destination",
          "Losing the key during horizontal play",
        ],
        skills: ["scales", "fretboard", "technique"],
      },
      {
        id: "advanced.pentatonic.phrasing",
        title: "Scale degrees, simple licks, and three-note phrasing",
        objective:
          "create short pentatonic phrases using three notes, repetition, and a clear ending",
        teach:
          "Restricting note count shifts attention to rhythm, articulation, and resolution. A lick becomes musical when adapted to the current pulse.",
        play: "Improvise four two-bar phrases using only degrees 1, ♭3, and 4.",
        apply: "Create call and response across two connected positions.",
        mistakes: [
          "Running the full scale",
          "Changing every phrase instead of developing one",
        ],
        skills: ["scales", "improvisation", "rhythm"],
      },
    ],
    "advanced.fretboard.speed-zones",
  ),
  course(
    "advanced-beginner.ear",
    "Ear Training Foundations",
    "advanced-beginner",
    "Hear direction, pitch, quality, intervals, and simple rhythm",
    [
      {
        id: "advanced.ear.pitch-direction",
        title: "Higher, lower, and matching pitch",
        objective:
          "identify pitch direction and match a comfortable note by voice or guitar",
        teach:
          "Compare only two sounds at first. Direction is relative; matching means reducing the audible beating or distance between pitches.",
        play: "Generate two clean guitar notes, label higher or lower, then reproduce the second note.",
        apply:
          "Create five two-note ear questions and answer them after a short pause.",
        mistakes: [
          "Comparing volume instead of pitch",
          "Using noisy note attacks",
        ],
        skills: ["ear"],
      },
      {
        id: "advanced.ear.quality-intervals",
        title: "Major/minor quality, thirds, fifths, and octaves",
        objective:
          "distinguish major from minor and recognize thirds, perfect fifths, and octaves in context",
        teach:
          "Major/minor quality is strongly carried by the third. Fifths sound open and stable; octaves share the same pitch identity.",
        play: "Compare major and minor triads sharing one root, then play root-to-third, fifth, and octave pairs.",
        apply:
          "Label ten self-generated interval or chord-quality examples without looking.",
        mistakes: [
          "Memorizing song references without hearing function",
          "Changing root and quality together",
        ],
        skills: ["ear", "theory"],
      },
      {
        id: "advanced.ear.rhythm",
        title: "Simple rhythm imitation",
        objective:
          "hear, retain, and reproduce a one-bar quarter/eighth-note rhythm",
        teach:
          "Listen for the beat first, then notice which subdivisions contain attacks. Speak the rhythm before playing it.",
        play: "Tap a one-bar rhythm, wait one bar, and reproduce it on muted strings.",
        apply:
          "Record or ask a partner for five original one-bar rhythms and imitate each twice.",
        mistakes: [
          "Copying hand motion instead of sound",
          "Starting before internalizing the pulse",
        ],
        skills: ["ear", "rhythm"],
      },
    ],
    "advanced.pentatonic.phrasing",
  ),
];

export const phase2Courses: Course[] = [
  ...beginner0,
  ...beginner1,
  ...beginner2,
];
