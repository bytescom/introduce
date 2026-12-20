import { sectionsOf } from "@/features/projects/data/sampleProjects";

/**
 * The stages a new project passes through, and how long the preview build
 * spends in each. `units` are the rows the stage card lists; they finish one
 * at a time while the stage runs.
 */

/**
 * What the first stage gathers. A project made from a written brief has no
 * page to read, so it starts from the brief instead.
 */
const sources = (bundle, project) => {
  const page = Boolean(project.source);
  return [
    {
      title: "Screenshot",
      note: page
        ? `A full-page capture of ${project.name} at 1440px wide`
        : "Scenes sketched from the brief, with no page to capture",
    },
    {
      title: "Page content",
      note: page
        ? "Headings, copy and calls to action, ranked by what matters"
        : "The brief itself: what it says, who it is for and what it should show",
    },
    { title: "Brand style", note: `The logo, ${bundle.brand.colors.length} colors and ${bundle.brand.font}` },
  ];
};

/** The last stage is a short checklist; each task has an icon from the stage card's set. */
const POLISH_TASKS = {
  motion: [
    { icon: "view", title: "Playing every frame back and fixing what breaks" },
    { icon: "cut", title: "Reviewing the cut" },
    { icon: "music", title: "Scoring the music" },
  ],
  film: [
    { icon: "view", title: "Playing every shot back and fixing what breaks" },
    { icon: "cut", title: "Grading the picture" },
    { icon: "music", title: "Mixing the sound" },
  ],
};

/** What the planning stage says it is doing while its panel is still thinking. */
const PLAN_THOUGHTS = {
  motion: ["Reading the brief...", "Choosing a palette and a motif...", "Setting the beat..."],
  film: ["Reading the brief...", "Casting the place and the light...", "Writing the three shots..."],
};

/** History's first card: the whole job in three steps, one per group of stages. */
export const TASK_STEPS = {
  motion: [
    "Understand the source and brand",
    "Direct the video on a beat grid",
    "Animate, review and score the video",
  ],
  film: [
    "Understand the product and brand",
    "Write the script and shots",
    "Generate, review and add music",
  ],
};

/** What the History panel calls the first stage. */
export const BRIEF_LABEL = { motion: "Analyze product source", film: "Analyze the brief" };

