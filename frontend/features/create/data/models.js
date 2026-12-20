/**
 * The writing models in the model menu, priced in credits per second of
 * finished video. This is the preview build's catalogue: the backend's model
 * catalogue takes its place when generation is connected.
 */

export const MODELS = [
  {
    id: "claude-opus-5-5",
    label: "Opus 5.5",
    rate: 1.8,
    recommended: true,
    hint: "Polished detail · flagship finish",
  },
  {
    id: "claude-sonnet-5-5",
    label: "Sonnet 5.5",
    rate: 0.9,
    recommended: true,
    hint: "Fast and frugal · fewer tokens per task",
  },
  {
    id: "claude-haiku-5-5",
    label: "Haiku 5.5",
    rate: 0.5,
    hint: "Light and quick · Claude at the lowest price",
  },
  {
    id: "deepseek-flash",
    label: "DeepSeek V4.1 Flash",
    rate: 0.5,
    hint: "The everyday pick · fast and cheap",
  },
  {
    id: "grok-4.7",
    label: "Grok 4.7",
    rate: 0.6,
    hint: "Multi-scene cuts · holds together",
  },
  {
    id: "gpt-6.1-terra",
    label: "GPT-6.1 Terra",
    rate: 0.6,
    hint: "Computer use and visuals · cheaper than Sol",
  },
  {
    id: "gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen",
    rate: 0.7,
    hint: "Fast Gemini 4 · cheaper than Argon",
  },
  {
    id: "gpt-6.2-sol",
    label: "GPT-6.2 Sol",
    rate: 0.9,
    hint: "Complex scenes · best value",
  },
  {
    id: "gemini-4-neon",
    label: "Gemini 4 Neon",
    rate: 1.4,
    hint: "Frontier-level Gemini 4 · cheaper than Argon",
  },
  {
    id: "gemini-4-argon",
    label: "Gemini 4 Argon",
    rate: 1.8,
    hint: "Frontier reasoning · leaner than Carbon",
  },
  {
    id: "gemini-4-carbon",
    label: "Gemini 4 Carbon",
    rate: 1.8,
    hint: "Hardest reasoning · Google's flagship",
  },
  {
    id: "gpt-6.3-astra",
    label: "GPT-6.3 Astra",
    rate: 3,
    hint: "Top all-rounder · top price",
  },
  {
    id: "claude-fable-5-2",
    label: "Claude Fable 5.2",
    rate: 3,
    hint: "The hardest briefs · thinks deepest",
  },
];

/** The menu's sections, top to bottom. */
export const MODEL_GROUPS = [
  { id: "recommended", label: "Recommended", models: ["claude-opus-5-5", "claude-sonnet-5-5"] },
  {
    id: "advanced",
    label: "Advanced",
    models: [
      "claude-haiku-5-5",
      "deepseek-flash",
      "grok-4.7",
      "gpt-6.1-terra",
      "gemini-4-hydrogen",
      "gpt-6.2-sol",
      "gemini-4-neon",
      "gemini-4-argon",
      "gemini-4-carbon",
    ],
  },
  { id: "flagship", label: "Flagship", models: ["gpt-6.3-astra", "claude-fable-5-2"] },
];

/** The model "Auto" writes with on each plan. */
export const AUTO_MODEL = { free: "claude-haiku-5-5", paid: "claude-sonnet-5-5" };

export const modelFor = (id) => MODELS.find((model) => model.id === id) ?? null;

/** The model a saved choice stands for, with "auto" resolved for the plan. */
export const resolveModel = (choice, plan) =>
  modelFor(choice) ?? modelFor(AUTO_MODEL[plan === "free" ? "free" : "paid"]);

/** "1.8/s" */
export const rateLabel = (model) => `${model.rate}/s`;

/** "18 credits" for ten seconds at 1.8 credits per second. */
export function creditLabel(seconds, model) {
  const credits = Math.round(seconds * model.rate * 10) / 10;
  return `${credits} ${credits === 1 ? "credit" : "credits"}`;
}
