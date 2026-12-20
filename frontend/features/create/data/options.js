import { RATIOS } from "@/features/projects/data/sampleProjects";
import { AUTO_MODEL, modelFor } from "./models";

/**
 * What the composer and the Settings dialog offer, and what each plan may use.
 * The preview account is on the free plan until billing is connected.
 */

export const PLAN = "free";

export const PLAN_LABEL = { free: "Free plan", paid: "Pro plan" };

export const isPaid = (plan) => plan !== "free";

/** What a free plan is held to. Each one names an upgrade prompt. */
export const LOCKS = {
  duration: "Videos longer than 10 seconds are part of Pro.",
  watermark: "Removing the watermark is part of Pro.",
  webSearch: "Web Search is part of Pro.",
  model: "Choosing a model is part of Pro.",
  music: "Using your own music is part of Pro.",
  language: "More languages are part of Pro.",
};

/** Seconds of finished video. A free plan gets the shortest length only. */
export const DURATION = { min: 10, max: 90, freeMax: 10, default: 15, step: 5, presets: [15, 30, 45] };

export const ASPECTS = RATIOS.map(({ value, label }) => ({ value, label }));

export const LANGUAGES = [
  { value: "en-US", label: "English", native: "English" },
  { value: "es-419", label: "Spanish", native: "Español" },
  { value: "fr-FR", label: "French", native: "Français" },
  { value: "de-DE", label: "German", native: "Deutsch" },
  { value: "ja-JP", label: "Japanese", native: "日本語" },
];

/** The language a free plan makes, and the one every video starts from. */
export const FREE_LANGUAGE = "en-US";

export const VOICES = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
];

/** An uploaded music track. */
export const TRACK = { maxBytes: 20 * 1024 * 1024, extensions: ["mp3", "wav", "m4a"] };

/** A written brief: its length, and the most images that can be attached. */
export const PROMPT = { min: 50, max: 2000 };
export const IMAGES = { max: 10 };

/** Voiceover follows the screen text unless a language is chosen for it. */
export const SCREEN_LANGUAGE = "screen";

export const DEFAULT_SETTINGS = {
  model: "auto",
  duration: DURATION.default,
  aspectRatio: "16:9",
  language: FREE_LANGUAGE,
  watermark: true,
  webSearch: false,
  music: true,
  musicSource: "score",
  voiceover: false,
  voice: VOICES[0].value,
  voiceLanguage: SCREEN_LANGUAGE,
};

const oneOf = (options, value, fallback) =>
  options.some((option) => option.value === value) ? value : fallback;
const flag = (value, fallback) => (typeof value === "boolean" ? value : fallback);

/**
 * Settings that are safe to use: known values only, and nothing the plan
 * cannot have. Runs on saved settings and could run on a server reply.
 */
export function cleanSettings(raw, plan) {
  const paid = isPaid(plan);
  const saved = raw && typeof raw === "object" ? raw : {};
  const freeModel = modelFor(saved.model)?.id === AUTO_MODEL.free;
  const longest = paid ? DURATION.max : DURATION.freeMax;
  const duration = Number(saved.duration);

  return {
    model: saved.model === "auto" || (paid ? modelFor(saved.model) : freeModel) ? saved.model : "auto",
    duration: Number.isInteger(duration)
      ? Math.min(longest, Math.max(DURATION.min, duration))
      : Math.min(longest, DURATION.default),
    aspectRatio: oneOf(ASPECTS, saved.aspectRatio, DEFAULT_SETTINGS.aspectRatio),
    language: paid
      ? oneOf(LANGUAGES, saved.language, DEFAULT_SETTINGS.language)
      : DEFAULT_SETTINGS.language,
    watermark: paid ? flag(saved.watermark, DEFAULT_SETTINGS.watermark) : true,
    webSearch: paid ? flag(saved.webSearch, DEFAULT_SETTINGS.webSearch) : false,
    music: flag(saved.music, DEFAULT_SETTINGS.music),
    // An uploaded track lasts for the visit only, so this always starts over.
    musicSource: DEFAULT_SETTINGS.musicSource,
    voiceover: flag(saved.voiceover, DEFAULT_SETTINGS.voiceover),
    voice: oneOf(VOICES, saved.voice, DEFAULT_SETTINGS.voice),
    voiceLanguage:
      saved.voiceLanguage === SCREEN_LANGUAGE
        ? SCREEN_LANGUAGE
        : oneOf(LANGUAGES, saved.voiceLanguage, SCREEN_LANGUAGE),
  };
}

/** The languages as select options. `locked(value)` marks the ones a plan cannot use. */
export const languageOptions = (locked) =>
  LANGUAGES.map(({ value, label, native }) => ({ label, hint: native, locked: locked(value) }));
