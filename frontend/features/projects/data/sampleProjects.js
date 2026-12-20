/**
 * Sample content for the preview build. Until the generation backend is
 * connected, every project points at a ready-made bundle: the page read,
 * brand, sections and preview the studio shows. Posters are frames from the
 * showcase clips on the landing page.
 */

const MOTIF =
  "the logo mark lands centred at the top third on the hit, growing into the call to action.";

export const BUNDLES = [
  {
    id: "notion",
    match: "notion",
    mode: "motion",
    poster: { src: "/showcase/motion/notion.webp", alt: "Notion" },
    page: {
      chars: "10k chars",
      text: "One connected workspace for docs, projects and wiki # Notion AI answers questions with citations, in plain language # Sprint planning, release readiness and design reviews live side by side.",
    },
    brand: {
      mark: "N",
      colors: ["#111111", "#2383e2", "#eb5757", "#4d8c2f", "#f5f0e8"],
      font: "Inter",
      voice: "calm · clear · teams",
    },
    bpm: 96,
    sections: [
      {
        title: "Ask anything",
        note: "On beat 0 the faint dotted grid drifts one cell across the white page and the headline rises a word at a time.",
      },
      {
        title: "Get an answer",
        note: "On beat 6 a soft card lands with a hairline outline, and three source rows settle in under the answer.",
      },
      { title: "Bring your team", note: `On beat 12 ${MOTIF}` },
    ],
    canvas: {
      bg: "#f3f7fd",
      panel: "#ffffff",
      ink: "#0d0d0d",
      accent: "#2383e2",
      dot: "#9fb6d2",
      headline: ["Get answers,", "instantly —"],
      subline: "with citations.",
      card: { title: "Notion AI", rows: ["Sprint Planning", "Release Readiness", "Design Review"] },
      cta: "Try Notion AI",
    },
  },
  {
    id: "linear",
    match: "linear",
    mode: "motion",
    poster: { src: "/showcase/motion/linear.webp", alt: "Linear" },
    page: {
      chars: "8k chars",
      text: "Plan and build product in one focused workspace # Issues, projects and roadmaps that stay in sync # Keyboard-first, fast and quiet by design, so the work is what you notice.",
    },
    brand: {
      mark: "L",
      colors: ["#fcfcfc", "#5e6ad2", "#26b5ce", "#f2c94c", "#eb5757"],
      font: "Inter Variable",
      voice: "precise · calm · makers",
    },
    bpm: 112,
    sections: [
      {
        title: "A new species",
        note: "On beat 0 the dotted grid drifts one cell across the dark page and the headline rises a word at a time.",
      },
      {
        title: "Built for flow",
        note: "On beat 6 a glass panel lands with a 1px outline, and three issues slide into place beneath it.",
      },
      { title: "Ship faster", note: `On beat 12 ${MOTIF}` },
    ],
    canvas: {
      bg: "#0f0f0f",
      panel: "#1b1b1f",
      ink: "#f7f8f8",
      accent: "#5e6ad2",
      dot: "#2e2e2e",
      headline: ["A new species", "of product tool."],
      subline: "Purpose-built for modern teams.",
      card: {
        title: "In progress",
        rows: ["Design new issue view", "Cycle 24 planning", "Triage inbox"],
      },
      cta: "Start building",
    },
  },
  {
    id: "cursor",
    match: "cursor",
    mode: "motion",
    poster: { src: "/showcase/motion/cursor.webp", alt: "Cursor" },
    page: {
      chars: "12k chars",
      text: "The coding agent, from one prompt to a landing page # Tab completes, agent edits and chat that knows your codebase # Built for engineers who ship every day, in the editor they already use.",
    },
    brand: {
      mark: "C",
      colors: ["#1f1f1f", "#6c6cf5", "#f1efe9", "#d9a441", "#8a8a86"],
      font: "Inter",
      voice: "technical · direct · builders",
    },
    bpm: 120,
    sections: [
      {
        title: "One prompt",
        note: "On beat 0 the faint dotted grid drifts one cell across the paper-white page and the headline rises a word at a time.",
      },
      {
        title: "Agent edits",
        note: "On beat 6 an editor window lands with a 4px-cornered outline, and three task rows file in below the prompt.",
      },
      { title: "Ship it", note: `On beat 12 ${MOTIF}` },
    ],
    canvas: {
      bg: "#f4f3ef",
      panel: "#ffffff",
      ink: "#1b1b1b",
      accent: "#6c6cf5",
      dot: "#c9cbc3",
      headline: ["One prompt.", "A full page."],
      subline: "The coding agent that ships.",
      card: {
        title: "Build Landing Page",
        rows: ["Make a landing page from the attached docs", "Read about-acme.md", "Run the dev server"],
      },
      cta: "Download Cursor",
    },
  },
  {
    id: "patagonia",
    match: "patagonia",
    mode: "film",
    poster: { src: "/showcase/film/patagonia.webp", alt: "Patagonia" },
    page: {
      chars: "9k chars",
      text: "Gear for the silent sports: climbing, surfing, trail running and mountain biking # Built to last and easy to repair # 1% for the Planet since 1985, and an unbought voice in Washington.",
    },
    brand: {
      mark: "P",
      colors: ["#0f0f0f", "#3d3b8f", "#5c8f4a", "#c9d3e6", "#ffffff"],
      font: "Clarendon",
      voice: "rugged · warm · outdoors",
    },
    bpm: 88,
    sections: [
      {
        title: "Dawn approach",
        note: "Shot 1 opens wide on a granite dome at first light, two climbers small on the ledge with a rope hanging out of frame.",
      },
      {
        title: "The brew",
        note: "Shot 2 cuts close as a flask is opened and steam drifts across the frame on the downbeat.",
      },
      {
        title: "The mark",
        note: "Shot 3 holds on the logo as the sky lifts from blue to gold and the score resolves.",
      },
    ],
    canvas: { bg: "#1c2430", ink: "#ffffff", accent: "#c9d3e6" },
  },
  {
    id: "lecreuset",
    match: "lecreuset",
    mode: "film",
    poster: { src: "/showcase/film/lecreuset.webp", alt: "Le Creuset" },
    page: {
      chars: "7k chars",
      text: "Hand-cast French cookware since 1925 # Enameled cast iron that lasts for generations # Made in Fresnoy-le-Grand and finished by hand in the signature flame orange.",
    },
    brand: {
      mark: "L",
      colors: ["#1d2b2a", "#2f6b5e", "#e87722", "#b23a2e", "#f1e9dc"],
      font: "Garamond",
      voice: "warm · crafted · home cooks",
    },
    bpm: 92,
    sections: [
      {
        title: "Low sun",
        note: "Shot 1 holds on a kitchen wall as the afternoon light rakes across the tiles and a shadow leans into frame.",
      },
      {
        title: "The pour",
        note: "Shot 2 cuts to the stew as it comes up to a bubble and a wooden spoon stirs slowly through it.",
      },
      {
        title: "Lid off",
        note: "Shot 3 lifts the lid in slow motion and lets the steam catch the light before the logo settles.",
      },
    ],
    canvas: { bg: "#2a2018", ink: "#fff6e8", accent: "#e87722" },
  },
];