export const PIPELINES = {
  motion: [
    {
      step: "Brief",
      title: "Reading your page",
      tagline: "Collecting the words, colors and screens that make it yours.",
      // A project written from a brief has no page to read.
      fromBrief: {
        title: "Reading your brief",
        tagline: "Finding the story, the look and the screens your brief asks for.",
      },
      icon: "scan",
      list: "SOURCES",
      counter: "FOUND",
      duration: 4200,
      units: sources,
    },
    {
      step: "Plan",
      title: "Planning the video",
      tagline: "Setting the beat, the palette and every section",
      icon: "plan",
      list: "PLAN",
      counter: "PLANNED",
      // The panel thinks out loud first, then writes the plan out row by row.
      view: "thinking",
      thoughts: PLAN_THOUGHTS.motion,
      duration: 4200,
      units: (bundle) => [
        { title: "Motif", note: "One mark carries the story from the first frame to the last" },
        { title: "Beats", note: `${bundle.bpm} BPM, with a hit on every sixth beat` },
        { title: "Cuts", note: `${bundle.sections.length} sections, each cut landing on the beat` },
      ],
    },
    {
      step: "Animate",
      title: "Animating the video",
      tagline: "Writing the motion, section by section.",
      icon: "film",
      list: "SECTIONS",
      counter: "READY",
      // Sections are written side by side, so every unfinished one shows as working.
      parallel: true,
      duration: 7800,
      units: (bundle, project) =>
        sectionsOf(project).map((section) => ({
          title: section.title,
          note: section.note,
          seconds: section.seconds,
        })),
    },
    {
      step: "Polish",
      title: "Polishing and scoring",
      tagline: "Checking every frame and writing the music",
      icon: "layers",
      list: "WORKING",
      counter: "DONE",
      view: "tasks",
      duration: 4200,
      units: () => POLISH_TASKS.motion,
    },
  ],
  film: [
    {
      step: "Brief",
      title: "Reading your brief",
      tagline: "Learning the product, the mood and who it is for.",
      icon: "scan",
      list: "SOURCES",
      counter: "FOUND",
      duration: 4200,
      units: sources,
    },
    {
      step: "Script",
      title: "Writing the script and shots",
      tagline: "A story in three shots that sells without shouting.",
      icon: "plan",
      list: "SCRIPT",
      counter: "WRITTEN",
      view: "thinking",
      thoughts: PLAN_THOUGHTS.film,
      duration: 4200,
      units: (bundle) => [
        { title: "Hook", note: "Open on the product in a real moment, before a word is said" },
        { title: "Story", note: `${bundle.sections.length} shots, each one held long enough to land` },
        { title: "Close", note: "The mark and one line the viewer remembers" },
      ],
    },
    {
      step: "Generate",
      title: "Generating the shots",
      tagline: "Filming the commercial, shot by shot.",
      icon: "film",
      list: "SHOTS",
      counter: "READY",
      parallel: true,
      duration: 7800,
      units: (bundle, project) =>
        sectionsOf(project).map((section) => ({
          title: section.title,
          note: section.note,
          seconds: section.seconds,
        })),
    },
    {
      step: "Polish",
      title: "Sound, color and polish",
      tagline: "Grading the picture and mixing the sound.",
      icon: "music",
      list: "WORKING",
      counter: "DONE",
      view: "tasks",
      duration: 4200,
      units: () => POLISH_TASKS.film,
    },
  ],
};

/** What the History panel calls the work of stages two and three. */
export const HISTORY = {
  motion: ["Plan the motif, beats and cuts", "Animate, review and add music"],
  film: ["Write the script and shots", "Generate, review and add music"],
};

export const pad = (number) => String(number).padStart(2, "0");

/** 65 -> "1:05" */
export const clock = (seconds) => `${Math.floor(seconds / 60)}:${pad(Math.floor(seconds % 60))}`;

/** 175000 -> "2m 55s", 4200 -> "4s" */
export function durationLabel(ms) {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m ${pad(seconds % 60)}s`;
}

/** The stages of one project. `fromBrief` replaces a stage's wording when there is no page to read. */
export function buildStages(project, bundle) {
  return PIPELINES[project.mode].map(({ fromBrief, ...stage }) => ({
    ...(project.source || !fromBrief ? stage : { ...stage, ...fromBrief }),
    units: stage.units(bundle, project),
  }));
}

/** Milliseconds elapsed inside stages `from` (inclusive) to `to` (exclusive). */
export function within(stages, elapsed, from, to) {
  let start = 0;
  let length = 0;
  stages.forEach((stage, index) => {
    if (index < from) start += stage.duration;
    if (index >= from && index < to) length += stage.duration;
  });
  return Math.min(length, Math.max(0, elapsed - start));
}

/**
 * Where a run stands `elapsed` milliseconds in: the active stage, its
 * progress from 0 to 1, the finished units of every stage, and how far the
 * active stage is through its current unit.
 */
export function measure(stages, elapsed) {
  let left = elapsed;
  for (let index = 0; index < stages.length; index += 1) {
    const { duration, units } = stages[index];
    if (left < duration) {
      const progress = left / duration;
      return {
        stage: index,
        progress,
        unit: progress * units.length,
        done: stages.map((stage, at) =>
          at < index ? stage.units.length : at === index ? Math.floor(progress * units.length) : 0,
        ),
      };
    }
    left -= duration;
  }
  const last = stages.length - 1;
  return {
    stage: last,
    progress: 1,
    unit: stages[last].units.length,
    done: stages.map((stage) => stage.units.length),
  };
}