export const DEFAULT_BUNDLE = { motion: "notion", film: "patagonia" };

export const DURATIONS = [10, 15, 30, 45];
export const RATIOS = [
  { value: "16:9", css: "16 / 9", number: 16 / 9, label: "Landscape" },
  { value: "9:16", css: "9 / 16", number: 9 / 16, label: "Portrait" },
  { value: "1:1", css: "1 / 1", number: 1, label: "Square" },
];

export function bundleFor(id) {
  return BUNDLES.find((bundle) => bundle.id === id) ?? BUNDLES[0];
}

/** The bundle whose site the source mentions, else the first one for that mode. */
export function bundleForSource(mode, source = "") {
  const text = source.toLowerCase();
  return (
    BUNDLES.find((bundle) => bundle.mode === mode && text.includes(bundle.match)) ??
    bundleFor(DEFAULT_BUNDLE[mode])
  );
}

export const ratioFor = (value) => RATIOS.find((ratio) => ratio.value === value) ?? RATIOS[0];

/** Splits the duration evenly across the bundle's sections. An edited note wins over the sample. */
export function sectionsOf(project) {
  const sections = bundleFor(project.bundleId).sections;
  const each = project.settings.duration / sections.length;
  return sections.map((section, index) => ({
    ...section,
    note: project.overrides?.[index] || section.note,
    index,
    start: index * each,
    end: (index + 1) * each,
    seconds: each,
  }));
}

/** "example.com" from a URL, or a short title from a product description. */
export function projectName(source) {
  if (!source) return "Untitled project";
  try {
    const url = new URL(source.includes("://") ? source : "https://" + source);
    if (url.hostname.includes(".")) return url.hostname.replace(/^www\./, "");
  } catch {
    /* not an address: fall through to the description */
  }
  const words = source.trim().split(/\s+/).slice(0, 5).join(" ");
  return words.length > 42 ? `${words.slice(0, 42).trimEnd()}…` : words;
}

export const newProjectId = () =>
  `p-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/**
 * A new project, generating from the start. `source` is the page it is made
 * from and `notes` the brief written for it; either can be empty, not both.
 */
export function createProject({
  mode = "motion",
  name,
  source = "",
  notes = "",
  attachments = [],
  settings,
}) {
  // A brief names its sample site only with a domain ("notion.com"), so the
  // words "cursor" or "linear" in a sentence do not pick one.
  const domains = (notes.toLowerCase().match(/[a-z0-9-]+(?:\.[a-z0-9-]+)+/g) ?? []).join(" ");
  return {
    id: newProjectId(),
    name: projectName(name ?? source ?? notes),
    mode,
    source,
    notes,
    ...(attachments.length ? { attachments } : {}),
    bundleId: bundleForSource(mode, `${name ?? ""} ${source} ${domains}`).id,
    status: "generating",
    createdAt: Date.now(),
    settings: {
      duration: 10,
      aspectRatio: "16:9",
      model: "auto",
      language: "en-US",
      music: true,
      musicSource: "score",
      voiceover: false,
      webSearch: false,
      watermark: true,
      ...settings,
    },
  };
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** Five finished projects, newest first. */
export function seedProjects(now = Date.now()) {
  const seed = (bundleId, domain, age) => ({
    id: bundleId,
    name: domain,
    mode: bundleFor(bundleId).mode,
    source: `https://${domain}`,
    notes: "",
    bundleId,
    status: "ready",
    createdAt: now - age,
    timings: [175_000, 164_000],
    settings: { duration: 10, aspectRatio: "16:9", music: true, voiceover: false, watermark: true },
  });
  return [
    seed("notion", "notion.com", 2 * MINUTE),
    seed("linear", "linear.app", 26 * MINUTE),
    seed("cursor", "cursor.com", 3 * HOUR),
    seed("patagonia", "patagonia.com", 26 * HOUR),
    seed("lecreuset", "lecreuset.com", 2 * 26 * HOUR),
  ];
}
